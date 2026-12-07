import { Context, Data, Duration, Effect, flow, Layer, Redacted, Schedule, Schema } from 'effect';
import {
	FetchHttpClient,
	HttpClient,
	HttpClientError,
	HttpClientRequest,
	HttpClientResponse
} from 'effect/http';

// The editor's publishing to the content repo on GitHub, written with Effect.
// Every GitHub call has a time limit, the calls that are safe to repeat are
// retried, a save has one deadline, and each way a call can fail has its own
// error. content-repo.ts is the server edge the API routes call, so nothing
// here reaches a component.

/** A failure the API routes turn into an HTTP status and message for the editor. */
export class PublishError extends Error {
	status: number;

	constructor(message: string, status = 500) {
		super(message);
		this.name = 'PublishError';
		this.status = status;
	}
}

/** GitHub was too slow to answer: the one failure the editor's open routes pass on too. */
export class PublishTimeout extends PublishError {
	constructor(message: string) {
		super(message, 504);
		this.name = 'PublishTimeout';
	}
}

export interface GitHubContentFile {
	sha: string;
	content: string;
}

export interface ContentRepoSettings {
	readonly owner: string;
	readonly repo: string;
	readonly branch: string;
	readonly token: Redacted.Redacted<string>;
}

export interface GitHubTiming {
	/** How long one GitHub call may take, from sending it to reading its answer. */
	readonly attemptTimeout: Duration.Input;
	/** How many more tries a call that's safe to repeat gets after a timeout, a dropped connection or a 5xx. */
	readonly retries: number;
	/** The wait before the first retry; it doubles each time, with jitter. */
	readonly retryDelay: Duration.Input;
	/** How long a whole commit may take, retries included. */
	readonly saveDeadline: Duration.Input;
}

/**
 * A save first reads the post, which takes at most about 20 seconds (three
 * tries of 6), then commits, which gets 35. The whole save stays under the
 * 60 seconds the API routes give Vercel, so the editor hears why it failed
 * instead of Vercel cutting it off.
 */
export const defaultGitHubTiming: GitHubTiming = {
	attemptTimeout: '6 seconds',
	retries: 2,
	retryDelay: '300 millis',
	saveDeadline: '35 seconds'
};

const NOT_CONFIGURED_MESSAGE =
	'Content publishing is not configured. Set CONTENT_REPO_OWNER, CONTENT_REPO_NAME, and GITHUB_WRITE_TOKEN.';

/** No content repo or token to publish with. */
export class GitHubNotConfigured extends Data.TaggedError('GitHubNotConfigured') {}

/** GitHub answered with a status other than 2xx, after any retries. */
export class GitHubStatusError extends Data.TaggedError('GitHubStatusError')<{
	readonly step: string;
	readonly status: number;
	readonly body: string;
}> {}

/** GitHub didn't answer in time, on every try or before the save's deadline. */
export class GitHubTimeout extends Data.TaggedError('GitHubTimeout')<{
	readonly step: string;
}> {}

/** No usable answer arrived: DNS, a refused or dropped connection, a body cut off. */
export class GitHubUnreachable extends Data.TaggedError('GitHubUnreachable')<{
	readonly step: string;
	readonly cause: unknown;
}> {}

/** GitHub answered 2xx with a body its API doesn't describe. */
export class GitHubBadResponse extends Data.TaggedError('GitHubBadResponse')<{
	readonly step: string;
	readonly cause: unknown;
}> {}

/** Someone else moved the branch while this save was making its commit. */
export class BranchMoved extends Data.TaggedError('BranchMoved')<{
	readonly branch: string;
}> {}

/** The branch move was sent, but whether it happened couldn't be checked. */
export class SaveUnconfirmed extends Data.TaggedError('SaveUnconfirmed')<{
	readonly cause: unknown;
}> {}

export type GitHubCallError =
	GitHubStatusError | GitHubTimeout | GitHubUnreachable | GitHubBadResponse;

export type ContentRepoError =
	GitHubNotConfigured | GitHubCallError | BranchMoved | SaveUnconfirmed;

export interface CommitResult {
	readonly sha: string;
	readonly html_url: string;
}

export class ContentRepo extends Context.Service<
	ContentRepo,
	{
		readonly readFile: (
			filePath: string
		) => Effect.Effect<GitHubContentFile, GitHubNotConfigured | GitHubCallError>;
		readonly commitFiles: (
			files: ReadonlyArray<{ readonly path: string; readonly content: string }>,
			message: string
		) => Effect.Effect<CommitResult, ContentRepoError>;
	}
>()('alicealexandra.com/ContentRepo') {}

