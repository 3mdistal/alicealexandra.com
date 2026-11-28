import { Effect, FileSystem, Layer, Path, PlatformError } from 'effect';
import { describe, expect, it } from 'vitest';
import { BlogContent, blogContentLayer } from './blog.server.ts';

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

// The blog service over an in-memory file system: no real files, no mocks of node:fs.
function withFiles(files: Record<string, string>) {
	const fileSystem = FileSystem.layerNoop({
		readFileString: (path) =>
			path in files
				? Effect.succeed(files[path]!)
				: Effect.fail(
						PlatformError.systemError({
							_tag: 'NotFound',
							module: 'FileSystem',
							method: 'readFileString',
							pathOrDescriptor: path
						})
					)
	});
	return blogContentLayer(ROOT).pipe(Layer.provide(Layer.mergeAll(fileSystem, Path.layer)));
}

function run<A, E>(effect: Effect.Effect<A, E, BlogContent>, files: Record<string, string>) {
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

	it('fails with PostNotFound when the file is missing', async () => {
		const error = await run(BlogContent.use((blog) => Effect.flip(blog.getPost('nope'))), {});
		expect(error).toMatchObject({ _tag: 'PostNotFound', slug: 'nope' });
	});

	it('fails with PostUnreadable when the file has no frontmatter', async () => {
		const error = await run(
			BlogContent.use((blog) => Effect.flip(blog.getPost('broken'))),
			{ [`${ROOT}/broken.md`]: 'Just a body, no frontmatter.' }
		);
		expect(error).toMatchObject({ _tag: 'PostUnreadable', slug: 'broken' });
	});
});
