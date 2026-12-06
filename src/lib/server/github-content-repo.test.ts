import { Effect, Redacted } from 'effect';
import { FetchHttpClient } from 'effect/http';
import { describe, expect, it } from 'vitest';
import {
	BranchMoved,
	ContentRepo,
	type ContentRepoSettings,
	contentRepoLayer,
	forTheRoutes,
	GitHubBadResponse,
	GitHubNotConfigured,
	GitHubStatusError,
	type GitHubTiming,
	GitHubTimeout,
	GitHubUnreachable,
	PublishError,
	PublishTimeout,
	readContentText,
	SaveUnconfirmed,
	toPublishFailure
} from './github-content-repo.ts';

// A pretend GitHub: an in-memory content repo behind the same REST routes the
// editor calls, answering through the real fetch client, with faults to inject.

/** When a fault does its work, and anything else that happens around it. */
interface FaultHooks {
	/** Do the work first, then misbehave anyway: a lost success. */
	readonly apply?: boolean;
	/** Runs before the route, such as another save landing on the branch. */
	readonly before?: () => void;
	/** Runs after the route has done its work. */
	readonly after?: () => void;
}

/** What a route does instead of answering normally. */
type Fault =
	| ({ readonly kind: 'status'; readonly status: number; readonly body?: string } & FaultHooks)
	/** Never answers, until the request is cancelled. */
	| ({ readonly kind: 'hang' } & FaultHooks)
	/** Sends its status, then its body stops partway until the request is cancelled. */
	| ({ readonly kind: 'stall-body'; readonly status?: number } & FaultHooks)
	/** Sends its status, then the connection drops partway through the body. */
	| ({ readonly kind: 'cut-body'; readonly status?: number } & FaultHooks)
	/** The connection drops before any answer. */
	| { readonly kind: 'drop' };

const REPO_PREFIX = '/repos/alice/content';

function toGitHubBase64(text: string): string {
	// GitHub wraps a file's base64 at 60 characters.
	return Buffer.from(text, 'utf-8')
		.toString('base64')
		.replace(/(.{60})/g, '$1\n');
}

function readJsonBody(body: RequestInit['body']): any {
	return body instanceof Uint8Array ? JSON.parse(new TextDecoder().decode(body)) : undefined;
}

function answer(status: number, json: unknown) {
	return new Response(typeof json === 'string' ? json : JSON.stringify(json), {
		status,
		headers: { 'content-type': 'application/json' }
	});
}

function cutOffBody() {
	return new ReadableStream<Uint8Array>({
		start(controller) {
			controller.enqueue(new TextEncoder().encode('{"message":'));
			controller.error(new TypeError('terminated'));
		}
	});
}

class PretendGitHub {
	branch = 'commit-0';
	readonly commits = new Map<string, { tree: string; parents: string[]; message: string }>();
	readonly trees = new Map<string, Map<string, string>>();
	readonly calls: string[] = [];
	readonly headers: Array<Record<string, string>> = [];
	readonly bodies: unknown[] = [];
	/** The last commit a save made, for faults that land it late. */
	lastCommit = '';
	readonly urls: URL[] = [];
	/** Requests the client cancelled while they were still waiting on GitHub. */
	aborts = 0;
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

