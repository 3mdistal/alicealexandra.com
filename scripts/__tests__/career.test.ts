import { expect, it, vi } from 'vitest';
import { collect, combine, refreshParasail } from '../refresh-career.mjs';
import { publicPull } from '../../src/lib/server/career/public.ts';

const repo = 'BuilderIO/agent-native';
const pr = { repo, number: 41, title: 'Make changes reviewable', merged: '2026-12-09T11:00:00Z' };
const item = {
	user: { login: '3mdistal' },
	repository_url: 'https://api.github.com/repos/' + repo,
	number: 42,
	title: pr.title,
	pull_request: { merged_at: pr.merged }
};
const start = Date.parse('2026-12-09');
const end = Date.parse('2026-12-10');

it('keeps the baseline, rejects duplicate keys and projects only public metadata', () => {
	const extra = { ...pr, body: 'unrelated data' };
	expect(publicPull(extra)).toEqual(pr);
	expect(() => publicPull({ ...pr, repo: 'other/repo' })).toThrow();
	expect(() => combine([pr], [pr, pr], (p) => p.number)).toThrow();
	expect(combine([pr], [{ ...pr, number: 42 }], (p) => p.number).size).toBe(2);
});
it('splits large ranges and preserves only completed windows after a rate limit', async () => {
	const rows = new Map();
	const request = vi
		.fn()
		.mockResolvedValueOnce(Response.json({ total_count: 1300, items: [] }))
		.mockResolvedValueOnce(Response.json({ total_count: 1, items: [item] }))
		.mockRejectedValueOnce(new Error('rate limit'));
	await expect(collect(rows, start, end, request)).rejects.toThrow('rate limit');
	expect(rows.get(repo + '#42')).toEqual({ ...pr, number: 42 });
	expect(request.mock.calls[2]?.[0].searchParams.get('q')).toContain(
		'merged:2026-12-10..2026-12-10'
	);
});
it('does not advance through missing or repeated pages', async () => {
	const rows = new Map();
	const request = async () => Response.json({ total_count: 2, items: [item, item] });
	await expect(collect(rows, start, end, request)).rejects.toThrow('pagination');
	expect(rows.size).toBe(0);
});
it('keeps previous bylines, skips failed pages and matches author credits only', async () => {
	const posts = new Map([['previous', {}]]);
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	const prefix = 'https://www.parasail.io/blog/';
	try {
		await refreshParasail(posts, async (url: string) => {
			if (url.endsWith('.xml'))
				return new Response(
					'<urlset>' +
						['mention', 'byline', 'missing']
							.map((slug) => `<url><loc>${prefix + slug}</loc></url>`)
							.join('') +
						'</urlset>'
				);
			if (url.endsWith('missing')) throw new Error('offline');
			return new Response(
				`Alice Moore<script type="application/ld+json">{"@type":"BlogPosting","headline":"Test","datePublished":"2026-12-10","author":{"name":"${url.endsWith('byline') ? 'Alice Moore' : 'Somebody else'}"}}</script>`
			);
		});
		expect([...posts.keys()]).toEqual(['previous', prefix + 'byline']);
		expect(warn).toHaveBeenCalledOnce();
	} finally {
		warn.mockRestore();
	}
});