// The parts of GitHub's answers the editor uses. Decoding drops the rest.
const ContentFile = Schema.Struct({ sha: Schema.String, content: Schema.String });
const Ref = Schema.Struct({ object: Schema.Struct({ sha: Schema.String }) });
const CommitTree = Schema.Struct({ tree: Schema.Struct({ sha: Schema.String }) });
const CreatedTree = Schema.Struct({ sha: Schema.String });
const CreatedCommit = Schema.Struct({ sha: Schema.String, html_url: Schema.String });
// Any other comparison status fails decoding, so the save is left unconfirmed.
const Comparison = Schema.Struct({
	status: Schema.Literals(['identical', 'ahead', 'behind', 'diverged'])
});

// The statuses Effect's own retryTransient treats as temporary, less 429: a
// rate limit asks for a wait of a minute or more, longer than a save should take.
const TRANSIENT_STATUSES = new Set([408, 500, 502, 503, 504]);

/** A failure that may pass if the same call is made again. */
export const isTransient = (error: unknown): boolean =>
	error instanceof GitHubTimeout ||
	error instanceof GitHubUnreachable ||
	(error instanceof GitHubStatusError && TRANSIENT_STATUSES.has(error.status));

/** Names an HTTP client failure after what went wrong. */
function nameFailure(
	step: string,
	error: HttpClientError.HttpClientError | Schema.SchemaError
): Effect.Effect<never, GitHubCallError> {
	if (Schema.isSchemaError(error)) {
		return Effect.fail(new GitHubBadResponse({ step, cause: error }));
	}

	const { reason } = error;
	switch (reason._tag) {
		case 'StatusCodeError':
			return reason.response.text.pipe(
				Effect.matchEffect({
					onFailure: (cause) => Effect.fail(new GitHubUnreachable({ step, cause })),
					onSuccess: (body) =>
						Effect.fail(new GitHubStatusError({ step, status: reason.response.status, body }))
				})
			);
		case 'TransportError':
			return Effect.fail(new GitHubUnreachable({ step, cause: error }));
		case 'DecodeError':
			// JSON that doesn't parse is GitHub's answer; a body that stops
			// arriving partway is the connection, and may pass on a second try.
			return Effect.fail(
				reason.cause instanceof SyntaxError
					? new GitHubBadResponse({ step, cause: error })
					: new GitHubUnreachable({ step, cause: error })
			);
		default:
			return Effect.fail(new GitHubBadResponse({ step, cause: error }));
	}
}

const GITHUB_API = 'https://api.github.com';

/** How long a branch move's 2xx body may take to finish before it's dropped. */
const MOVE_BODY_GRACE = '1 second';

// What the save is doing, for the errors that name it.
const STEP = {
	readBranch: 'reading the branch',
	readCommit: 'reading the latest commit',
	createTree: 'creating the tree',
	createCommit: 'creating the commit',
	moveBranch: 'moving the branch',
	compare: 'comparing commits'
} as const;

const notConfigured = Effect.fail(new GitHubNotConfigured());
const notConfiguredRepo = ContentRepo.of({
	readFile: () => notConfigured,
	commitFiles: () => notConfigured
});