	private descendsFrom(head: string, base: string): boolean {
		const queue = [head];
		const seen = new Set<string>();
		while (queue.length > 0) {
			const sha = queue.pop()!;
			if (sha === base) return true;
			if (seen.has(sha)) continue;
			seen.add(sha);
			queue.push(...(this.commits.get(sha)?.parents ?? []));
		}
		return false;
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

	private onAbort(signal: AbortSignal, run: () => void) {
		signal.addEventListener(
			'abort',
			() => {
				this.aborts += 1;
				run();
			},
			{ once: true }
		);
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

		if ((match = route.match(/^GET \/compare\/([^.]+)\.\.\.(.+)$/))) {
			const [base, head] = [match[1]!, match[2]!];
			if (!this.commits.has(base) || !this.commits.has(head))
				return [404, { message: 'Not Found' }];
			const status =
				head === base
					? 'identical'
					: this.descendsFrom(head, base)
						? 'ahead'
						: this.descendsFrom(base, head)
							? 'behind'
							: 'diverged';
			return [200, { status }];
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
			this.lastCommit = sha;
			return [201, { sha, html_url: `https://github.com/alice/content/commit/${sha}` }];
		}

		if (route === 'PATCH /git/refs/heads/main') {
			if (!this.commits.has(body.sha)) return [422, { message: 'Object does not exist' }];
			if (!body.force && !this.descendsFrom(body.sha, this.branch)) {
				return [422, { message: 'Update is not a fast forward' }];
			}
			this.branch = body.sha;
			return [200, { ref: 'refs/heads/main', object: { sha: body.sha, type: 'commit' } }];
		}

		return [404, { message: 'Not Found' }];
	}

	readonly fetch: typeof globalThis.fetch = async (input, init = {}) => {
		const url = new URL(String(input));
		const route = `${init.method ?? 'GET'} ${url.pathname.replace(REPO_PREFIX, '')}`;
		this.calls.push(route);
		this.urls.push(url);
		this.headers.push(init.headers as Record<string, string>);
		this.bodies.push(readJsonBody(init.body));
		const signal = init.signal!;

		const fault = this.takeFault(route);
		if (!fault) {
			const [status, json] = this.handle(route, readJsonBody(init.body));
			return answer(status, json);
		}
		if (fault.kind === 'drop') throw new TypeError('fetch failed');

		fault.before?.();
		if (fault.apply) this.handle(route, readJsonBody(init.body));
		fault.after?.();

		switch (fault.kind) {
			case 'status':
				return answer(fault.status, fault.body ?? { message: 'Server Error' });
			case 'hang':
				return new Promise<Response>((_, reject) => {
					this.onAbort(signal, () => reject(new DOMException('aborted', 'AbortError')));
				});
			case 'stall-body': {
				const body = new ReadableStream<Uint8Array>({
					start: (controller) => {
						controller.enqueue(new TextEncoder().encode('{"sha":'));
						this.onAbort(signal, () => controller.error(new DOMException('aborted', 'AbortError')));
					}
				});
				return new Response(body, { status: fault.status ?? 200 });
			}
			case 'cut-body':
				return new Response(cutOffBody(), { status: fault.status ?? 200 });
		}
	};
}

const settings: ContentRepoSettings = {
	owner: 'alice',
	repo: 'content',
	branch: 'main',
	token: Redacted.make('test-token')
};

// The same policy as production, at test speed. The deadline is out of reach
// except in the tests for it.
const timing: GitHubTiming = {
	attemptTimeout: '50 millis',
	retries: 2,
	retryDelay: '1 millis',
	saveDeadline: '5 seconds'
};

// Each try could outlast the save, so the save's deadline is what stops it.
const shortDeadline: GitHubTiming = {
	...timing,
	attemptTimeout: '1 second',
	saveDeadline: '100 millis'
};

const STARTING_FILES = {
	'blog/hello.md': '---\ntitle: "Hello"\n---\n\nHello there.\n',
	'blog/posts.json': '[]\n'
};

function provide<A, E>(
	github: PretendGitHub,
	program: Effect.Effect<A, E, ContentRepo>,
	repoSettings: ContentRepoSettings | null = settings,
	repoTiming: GitHubTiming = timing
) {
	return program.pipe(
		Effect.provide(contentRepoLayer(repoSettings, repoTiming)),
		Effect.provide(FetchHttpClient.layer),
		Effect.provideService(FetchHttpClient.Fetch, github.fetch)
	);
}

const succeed = <A, E>(github: PretendGitHub, program: Effect.Effect<A, E, ContentRepo>) =>
	Effect.runPromise(provide(github, program));

const failure = <A, E>(
	github: PretendGitHub,
	program: Effect.Effect<A, E, ContentRepo>,
	repoSettings: ContentRepoSettings | null = settings,
	repoTiming: GitHubTiming = timing
) => Effect.runPromise(Effect.flip(provide(github, program, repoSettings, repoTiming)));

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

		expect(github.bodies.at(-1)).toEqual({ sha: result.sha, force: false });

		const headers = github.headers[0]!;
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

