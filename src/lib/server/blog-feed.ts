import { renderBlogMarkdown } from '#lib/blog/render-markdown.ts';
import type { BlogPost } from '#lib/content/blog.ts';
import { loadPostBySlug, loadPostsMeta } from '#lib/content/blog.server.ts';
import type { RssFeedItemInput } from './rss.ts';

function toRssItem(post: BlogPost): RssFeedItemInput {
	return {
		slug: post.slug,
		title: post.title,
		description: post.summary || post.ogDescription || post.subtitle,
		contentHtml: renderBlogMarkdown(post.content),
		publicationDate: post.publicationDate,
		category: post.category
	};
}

export async function blogFeedItems(slugs?: Set<string>) {
	const postsMeta = (await loadPostsMeta()).filter((post) => !slugs || slugs.has(post.slug));
	const posts = await Promise.all(postsMeta.map((meta) => loadPostBySlug(meta.slug)));

	return posts
		.filter((post): post is BlogPost => post !== null)
		.sort((a, b) => new Date(b.publicationDate).getTime() - new Date(a.publicationDate).getTime())
		.map(toRssItem);
}
