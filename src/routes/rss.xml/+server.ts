import { blogFeedItems } from '#lib/server/blog-feed.ts';
import { CANONICAL_ORIGIN } from '#lib/server/agent-readiness.ts';
import { serializeRssFeed } from '#lib/server/rss.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

// Kept in sync with the meta description on the blog index page
// (src/routes/(landing-pages)/blog/+page.svelte).
const BLOG_DESCRIPTION =
	"Blog entries and writing that doesn't quite fit anywhere else, from Alice Alexandra Moore.";

export const GET: RequestHandler = async () => {
	const xml = serializeRssFeed({
		title: 'Alice Alexandra Moore',
		link: `${CANONICAL_ORIGIN}/blog`,
		description: BLOG_DESCRIPTION,
		feedUrl: `${CANONICAL_ORIGIN}/rss.xml`,
		language: 'en',
		items: await blogFeedItems()
	});

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/rss+xml; charset=utf-8'
		}
	});
};