	it('gives up after three tries when GitHub stops answering, cancelling each, and leaves the branch alone', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /git/ref', { kind: 'hang' }, 3);

		const error = await failure(github, commit);

		expect(error).toMatchObject({ _tag: 'GitHubTimeout', step: 'reading the branch' });
		expect(github.count('GET /git/ref')).toBe(3);
		expect(github.aborts).toBe(3);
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

	it('names an error answer whose body is cut off a lost connection, not an empty error', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext(
			'GET /git/commits',
			{ kind: 'cut-body', status: 404 },
			3
		);

		const error = await failure(github, commit);

		expect(error).toMatchObject({ _tag: 'GitHubUnreachable', step: 'reading the latest commit' });
		expect(github.count('GET /git/commits')).toBe(3);
	});

	it('tries again when a 2xx answer is cut off partway', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /git/commits', {
			kind: 'cut-body'
		});

		const result = await succeed(github, commit);

		expect(github.count('GET /git/commits')).toBe(2);
		expect(github.branch).toBe(result.sha);
	});

	it("names a 2xx answer that isn't JSON, and leaves it", async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('GET /git/commits', {
			kind: 'status',
			status: 200,
			body: '<html>'
		});

		const error = await failure(github, commit);

		expect(error).toMatchObject({ _tag: 'GitHubBadResponse', step: 'reading the latest commit' });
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

	it('counts a branch move as done when its 2xx answer is cut off', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'cut-body',
			apply: true
		});

		const result = await succeed(github, commit);

		expect(github.calls).toEqual(SAVE_STEPS);
		expect(github.branch).toBe(result.sha);
	});

	it('counts a branch move as done when its 2xx answer stalls, without waiting on it', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'stall-body',
			apply: true
		});

		const result = await succeed(github, commit);

		expect(github.calls).toEqual(SAVE_STEPS);
		expect(github.aborts).toBe(1);
		expect(github.branch).toBe(result.sha);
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

	it('counts the save as in when someone else has already saved on top of it', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'status',
			status: 502,
			apply: true,
			after: () => github.landOtherCommit()
		});

		const result = await succeed(github, commit);

		expect(github.count('PATCH')).toBe(1);
		expect(github.count('GET /compare')).toBe(1);
		expect(github.branch).toMatch(/^other-/);
		expect(github.commits.get(github.branch)!.parents).toEqual([result.sha]);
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

	it('fails as a refused move when GitHub refuses the second move too', async () => {
		const github = new PretendGitHub(STARTING_FILES)
			.failNext('PATCH', { kind: 'status', status: 502 })
			.failNext('PATCH', {
				kind: 'status',
				status: 422,
				body: '{"message":"Reference update failed"}'
			});

		const error = await failure(github, commit);

		expect(error).toMatchObject({
			_tag: 'GitHubStatusError',
			step: 'moving the branch',
			status: 422
		});
		expect(github.count('PATCH')).toBe(2);
		// It checked once more before believing the refusal.
		expect(github.count('GET /git/ref')).toBe(3);
		expect(github.branch).toBe('commit-0');
	});

	it('counts the save as in when the lost move landed late and a second move was refused', async () => {
		// The first move's answer is lost and the check still sees the old commit.
		// Then the first move lands, another save builds on it, and GitHub refuses
		// the second move as going backward.
		const github = new PretendGitHub(STARTING_FILES)
			.failNext('PATCH', { kind: 'hang' })
			.failNext('PATCH', {
				kind: 'status',
				status: 422,
				body: '{"message":"Update is not a fast forward"}',
				before: () => {
					github.branch = github.lastCommit;
					github.landOtherCommit();
				}
			});

		const result = await succeed(github, commit);

		expect(github.count('PATCH')).toBe(2);
		expect(github.count('GET /compare')).toBe(1);
		expect(github.branch).toMatch(/^other-/);
		expect(github.commits.get(github.branch)!.parents).toEqual([result.sha]);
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
		expect(github.count('GET /compare')).toBe(1);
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

	it('reports the save unconfirmed when GitHub refuses the check after a lost move', async () => {
		const github = new PretendGitHub(STARTING_FILES)
			.failNext('PATCH', { kind: 'status', status: 502 })
			.failNext('GET /git/ref', { kind: 'status', status: 403 }, 1, 1);

		const error = await failure(github, commit);

		expect(error).toMatchObject({
			_tag: 'SaveUnconfirmed',
			cause: { _tag: 'GitHubStatusError', step: 'reading the branch', status: 403 }
		});
		expect(github.count('GET /git/ref')).toBe(2);
		expect(github.count('PATCH')).toBe(1);
	});

	it("reports the save unconfirmed when GitHub's comparison is one it doesn't document", async () => {
		const github = new PretendGitHub(STARTING_FILES)
			.failNext('PATCH', {
				kind: 'status',
				status: 503,
				before: () => github.landOtherCommit()
			})
			.failNext('GET /compare', { kind: 'status', status: 200, body: '{"status":"unknown"}' });

		const error = await failure(github, commit);

		expect(error).toMatchObject({
			_tag: 'SaveUnconfirmed',
			cause: { _tag: 'GitHubBadResponse', step: 'comparing commits' }
		});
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

describe("the save's deadline", () => {
	it('stops a save that runs out of time before the branch move, with nothing changed', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext(
			'POST /git/trees',
			{ kind: 'hang' },
			3
		);

		const error = await failure(github, commit, settings, shortDeadline);

		expect(error).toMatchObject({ _tag: 'GitHubTimeout', step: 'creating the tree' });
		expect(github.count('POST /git/trees')).toBe(1);
		expect(github.aborts).toBe(1);
		expect(github.count('PATCH')).toBe(0);
		expect(github.branch).toBe('commit-0');
	});

	it('calls the save unconfirmed when time runs out after the branch move was sent', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'hang',
			apply: true
		});

		const error = await failure(github, commit, settings, shortDeadline);

		expect(error).toMatchObject({
			_tag: 'SaveUnconfirmed',
			cause: { _tag: 'GitHubTimeout', step: 'moving the branch' }
		});
		expect(github.count('PATCH')).toBe(1);
		expect(github.aborts).toBe(1);
		expect(github.branch).not.toBe('commit-0');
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

	it('cancels a read whose answer stops partway, and tries again', async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext(
			'GET /contents',
			{ kind: 'stall-body' },
			3
		);

		const error = await failure(github, readContentText('blog/hello.md'));

		expect(error).toMatchObject({ _tag: 'GitHubTimeout', step: 'reading blog/hello.md' });
		expect(github.count('GET /contents')).toBe(3);
		expect(github.aborts).toBe(3);
	});
});

describe('forTheRoutes', () => {
	const forRoutes = <A>(github: PretendGitHub, repoSettings: ContentRepoSettings | null) =>
		Effect.runPromise(
			forTheRoutes(commit, repoSettings, timing).pipe(
				Effect.provideService(FetchHttpClient.Fetch, github.fetch)
			)
		).then(
			() => expect.unreachable('the save should fail'),
			(rejection: unknown) => rejection as A
		);

	it("rejects the routes' Promise with the PublishError itself", async () => {
		const github = new PretendGitHub(STARTING_FILES).failNext('PATCH', {
			kind: 'status',
			status: 422,
			body: '{"message":"Update is not a fast forward"}'
		});

		const rejection = await forRoutes<Error>(github, settings);

		expect(rejection).toBeInstanceOf(PublishError);
		expect(rejection).toMatchObject({
			status: 422,
			message: 'GitHub request failed (422): {"message":"Update is not a fast forward"}'
		});
	});

	it('rejects with the old not-configured message', async () => {
		const rejection = await forRoutes<Error>(new PretendGitHub(STARTING_FILES), null);

		expect(rejection).toBeInstanceOf(PublishError);
		expect(rejection.message).toBe(
			'Content publishing is not configured. Set CONTENT_REPO_OWNER, CONTENT_REPO_NAME, and GITHUB_WRITE_TOKEN.'
		);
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
		const timedOut = toPublishFailure(new GitHubTimeout({ step: 'creating the tree' }));
		expect(timedOut).toBeInstanceOf(PublishTimeout);
		expect(timedOut).toMatchObject({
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
		expect(unconfirmed).toBeInstanceOf(PublishTimeout);
		expect(unconfirmed).toMatchObject({
			status: 504,
			message:
				"GitHub didn't confirm the save. Refresh to see whether it went through before saving again."
		});
	});

	it("keeps GitHub's own 504 a status error, not the site's timeout", () => {
		const gatewayTimeout = toPublishFailure(
			new GitHubStatusError({ step: 'reading the branch', status: 504, body: 'Gateway Timeout' })
		);
		expect(gatewayTimeout).toBeInstanceOf(PublishError);
		expect(gatewayTimeout).not.toBeInstanceOf(PublishTimeout);
		expect(gatewayTimeout.message).toBe('GitHub request failed (504): Gateway Timeout');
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
