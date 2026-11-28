// Node's FileSystem and Path come from the package @effect/platform-node wraps:
// @effect/platform-node itself asks for the Redis client as a peer.
import * as NodeFileSystem from '@effect/platform-node-shared/NodeFileSystem';
import * as NodePath from '@effect/platform-node-shared/NodePath';
import { Context, Data, Effect, FileSystem, Layer, ManagedRuntime, Path, Schema } from 'effect';
import { calculateBlogReadTimeFromContent } from '#lib/blog/read-time.ts';
import type { BlogPost, BlogPostMeta } from '#lib/content/blog.ts';
import { parseBlogMarkdown } from '#lib/content/blog-source.ts';

// The blog's content loaders, written with Effect. Effect stays on the server:
// routes call the two Promise functions at the bottom, and nothing here reaches
// a component.

// posts.json is either a bare array or `{ data: [...] }`. Decoding it checks
// every entry has the fields the blog index renders.
const PostMeta = Schema.Struct({
	id: Schema.String,
	slug: Schema.String,
	title: Schema.String,
	subtitle: Schema.String,
	category: Schema.String,
	publicationDate: Schema.String,
	formattedPublicationDate: Schema.String,
	coverImage: Schema.String,
	readTime: Schema.String
});

const PostsIndex = Schema.fromJsonString(
	Schema.Union([Schema.Array(PostMeta), Schema.Struct({ data: Schema.Array(PostMeta) })])
);

/** posts.json is missing, isn't JSON, or has an entry without a field the blog needs. */
export class BlogIndexError extends Data.TaggedError('BlogIndexError')<{
	readonly message: string;
	readonly cause: unknown;
}> {}

/** No markdown file for this slug: the post's page is a 404. */
export class PostNotFound extends Data.TaggedError('PostNotFound')<{
	readonly slug: string;
}> {}

/** The post's file exists but can't be read or has no frontmatter. */
export class PostUnreadable extends Data.TaggedError('PostUnreadable')<{
	readonly slug: string;
	readonly message: string;
	readonly cause: unknown;
}> {}

export class BlogContent extends Context.Service<
	BlogContent,
	{
		readonly listPosts: Effect.Effect<BlogPostMeta[], BlogIndexError>;
		readonly getPost: (slug: string) => Effect.Effect<BlogPost, PostNotFound | PostUnreadable>;
	}
>()('alicealexandra.com/BlogContent') {}

/** Builds the blog service over whatever FileSystem and Path it's given. */
function makeBlogContent(root: string) {
	return Effect.gen(function* () {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;

		const indexPath = path.join(root, 'posts.json');

		const listPosts = fs.readFileString(indexPath).pipe(
			Effect.flatMap(Schema.decodeUnknownEffect(PostsIndex)),
			Effect.map((index) => [...('data' in index ? index.data : index)]),
			Effect.mapError(
				(cause) =>
					new BlogIndexError({ message: `Couldn't load ${indexPath}: ${cause.message}`, cause })
			)
		);

		const getPost = Effect.fn('BlogContent.getPost')(function* (slug: string) {
			const filePath = path.join(root, `${slug}.md`);

			const source = yield* fs.readFileString(filePath).pipe(
				Effect.catchReason('PlatformError', 'NotFound', () =>
					Effect.fail(new PostNotFound({ slug }))
				),
				Effect.catchTag('PlatformError', (cause) =>
					Effect.fail(
						new PostUnreadable({ slug, message: `Couldn't read ${filePath}: ${cause.message}`, cause })
					)
				)
			);

			const { frontmatter, body } = yield* Effect.try({
				try: () => parseBlogMarkdown(source),
				catch: (cause) =>
					new PostUnreadable({ slug, message: `${filePath} has no frontmatter`, cause })
			});

			return {
				id: frontmatter.notionId,
				slug: frontmatter.slug,
				title: frontmatter.title,
				subtitle: frontmatter.subtitle,
				summary: frontmatter.summary,
				ogDescription: frontmatter.ogDescription,
				category: frontmatter.category,
				publicationDate: frontmatter.publicationDate,
				formattedPublicationDate: frontmatter.formattedPublicationDate,
				readTime: calculateBlogReadTimeFromContent(body),
				coverImage: frontmatter.coverImage,
				coverImageCaption: frontmatter.coverImageCaption,
				notionId: frontmatter.notionId,
				content: body
			} satisfies BlogPost;
		});

		return BlogContent.of({ listPosts, getPost });
	});
}

export const blogContentLayer = (root: string) => Layer.effect(BlogContent, makeBlogContent(root));

/** A post, or null when it has no file, so its route can 404. */
export const findPostBySlug = (slug: string) =>
	BlogContent.use((blog) => blog.getPost(slug)).pipe(
		Effect.catchTag('PostNotFound', () => Effect.succeed(null))
	);

// The server edge: one runtime for the blog, on Node's file system, reading the
// content repo that the build clones into content/.
const blogRuntime = ManagedRuntime.make(
	blogContentLayer(`${process.cwd()}/content/blog`).pipe(
		Layer.provide(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer))
	)
);

export function loadPostsMeta(): Promise<BlogPostMeta[]> {
	return blogRuntime.runPromise(BlogContent.use((blog) => blog.listPosts));
}

export function loadPostBySlug(slug: string): Promise<BlogPost | null> {
	return blogRuntime.runPromise(findPostBySlug(slug));
}
