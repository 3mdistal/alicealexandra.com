import { publicPost, publicPull } from './public.ts';
import { readFile } from 'node:fs/promises';
import { loadBuilderSnapshot } from '#lib/content/builder.ts';
import { loadPublications } from '#lib/content/career.ts';
import parasail from './parasail.json';
import pulls from './pulls.json';

// The production build refreshes public data into content/. Local and offline builds
// can use the same reviewed snapshot without needing GitHub access.
async function snapshot<T>(name: string, seed: T): Promise<T> {
	try {
		return JSON.parse(await readFile(`content/career/${name}.json`, 'utf8'));
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return seed;
		throw error;
	}
}

export const loadPulls = async () => (await snapshot('pulls', pulls)).map(publicPull);
export const loadParasail = async () => (await snapshot('parasail', parasail)).map(publicPost);

export async function loadWriting() {
	const [builder, vercel, posts] = await Promise.all([
		loadBuilderSnapshot(),
		loadPublications(),
		loadParasail()
	]);
	return [
		{
			slug: 'parasail',
			name: 'Parasail',
			articles: posts.map((post) => ({ ...post, kind: 'Blog' }))
		},
		{
			slug: 'builder',
			name: 'Builder.io',
			articles: builder.data.map((post) => ({
				title: post.title,
				url: post.url,
				date: post.publishedAt?.slice(0, 10) ?? '',
				kind: 'Blog'
			}))
		},
		{
			slug: 'vercel',
			name: 'Vercel',
			articles: vercel.map((post) => ({
				title: post.name,
				url: post.link,
				date: post.date,
				kind: post.type
			}))
		}
	];
}
