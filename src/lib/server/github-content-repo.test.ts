import { Effect, Layer, Redacted } from 'effect';
import { HttpClient, HttpClientError, HttpClientRequest, HttpClientResponse } from 'effect/http';
import { describe, expect, it } from 'vitest';
import {
	BranchMoved,
	ContentRepo,
	type ContentRepoSettings,
	contentRepoLayer,
	GitHubBadResponse,
	GitHubNotConfigured,
	GitHubStatusError,
	type GitHubTiming,
	GitHubTimeout,
	GitHubUnreachable,
	isGitHubTimeout,
	PublishError,
	readContentText,
	SaveUnconfirmed,
	toPublishFailure
} from './github-content-repo.ts';

// A pretend GitHub: an in-memory content repo behind the same REST routes the
// editor calls, with faults to inject. No real GitHub calls, no mocks of fetch.

/** What a route does instead of (or after) answering normally. */
type Fault =
	| {
			readonly kind: 'status';
			readonly status: number;
			readonly body?: string;
			/** Do the work first, then answer with this status anyway: a lost success. */
			readonly apply?: boolean;
			/** Runs before the route, such as another save landing on the branch. */
			readonly before?: () => void;
	  }
	| { readonly kind: 'hang'; readonly apply?: boolean }
	| { readonly kind: 'drop' };

const REPO_PREFIX = '/repos/alice/content';

function toGitHubBase64(text: string): string {
	// GitHub wraps a file's base64 at 60 characters.
	return Buffer.from(text, 'utf-8')
		.toString('base64')
		.replace(/(.{60})/g, '$1\n');
}

function readJsonBody(request: HttpClientRequest.HttpClientRequest): any {
	const body = request.body;
	return body._tag === 'Uint8Array' ? JSON.parse(new TextDecoder().decode(body.body)) : undefined;
}

class PretendGitHub {
	branch = 'commit-0';
	readonly commits = new Map<string, { tree: string; parents: string[]; message: string }>();
	readonly trees = new Map<string, Map<string, string>>();
	readonly calls: string[] = [];
	readonly requests: HttpClientRequest.HttpClientRequest[] = [];
	readonly urls: URL[] = [];
	private nextId = 1;
	private faults: Array<{ route: string; fault: Fault; remaining: number; skip: number }> = [];

	constructor(files: Record<string, string>) {
		this.trees.set('tree-0', new Map(Object.entries(files)));
		this.commits.set('commit-0', { tree: 'tree-0', parents: [], message: 'Start' });
	}

	/** The next `times` calls whose route starts with `route`, after the first `skip`, get this fault. */
	failNext(route: string, fault: Fault, times = 1, skip = 0) {
		this.faults.push({ route, fault, remaining: times, skip });
		return this;
	}

	count(route: string) {
		return this.calls.filter((call) => call.startsWith(route)).length;
	}

	file(filePath: string) {
		return this.trees.get(this.commits.get(this.branch)!.tree)!.get(filePath);
	}

	/** Someone else saves to the branch. */
	landOtherCommit() {
		const sha = `other-${this.nextId++}`;
		this.commits.set(sha, {
			tree: this.commits.get(this.branch)!.tree,
			parents: [this.branch],
			message: 'Another save'
		});
		this.branch = sha;
	}

	private takeFault(route: string): Fault | undefined {
		const entry = this.faults.find((candidate) => route.startsWith(candidate.route));
		if (!entry) return undefined;
		if (entry.skip > 0) {
			entry.skip -= 1;
			return undefined;
		}
		entry.remaining -= 1;
		if (entry.remaining === 0) this.faults.splice(this.faults.indexOf(entry), 1);
		return entry.fault;
	}

