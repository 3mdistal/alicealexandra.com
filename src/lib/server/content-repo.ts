import { dev } from '$app/env';
import { error } from '@sveltejs/kit';

import {
	CONTENT_REPO_OWNER,
	CONTENT_REPO_NAME,
	CONTENT_REPO_BRANCH,
	GITHUB_WRITE_TOKEN,
	GITHUB_TOKEN
} from '$app/env/private';

import { Effect, Redacted } from 'effect';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

import {
	ContentRepo,
	type CommitResult,
	type ContentRepoError,
	type ContentRepoSettings,
	type GitHubContentFile,
	forTheRoutes,
	PublishTimeout,
	readContentText
} from '#lib/server/github-content-repo.ts';

// The server edge for the content repo on GitHub. The GitHub calls themselves
// are Effects in github-content-repo.ts; the routes keep calling the Promise
// functions here and catching PublishError, as before.

export {
	decodeGitHubContent,
	PublishError,
	type GitHubContentFile
} from '#lib/server/github-content-repo.ts';

interface PublishStatus {
	contentRepoConfigured: boolean;
}

/** Read on every call: these are runtime variables, and a missing one means not configured. */
function readContentRepoSettings(): ContentRepoSettings | null {
	const owner = CONTENT_REPO_OWNER?.trim() || '';
	const repo = CONTENT_REPO_NAME?.trim() || '';
	const branch = CONTENT_REPO_BRANCH?.trim() || 'main';
	const token = GITHUB_WRITE_TOKEN?.trim() || GITHUB_TOKEN?.trim() || '';

	if (!owner || !repo || !token) {
		return null;
	}

	return { owner, repo, branch, token: Redacted.make(token) };
}

export function getWritingPublishStatus(): PublishStatus {
	return { contentRepoConfigured: readContentRepoSettings() !== null };
}

export function getBlogPublishStatus(): PublishStatus {
	return getWritingPublishStatus();
}

function runContentRepo<A>(program: Effect.Effect<A, ContentRepoError, ContentRepo>): Promise<A> {
	return Effect.runPromise(forTheRoutes(program, readContentRepoSettings()));
}

export function loadGitHubFile(filePath: string): Promise<GitHubContentFile> {
	return runContentRepo(ContentRepo.use((repo) => repo.readFile(filePath)));
}

export function createContentRepoCommit(
	files: Array<{ path: string; content: string }>,
	message: string
): Promise<CommitResult> {
	return runContentRepo(ContentRepo.use((repo) => repo.commitFiles(files, message)));
}

async function loadLocalContentTextFile(filePath: string): Promise<string | null> {
	const localFilePath = path.join(process.cwd(), 'content', filePath);

	try {
		return await fs.readFile(localFilePath, 'utf-8');
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
			return null;
		}

		throw error;
	}
}

function loadGitHubContentTextFile(filePath: string): Promise<string | null> {
	return runContentRepo(readContentText(filePath));
}

export async function loadPreferredContentTextFile(
	filePath: string
): Promise<{ content: string; source: 'local' | 'github' } | null> {
	const sourceLoaders = dev
		? [
				async () => {
					const content = await loadLocalContentTextFile(filePath);
					return content ? { content, source: 'local' as const } : null;
				},
				async () => {
					const content = await loadGitHubContentTextFile(filePath);
					return content ? { content, source: 'github' as const } : null;
				}
			]
		: [
				async () => {
					const content = await loadGitHubContentTextFile(filePath);
					return content ? { content, source: 'github' as const } : null;
				},
				async () => {
					const content = await loadLocalContentTextFile(filePath);
					return content ? { content, source: 'local' as const } : null;
				}
			];

	for (const loadSource of sourceLoaders) {
		const result = await loadSource();
		if (result) {
			return result;
		}
	}

	return null;
}

/**
 * The file's text for the editor to open, or a 504 it can show when GitHub is
 * too slow. Any other GitHub failure stays the routes' generic 500.
 */
export async function loadEditableSource(filePath: string) {
	try {
		return await loadPreferredContentTextFile(filePath);
	} catch (caughtError) {
		if (caughtError instanceof PublishTimeout) {
			throw error(504, caughtError.message);
		}

		throw caughtError;
	}
}
