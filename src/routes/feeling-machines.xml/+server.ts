import { CANONICAL_ORIGIN } from '#lib/server/agent-readiness.ts';
import { blogFeedItems } from '#lib/server/blog-feed.ts';
import { serializeRssFeed } from '#lib/server/rss.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

// Existing subscribers should only see the essays published on the old site.
const essays = new Set([
	'the-unspeakable-middle',
	'what-the-headlines-wont-tell-you',
	'access-meets-appetite'
]);

export const GET: RequestHandler = async () => {
	const items = await blogFeedItems(essays);
	const xml = serializeRssFeed({
		title: 'Feeling Machines',
		link: `${CANONICAL_ORIGIN}/blog?category=Tech`,
		description: 'Being Human in an AI-Obsessed World — essays by Alice Alexandra',
		feedUrl: `${CANONICAL_ORIGIN}/feeling-machines.xml`,
		items: items.map((item) => ({
			...item,
			guid: `https://feelingmachines.alicealexandra.com/${item.slug}`
		}))
	});

	return new Response(xml, {
		headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' }
	});
};
