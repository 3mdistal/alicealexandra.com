import { Effect, FileSystem, Layer, Path, PlatformError } from 'effect';
import { describe, expect, it } from 'vitest';
import { BlogContent, blogContentLayer, findPostBySlug } from './blog.server.ts';

const ROOT = '/content/blog';

const meta = {
	id: 'post-1',
	slug: 'hello',
	title: 'Hello',
	subtitle: 'A first post',
	category: 'Life',
	publicationDate: '2026-01-01',
	formattedPublicationDate: 'January 1, 2026',
	readTime: '1 minute',
	coverImage: 'https://example.com/cover.jpg'
};

const helloMarkdown = `---
title: "Hello"
slug: "hello"
subtitle: "A first post"
summary: "Saying hello"
ogDescription: "Hello there"
category: "Life"
publicationDate: "2026-01-01"
formattedPublicationDate: "January 1, 2026"
coverImage: "https://example.com/cover.jpg"
coverImageCaption: ""
notionId: "post-1"
---

Hello from the test.
`;

// A file's text, or the error reading it should fail with.
type FakeFile = string | { readonly error: PlatformError.SystemErrorTag };

// The blog service over an in-memory file system: no real files, no mocks of node:fs.
function withFiles(files: Record<string, FakeFile>) {
	const fail = (path: string, tag: PlatformError.SystemErrorTag) =>
		Effect.fail(
			PlatformError.systemError({
				_tag: tag,
				module: 'FileSystem',
				method: 'readFileString',
				pathOrDescriptor: path
			})
		);
	const fileSystem = FileSystem.layerNoop({
		readFileString: (path) => {
			const file = files[path];
			if (file === undefined) return fail(path, 'NotFound');
			return typeof file === 'string' ? Effect.succeed(file) : fail(path, file.error);
		}
	});
	return blogContentLayer(ROOT).pipe(Layer.provide(Layer.mergeAll(fileSystem, Path.layer)));
}

function run<A, E>(effect: Effect.Effect<A, E, BlogContent>, files: Record<string, FakeFile>) {
	return Effect.runPromise(Effect.provide(effect, withFiles(files)));
}

describe('BlogContent.listPosts', () => {
	it('reads posts from a { data } index', async () => {
		const posts = await run(
			BlogContent.use((blog) => blog.listPosts),
			{ [`${ROOT}/posts.json`]: JSON.stringify({ $schema: 'x', data: [meta] }) }
		);
		expect(posts).toEqual([meta]);
	});

	it('reads posts from a bare array', async () => {
		const posts = await run(
			BlogContent.use((blog) => blog.listPosts),
			{ [`${ROOT}/posts.json`]: JSON.stringify([meta]) }
		);
		expect(posts).toEqual([meta]);
	});

	it('fails with BlogIndexError when an entry is missing a field', async () => {
		const { title: _title, ...untitled } = meta;
		const error = await run(
			BlogContent.use((blog) => Effect.flip(blog.listPosts)),
			{ [`${ROOT}/posts.json`]: JSON.stringify({ data: [untitled] }) }
		);
		expect(error._tag).toBe('BlogIndexError');
		expect(error.message).toContain('title');
	});

	it('fails with BlogIndexError when posts.json is missing', async () => {
		const error = await run(BlogContent.use((blog) => Effect.flip(blog.listPosts)), {});
		expect(error._tag).toBe('BlogIndexError');
	});
});

describe('BlogContent.getPost', () => {
	it('parses frontmatter and computes the read time', async () => {
		const post = await run(
			BlogContent.use((blog) => blog.getPost('hello')),
			{ [`${ROOT}/hello.md`]: helloMarkdown }
		);
		expect(post).toMatchObject({
			id: 'post-1',
			slug: 'hello',
			title: 'Hello',
			summary: 'Saying hello',
			content: 'Hello from the test.'
		});
		expect(post.readTime).toBe('1 min read');
	});

	it('counts the read time from the body', async () => {
		const long = helloMarkdown.replace('Hello from the test.', 'word '.repeat(300));
		const post = await run(
			BlogContent.use((blog) => blog.getPost('hello')),
			{ [`${ROOT}/hello.md`]: long }
		);
		expect(post.readTime).toBe('2 min read');
	});

	it('parses a post with CRLF line endings', async () => {
		const post = await run(
			BlogContent.use((blog) => blog.getPost('hello')),
			{ [`${ROOT}/hello.md`]: helloMarkdown.replace(/\n/g, '\r\n') }
		);
		expect(post).toMatchObject({ title: 'Hello', content: 'Hello from the test.' });
	});

	it('fails with PostNotFound when the file is missing', async () => {
		const error = await run(BlogContent.use((blog) => Effect.flip(blog.getPost('nope'))), {});
		expect(error).toMatchObject({ _tag: 'PostNotFound', slug: 'nope' });
	});

	it('fails with PostUnreadable, naming the file, when the read fails another way', async () => {
		const error = await run(
			BlogContent.use((blog) => Effect.flip(blog.getPost('locked'))),
			{ [`${ROOT}/locked.md`]: { error: 'PermissionDenied' } }
		);
		expect(error).toMatchObject({ _tag: 'PostUnreadable', slug: 'locked' });
		expect(error.message).toContain(`${ROOT}/locked.md`);
		expect(PlatformError.isPlatformError(error.cause)).toBe(true);
	});

	it('fails with PostUnreadable when the file has no frontmatter', async () => {
		const error = await run(
			BlogContent.use((blog) => Effect.flip(blog.getPost('broken'))),
			{ [`${ROOT}/broken.md`]: 'Just a body, no frontmatter.' }
		);
		expect(error).toMatchObject({ _tag: 'PostUnreadable', slug: 'broken' });
	});
});

// What loadPostBySlug runs: the routes rely on a missing post resolving to null.
describe('findPostBySlug', () => {
	it('resolves null when the file is missing', async () => {
		expect(await run(findPostBySlug('nope'), {})).toBeNull();
	});

	it('resolves the post when it exists', async () => {
		const post = await run(findPostBySlug('hello'), { [`${ROOT}/hello.md`]: helloMarkdown });
		expect(post?.slug).toBe('hello');
	});

	it('still fails with PostUnreadable when the read fails another way', async () => {
		const error = await run(Effect.flip(findPostBySlug('locked')), {
			[`${ROOT}/locked.md`]: { error: 'PermissionDenied' }
		});
		expect(error._tag).toBe('PostUnreadable');
	});
});