	private handle(route: string, body: any): [number, unknown] {
		let match: RegExpMatchArray | null;

		if ((match = route.match(/^GET \/contents\/(.+)$/))) {
			const filePath = match[1]!.split('/').map(decodeURIComponent).join('/');
			const text = this.file(filePath);
			return text === undefined
				? [404, { message: 'Not Found' }]
				: [200, { sha: `blob-${filePath}`, path: filePath, content: toGitHubBase64(text) }];
		}

		if (route === 'GET /git/ref/heads/main') {
			return [200, { ref: 'refs/heads/main', object: { sha: this.branch, type: 'commit' } }];
		}

		if ((match = route.match(/^GET \/git\/commits\/(.+)$/))) {
			const commit = this.commits.get(match[1]!);
			return commit
				? [200, { sha: match[1], tree: { sha: commit.tree } }]
				: [404, { message: 'Not Found' }];
		}

		if (route === 'POST /git/trees') {
			const base = this.trees.get(body.base_tree);
			if (!base) return [422, { message: 'Invalid tree info' }];
			const files = new Map(base);
			for (const entry of body.tree) files.set(entry.path, entry.content);
			const sha = `tree-${this.nextId++}`;
			this.trees.set(sha, files);
			return [201, { sha }];
		}

		if (route === 'POST /git/commits') {
			const sha = `commit-${this.nextId++}`;
			this.commits.set(sha, { tree: body.tree, parents: body.parents, message: body.message });
			return [201, { sha, html_url: `https://github.com/alice/content/commit/${sha}` }];
		}

		if (route === 'PATCH /git/refs/heads/main') {
			const target = this.commits.get(body.sha);
			if (!target) return [422, { message: 'Object does not exist' }];
			if (body.sha !== this.branch && !target.parents.includes(this.branch)) {
				return [422, { message: 'Update is not a fast forward' }];
			}
			this.branch = body.sha;
			return [200, { ref: 'refs/heads/main', object: { sha: body.sha, type: 'commit' } }];
		}

		return [404, { message: 'Not Found' }];
	}

	readonly client = HttpClient.make((request, url) => {
		const route = `${request.method} ${url.pathname.replace(REPO_PREFIX, '')}`;
		this.calls.push(route);
		this.requests.push(request);
		this.urls.push(url);

		const answer = (status: number, json: unknown) =>
			Effect.succeed(
				HttpClientResponse.fromWeb(
					request,
					new Response(typeof json === 'string' ? json : JSON.stringify(json), {
						status,
						headers: { 'content-type': 'application/json' }
					})
				)
			);

		const fault = this.takeFault(route);
		if (fault?.kind === 'drop') {
			return Effect.fail(
				new HttpClientError.HttpClientError({
					reason: new HttpClientError.TransportError({ request, description: 'connection reset' })
				})
			);
		}
		if (fault?.kind === 'status') fault.before?.();
		if (fault && !fault.apply) {
			return fault.kind === 'hang'
				? Effect.never
				: answer(fault.status, fault.body ?? { message: 'Server Error' });
		}

		const [status, json] = this.handle(route, readJsonBody(request));
		if (fault?.kind === 'hang') return Effect.never;
		if (fault?.kind === 'status')
			return answer(fault.status, fault.body ?? { message: 'Server Error' });
		return answer(status, json);
	});
}

const settings: ContentRepoSettings = {
	owner: 'alice',
	repo: 'content',
	branch: 'main',
	token: Redacted.make('test-token')
};

// The same policy as production, at test speed.
const timing: GitHubTiming = { attemptTimeout: '50 millis', retries: 2, retryDelay: '1 millis' };

const STARTING_FILES = {
	'blog/hello.md': '---\ntitle: "Hello"\n---\n\nHello there.\n',
	'blog/posts.json': '[]\n'
};

function provide<A, E>(
	github: PretendGitHub,
	program: Effect.Effect<A, E, ContentRepo>,
	repoSettings: ContentRepoSettings | null = settings
) {
	return program.pipe(
		Effect.provide(
			contentRepoLayer(repoSettings, timing).pipe(
				Layer.provide(Layer.succeed(HttpClient.HttpClient, github.client))
			)
		)
	);
}

const succeed = <A, E>(github: PretendGitHub, program: Effect.Effect<A, E, ContentRepo>) =>
	Effect.runPromise(provide(github, program));

const failure = <A, E>(
	github: PretendGitHub,
	program: Effect.Effect<A, E, ContentRepo>,
	repoSettings: ContentRepoSettings | null = settings
) => Effect.runPromise(Effect.flip(provide(github, program, repoSettings)));

const commit = ContentRepo.use((repo) =>
	repo.commitFiles(
		[
			{ path: 'blog/hello.md', content: 'Edited.\n' },
			{ path: 'blog/posts.json', content: '[{"slug":"hello"}]\n' }
		],
		'Edit blog post: hello'
	)
);

const SAVE_STEPS = [
	'GET /git/ref/heads/main',
	'GET /git/commits/commit-0',
	'POST /git/trees',
	'POST /git/commits',
	'PATCH /git/refs/heads/main'
];

