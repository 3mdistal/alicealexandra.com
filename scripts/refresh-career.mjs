// Only unauthenticated public sources. Each deployment can resume from the
// published archive. Local builds also have a reviewed, offline starting point.
import { writeFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';
import { XMLParser } from 'fast-xml-parser';
import history from '../src/lib/server/career/pulls.json' with { type: 'json' };
import articles from '../src/lib/server/career/parasail.json' with { type: 'json' };
import { publicPull, publicPost, parasailUrl } from '../src/lib/server/career/public.ts';

async function get(url) {
	const response = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: 'error' });
	if (!response.ok) throw new Error(`${url} returned ${response.status}`);
	return response;
}
const key = (pr) => pr.repo + '#' + pr.number;
const byMerge = (a, b) => b.merged.localeCompare(a.merged);

export function combine(seed, rows, identify) {
	const additions = new Map(rows.map((row) => [identify(row), row]));
	if (additions.size !== rows.length) throw new Error('Duplicate archive keys');
	return new Map([...seed.map((row) => [identify(row), row]), ...additions]);
}

const day = 86400000;
const isoDay = (time) => new Date(time).toISOString().slice(0, 10);

// Collect each range in isolation. Commit only complete pages, oldest ranges
// first, so a later rate limit cannot advance the archive past a gap.
export async function collect(pulls, start, end, request = get) {
	const url = new URL('https://api.github.com/search/issues');
	url.searchParams.set(
		'q',
		`is:pr is:public is:merged author:3mdistal org:BuilderIO org:vercel merged:${isoDay(start)}..${isoDay(end)}`
	);
	url.searchParams.set('per_page', '100');
	const rows = new Map();
	for (let page = 1; ; page++) {
		url.searchParams.set('page', String(page));
		const { items, total_count, incomplete_results } = await (await request(url)).json();
		if (
			incomplete_results ||
			!Number.isInteger(total_count) ||
			total_count < 0 ||
			!Array.isArray(items)
		)
			throw new Error('Incomplete GitHub results');
		if (total_count > 900) {
			if (start === end) throw new Error('Too many merges on one day');
			const mid = start + Math.floor((end - start) / day / 2) * day;
			await collect(pulls, start, mid, request);
			await collect(pulls, mid + day, end, request);
			return;
		}
		for (const item of items) {
			if (
				item.user?.login !== '3mdistal' ||
				!item.repository_url?.startsWith('https://api.github.com/repos/')
			)
				throw new Error('Unexpected PR source');
			const pr = publicPull({
				repo: item.repository_url.slice('https://api.github.com/repos/'.length),
				number: item.number,
				title: item.title,
				merged: item.pull_request?.merged_at
			});
			if (Date.parse(pr.merged) < start || Date.parse(pr.merged) >= end + day)
				throw new Error('PR outside search window');
			rows.set(key(pr), pr);
		}
		if (rows.size === total_count) break;
		if (page * 100 >= total_count || !items.length) throw new Error('GitHub pagination changed');
	}
	for (const [id, pr] of rows) pulls.set(id, pr);
}

export async function refreshParasail(posts, request = get) {
	const xml = await (await request('https://www.parasail.io/sitemap.xml')).text();
	const urls = [new XMLParser().parse(xml).urlset.url]
		.flat()
		.map((entry) => entry.loc)
		.filter((url) => parasailUrl.test(url));
	if (!urls.length) throw new Error('Empty Parasail sitemap');
	async function worker() {
		while (urls.length) {
			const url = urls.pop();
			try {
				const html = await (await request(url)).text();
				if (!html.includes('Alice Moore') && !html.includes('Alice Alexandra Moore')) continue;
				for (const node of parse(html).querySelectorAll('script[type="application/ld+json"]')) {
					const meta = JSON.parse(node.rawText);
					if (meta['@type'] !== 'BlogPosting') continue;
					if (
						![meta.author]
							.flat()
							.some((author) => ['Alice Moore', 'Alice Alexandra Moore'].includes(author?.name))
					)
						continue;
					posts.set(
						url,
						publicPost({ url, title: meta.headline, date: meta.datePublished.slice(0, 10) })
					);
				}
			} catch (error) {
				console.warn(`Skipping ${url}: ${error.message}`);
			}
		}
	}
	await Promise.all([worker(), worker(), worker()]);
}

async function run() {
	let pulls = combine(history, [], key);
	let posts = combine(articles, [], (post) => post.url);
	try {
		const prior = await (await get('https://www.alicealexandra.com/career/archive.json')).json();
		pulls = combine(history, prior.pulls.map(publicPull), key);
		posts = combine(articles, prior.parasail.map(publicPost), (post) => post.url);
	} catch (error) {
		console.warn('Career archive fallback:', error.message);
	}
	const latest = [...pulls.values()].sort(byMerge)[0].merged;
	// Overlap three days to pick up delayed search indexing.
	const start = Date.parse(latest.slice(0, 10)) - 3 * day;
	const end = Date.parse(isoDay(Date.now()));
	await Promise.all([
		collect(pulls, start, end).catch((error) => console.warn('PR refresh stopped:', error.message)),
		refreshParasail(posts).catch((error) =>
			console.warn('Parasail refresh stopped:', error.message)
		)
	]);
	await writeFile('content/career/pulls.json', JSON.stringify([...pulls.values()].sort(byMerge)));
	await writeFile(
		'content/career/parasail.json',
		JSON.stringify([...posts.values()].sort((a, b) => b.date.localeCompare(a.date)))
	);
	console.log(`Career: ${pulls.size} public merges, ${posts.size} Parasail posts`);
}
if (import.meta.main) await run();