function makeContentRepo(settings: ContentRepoSettings, timing: GitHubTiming) {
	return Effect.gen(function* () {
		const http = yield* HttpClient.HttpClient;

		const client = http.pipe(
			HttpClient.mapRequest(
				flow(
					HttpClientRequest.prependUrl(GITHUB_API),
					HttpClientRequest.setHeaders({
						Accept: 'application/vnd.github+json',
						'User-Agent': 'alicealexandra-owner-editor'
					}),
					HttpClientRequest.bearerToken(settings.token)
				)
			),
			HttpClient.filterStatusOk
		);

		/** One try at a GitHub call: name any failure, and give up at the time limit. */
		const attempt = <A, R>(
			step: string,
			effect: Effect.Effect<A, HttpClientError.HttpClientError | Schema.SchemaError, R>
		): Effect.Effect<A, GitHubCallError, R> =>
			effect.pipe(
				Effect.catch((error) => nameFailure(step, error)),
				Effect.timeoutOrElse({
					duration: timing.attemptTimeout,
					orElse: () => Effect.fail(new GitHubTimeout({ step }))
				})
			);

		/** A GitHub call whose answer is decoded with `schema`. */
		const call = <S extends Schema.Constraint>(
			step: string,
			request: HttpClientRequest.HttpClientRequest,
			schema: S
		) =>
			attempt(
				step,
				client.execute(request).pipe(Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)))
			);

		/** Tries a call that's safe to repeat again after a failure that may pass. */
		const withRetries = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
			effect.pipe(
				Effect.retry({
					times: timing.retries,
					schedule: Schedule.exponential(timing.retryDelay).pipe(Schedule.jittered),
					while: isTransient
				})
			);

		const repoPath = `/repos/${settings.owner}/${settings.repo}`;
		const branch = encodeURIComponent(settings.branch);

		const readFile = (filePath: string) => {
			const encodedPath = filePath
				.split('/')
				.map((segment) => encodeURIComponent(segment))
				.join('/');
			return withRetries(
				call(
					`reading ${filePath}`,
					HttpClientRequest.get(`${repoPath}/contents/${encodedPath}`, {
						urlParams: { ref: settings.branch }
					}),
					ContentFile
				)
			).pipe(Effect.map(({ sha, content }): GitHubContentFile => ({ sha, content })));
		};

		const readBranchOnce = call(
			STEP.readBranch,
			HttpClientRequest.get(`${repoPath}/git/ref/heads/${branch}`),
			Ref
		).pipe(Effect.map((ref) => ref.object.sha));

		// A 2xx status means the branch moved. Its body only finishes the
		// exchange, so it gets a moment and no say: one that stalls or is cut
		// off after the status still counts as moved.
		const pointBranchAt = (sha: string) =>
			attempt(
				STEP.moveBranch,
				client.execute(
					HttpClientRequest.patch(`${repoPath}/git/refs/heads/${branch}`).pipe(
						HttpClientRequest.bodyJsonUnsafe({ sha, force: false })
					)
				)
			).pipe(
				Effect.flatMap((response) =>
					response.text.pipe(Effect.timeout(MOVE_BODY_GRACE), Effect.ignore)
				)
			);

		/** Whether `head` is `base` or a commit built on it. */
		const includes = (head: string, base: string) =>
			call(
				STEP.compare,
				HttpClientRequest.get(`${repoPath}/compare/${base}...${head}`),
				Comparison
			).pipe(Effect.map(({ status }) => status === 'identical' || status === 'ahead'));

		// Moving the branch is the one step anyone can see. When its answer is
		// lost, the move may have happened anyway, so the branch decides what
		// comes next: on the new commit, or a commit built on it, the save is
		// in; still on the old one, move it again; anywhere else, someone else
		// saved in between. A check GitHub refuses leaves the save unconfirmed.
		// A second move GitHub refuses is checked once more, since the lost
		// move may have landed late with another save on top; if the save
		// isn't there, it fails as any refused move does.
		const moveBranch = (from: string, to: string) => {
			const unconfirmedUnlessTransient = <A, R>(check: Effect.Effect<A, GitHubCallError, R>) =>
				check.pipe(
					Effect.catchIf(
						(error) => !isTransient(error),
						(cause) => Effect.fail(new SaveUnconfirmed({ cause }))
					)
				);

			/** Whether the branch, now at `current`, holds the new commit. */
			const holdsSave = (
				current: string
			): Effect.Effect<boolean, GitHubCallError | SaveUnconfirmed> =>
				current === to ? Effect.succeed(true) : unconfirmedUnlessTransient(includes(current, to));

			const isRefusal = (error: GitHubCallError) =>
				error instanceof GitHubStatusError && error.status === 422;

			const checkThenMove = Effect.gen(function* () {
				const current = yield* unconfirmedUnlessTransient(readBranchOnce);
				if (current === from) {
					yield* pointBranchAt(to).pipe(
						Effect.catchIf(isRefusal, (refusal) =>
							Effect.gen(function* () {
								const now = yield* unconfirmedUnlessTransient(readBranchOnce);
								if (!(yield* holdsSave(now))) yield* Effect.fail(refusal);
							})
						)
					);
				} else if (!(yield* holdsSave(current))) {
					yield* new BranchMoved({ branch: settings.branch });
				}
			});

			return pointBranchAt(to).pipe(
				Effect.catchIf(isTransient, () => withRetries(checkThenMove)),
				Effect.catchIf(isTransient, (cause) => Effect.fail(new SaveUnconfirmed({ cause })))
			);
		};

		const commitFiles = (
			files: ReadonlyArray<{ readonly path: string; readonly content: string }>,
			message: string
		) =>
			Effect.suspend(() => {
				// How far this save got, for the deadline's error.
				let step: string = STEP.readBranch;
				let branchMoveSent = false;

				const save = Effect.gen(function* () {
					const headSha = yield* withRetries(readBranchOnce);

					step = STEP.readCommit;
					const headCommit = yield* withRetries(
						call(step, HttpClientRequest.get(`${repoPath}/git/commits/${headSha}`), CommitTree)
					);

					// A new tree or commit is only stored, not shown, until the branch
					// moves to it, so making either one twice does no harm.
					step = STEP.createTree;
					const nextTree = yield* withRetries(
						call(
							step,
							HttpClientRequest.post(`${repoPath}/git/trees`).pipe(
								HttpClientRequest.bodyJsonUnsafe({
									base_tree: headCommit.tree.sha,
									tree: files.map((file) => ({
										path: file.path,
										mode: '100644',
										type: 'blob',
										content: file.content
									}))
								})
							),
							CreatedTree
						)
					);

					step = STEP.createCommit;
					const nextCommit = yield* withRetries(
						call(
							step,
							HttpClientRequest.post(`${repoPath}/git/commits`).pipe(
								HttpClientRequest.bodyJsonUnsafe({
									message,
									tree: nextTree.sha,
									parents: [headSha]
								})
							),
							CreatedCommit
						)
					);

					step = STEP.moveBranch;
					branchMoveSent = true;
					yield* moveBranch(headSha, nextCommit.sha);

					return { sha: nextCommit.sha, html_url: nextCommit.html_url } satisfies CommitResult;
				});

				// One deadline for the whole save. Before the branch move nothing
				// anyone sees has changed; after it, the save may be in.
				return save.pipe(
					Effect.timeoutOrElse({
						duration: timing.saveDeadline,
						orElse: () =>
							Effect.fail(
								branchMoveSent
									? new SaveUnconfirmed({ cause: new GitHubTimeout({ step }) })
									: new GitHubTimeout({ step })
							)
					}),
					Effect.withSpan('ContentRepo.commitFiles')
				);
			});

		return ContentRepo.of({ readFile, commitFiles });
	});
}