describe('commitFiles', () => {
	it('commits on top of the branch and moves the branch to the commit', async () => {
		const github = new PretendGitHub(STARTING_FILES);

		const result = await succeed(github, commit);

		expect(github.calls).toEqual(SAVE_STEPS);
		expect(github.branch).toBe(result.sha);
		expect(result.html_url).toBe(`https://github.com/alice/content/commit/${result.sha}`);
		expect(github.commits.get(result.sha)).toMatchObject({
			parents: ['commit-0'],
			message: 'Edit blog post: hello'
		});
		expect(github.file('blog/hello.md')).toBe('Edited.\n');
		expect(github.file('blog/posts.json')).toBe('[{"slug":"hello"}]\n');

		const headers = github.requests[0]!.headers;
		expect(headers['authorization']).toBe('Bearer test-token');
		expect(headers['accept']).toBe('application/vnd.github+json');
		expect(headers['user-agent']).toBe('alicealexandra-owner-editor');
	});

	it('tries the tree again after a 502', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('POST /git/trees', {
			kind: 'status',
			status: 502
		});

		const result = await succeed(github, commit);

		expect(github.count('POST /git/trees')).toBe(2);
		expect(github.count('PATCH')).toBe(1);
		expect(github.branch).toBe(result.sha);
	});

	it('tries reading the branch again after a dropped connection', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /git/ref', { kind: 'drop' });

		const result = await succeed(github, commit);

		expect(github.count('GET /git/ref')).toBe(2);
		expect(github.branch).toBe(result.sha);
	});

	it('gives up after three tries when GitHub stops answering, leaving the branch alone', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /git/ref', { kind: 'hang' }, 3);

		const error = await failure(github, commit);

		expect(error).toMatchObject({ _tag: 'GitHubTimeout', step: 'reading the branch' });
		expect(github.count('GET /git/ref')).toBe(3);
		expect(github.count('POST')).toBe(0);
		expect(github.branch).toBe('commit-0');
	});

	it("doesn't try again after an answer that won't change, such as a 404", async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /git/commits', {
			kind: 'status',
			status: 404,
			body: '{"message":"Not Found"}'
		});

		const error = await failure(github, commit);

		expect(error).toMatchObject({
			_tag: 'GitHubStatusError',
			step: 'reading the latest commit',
			status: 404,
			body: '{"message":"Not Found"}'
		});
		expect(github.count('GET /git/commits')).toBe(1);
	});

	it("doesn't repeat a branch move GitHub refused because someone else saved first", async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'status',
			status: 422,
			before: () => github.landOtherCommit(),
			apply: true
		});

		const error = await failure(github, commit);

		expect(error).toMatchObject({ _tag: 'GitHubStatusError', status: 422 });
		expect(github.count('PATCH')).toBe(1);
		expect(github.branch).toMatch(/^other-/);
	});

	it('counts a lost answer to the branch move as saved when the branch already moved', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'status',
			status: 502,
			apply: true
		});

		const result = await succeed(github, commit);

		expect(github.calls).toEqual([...SAVE_STEPS, 'GET /git/ref/heads/main']);
		expect(github.branch).toBe(result.sha);
	});

	it('moves the branch again when the lost move never happened', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', { kind: 'hang' });

		const result = await succeed(github, commit);

		expect(github.calls).toEqual([
			...SAVE_STEPS,
			'GET /git/ref/heads/main',
			'PATCH /git/refs/heads/main'
		]);
		expect(github.branch).toBe(result.sha);
	});

	it('reports the branch moved when another save landed during a lost move', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'status',
			status: 503,
			before: () => github.landOtherCommit()
		});

		const error = await failure(github, commit);

		expect(error).toMatchObject({ _tag: 'BranchMoved', branch: 'main' });
		expect(github.count('PATCH')).toBe(1);
		expect(github.branch).toMatch(/^other-/);
	});

	it('reports the save unconfirmed when neither the move nor the check gets an answer', async () => {
		// The move lands but its answer never comes, and every branch read after it hangs.
		const github = new PretendGitHub(STARTING_FILES)
			.failNext('PATCH', { kind: 'hang', apply: true })
			.failNext('GET /git/ref', { kind: 'hang' }, 3, 1);

		const error = await failure(github, commit);

		expect(error).toMatchObject({
			_tag: 'SaveUnconfirmed',
			cause: { _tag: 'GitHubTimeout', step: 'reading the branch' }
		});
		expect(github.count('GET /git/ref')).toBe(4);
		expect(github.count('PATCH')).toBe(1);
		// The move did land, which is why the editor is told to refresh and look.
		expect(github.branch).not.toBe('commit-0');
	});

	it('names a 2xx answer without the fields the editor needs, and leaves it', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /git/ref', {
			kind: 'status',
			status: 200,
			body: '{}'
		});

		const error = await failure(github, commit);

		expect(error).toMatchObject({ _tag: 'GitHubBadResponse', step: 'reading the branch' });
		expect(github.count('GET /git/ref')).toBe(1);
	});

	it('makes no calls when publishing is not configured', async () => {
		const github = new PretendGitHub(STARTING_FILES);

		const error = await failure(github, commit, null);

		expect(error).toMatchObject({ _tag: 'GitHubNotConfigured' });
		expect(github.calls).toEqual([]);
	});
});