/** The content repo over whatever HttpClient it's given; null settings fail every call as not configured. */
export const contentRepoLayer = (
	settings: ContentRepoSettings | null,
	timing: GitHubTiming = defaultGitHubTiming
) =>
	settings
		? Layer.effect(ContentRepo, makeContentRepo(settings, timing))
		: Layer.succeed(ContentRepo, notConfiguredRepo);

export function decodeGitHubContent(file: GitHubContentFile): string {
	return Buffer.from(file.content.replace(/\n/g, ''), 'base64').toString('utf-8');
}

/**
 * A file's text from GitHub, or null when the editor should fall back to the
 * copy in the build: the file or branch is missing (404, 409), GitHub refuses
 * the token (401, 403), or publishing isn't configured.
 */
export const readContentText = (filePath: string) =>
	ContentRepo.use((repo) => repo.readFile(filePath)).pipe(
		Effect.map(decodeGitHubContent),
		Effect.catchTags({
			GitHubNotConfigured: () => Effect.succeed(null),
			GitHubStatusError: (error) =>
				[401, 403, 404, 409].includes(error.status) ? Effect.succeed(null) : Effect.fail(error)
		})
	);

/**
 * The error the API routes see. Every message they returned before stays the
 * same; a timeout, a save that can't be confirmed and a branch moved mid-save
 * are new. A dropped connection or an answer GitHub's API doesn't describe
 * stays a plain Error, so the routes still answer those with their generic 500.
 */
export function toPublishFailure(error: ContentRepoError): Error {
	switch (error._tag) {
		case 'GitHubNotConfigured':
			return new PublishError(NOT_CONFIGURED_MESSAGE, 500);
		case 'GitHubStatusError':
			return new PublishError(
				`GitHub request failed (${error.status}): ${error.body}`,
				error.status
			);
		case 'GitHubTimeout':
			return new PublishTimeout(
				`GitHub didn't answer in time while ${error.step}, so nothing changed. Try again in a minute.`
			);
		case 'SaveUnconfirmed':
			return new PublishTimeout(
				"GitHub didn't confirm the save. Refresh to see whether it went through before saving again."
			);
		case 'BranchMoved':
			return new PublishError(
				'The content repo changed while saving. Refresh to load the latest version before saving again.',
				409
			);
		case 'GitHubUnreachable':
			return new Error(`Couldn't reach GitHub while ${error.step}.`, { cause: error.cause });
		case 'GitHubBadResponse':
			return new Error(`GitHub sent an unexpected answer while ${error.step}.`, {
				cause: error.cause
			});
	}
}

/**
 * A content repo program as the API routes need it: over fetch, failing with
 * the errors they catch. runPromise rejects with that error itself.
 */
export const forTheRoutes = <A>(
	program: Effect.Effect<A, ContentRepoError, ContentRepo>,
	settings: ContentRepoSettings | null,
	timing: GitHubTiming = defaultGitHubTiming
): Effect.Effect<A, Error> =>
	program.pipe(
		Effect.mapError(toPublishFailure),
		Effect.provide(contentRepoLayer(settings, timing)),
		Effect.provide(FetchHttpClient.layer)
	);