describe('readFile', () => {
	it("reads a file at the branch and decodes GitHub's wrapped base64", async () => {
		const longText = 'A line long enough that its base64 wraps onto a second line.\n'.repeat(3);
		const github = new PretendGitHub({ 'blog/a b.md': longText });

		const text = await succeed(github, readContentText('blog/a b.md'));

		expect(text).toBe(longText);
		expect(github.urls[0]!.pathname).toBe(`${REPO_PREFIX}/contents/blog/a%20b.md`);
		expect(github.urls[0]!.searchParams.get('ref')).toBe('main');
	});

	it.each([401, 403, 404, 409])(
		'gives null for a %i, so the editor falls back to the build',
		async (status) => {
			const github = new PretendGitHub(STARTING_FILES).failNext('GET /contents', {
				kind: 'status',
				status
			});

			expect(await succeed(github, readContentText('blog/hello.md'))).toBeNull();
			expect(github.count('GET /contents')).toBe(1);
		}
	);

	it('gives null when publishing is not configured', async () => {
		const github = new PretendGitHub(STARTING_FILES);

		const text = await Effect.runPromise(provide(github, readContentText('blog/hello.md'), null));

		expect(text).toBeNull();
		expect(github.calls).toEqual([]);
	});

	it('fails after three tries of a 500', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext(
			'GET /contents',
			{ kind: 'status', status: 500, body: 'oops' },
			3
		);

		const error = await failure(github, readContentText('blog/hello.md'));

		expect(error).toMatchObject({
			_tag: 'GitHubStatusError',
			step: 'reading blog/hello.md',
			status: 500,
			body: 'oops'
		});
		expect(github.count('GET /contents')).toBe(3);
	});

	it('times out while reading a file', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /contents', { kind: 'hang' }, 3);

		const error = await failure(github, readContentText('blog/hello.md'));

		expect(error).toMatchObject({ _tag: 'GitHubTimeout', step: 'reading blog/hello.md' });
	});
});

describe('toPublishFailure', () => {
	it('keeps the messages and statuses the routes gave before', () => {
		const notConfigured = toPublishFailure(new GitHubNotConfigured());
		expect(notConfigured).toBeInstanceOf(PublishError);
		expect(notConfigured).toMatchObject({
			status: 500,
			message:
				'Content publishing is not configured. Set CONTENT_REPO_OWNER, CONTENT_REPO_NAME, and GITHUB_WRITE_TOKEN.'
		});

		const refused = toPublishFailure(
			new GitHubStatusError({
				step: 'moving the branch',
				status: 422,
				body: '{"message":"Update is not a fast forward"}'
			})
		);
		expect(refused).toBeInstanceOf(PublishError);
		expect(refused).toMatchObject({
			status: 422,
			message: 'GitHub request failed (422): {"message":"Update is not a fast forward"}'
		});
	});

	it('gives the new failures their own statuses and messages', () => {
		expect(toPublishFailure(new GitHubTimeout({ step: 'creating the tree' }))).toMatchObject({
			status: 504,
			message:
				"GitHub didn't answer in time while creating the tree, so nothing changed. Try again in a minute."
		});
		expect(toPublishFailure(new BranchMoved({ branch: 'main' }))).toMatchObject({
			status: 409,
			message:
				'The content repo changed while saving. Refresh to load the latest version before saving again.'
		});
		const unconfirmed = toPublishFailure(
			new SaveUnconfirmed({ cause: new GitHubTimeout({ step: 'reading the branch' }) })
		);
		expect(unconfirmed).toBeInstanceOf(PublishError);
		expect(unconfirmed).toMatchObject({ status: 504 });
		expect(isGitHubTimeout(unconfirmed)).toBe(true);
	});

	it('leaves a dropped connection or an odd answer a plain error, so the routes still answer with their generic 500', () => {
		const dropped = toPublishFailure(
			new GitHubUnreachable({ step: 'reading the branch', cause: new Error('reset') })
		);
		expect(dropped).not.toBeInstanceOf(PublishError);
		expect(dropped.message).toBe("Couldn't reach GitHub while reading the branch.");

		const odd = toPublishFailure(
			new GitHubBadResponse({ step: 'reading the branch', cause: null })
		);
		expect(odd).not.toBeInstanceOf(PublishError);
	});
});
