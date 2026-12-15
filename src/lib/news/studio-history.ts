import type { Illustration } from '#lib/content/studio.ts';
import { calendarDay } from './calendar.ts';
import { STUDIO_NEWS, type NewsEntry } from './updates.ts';

const originalArcade = [
	['breakout', 'A Crazy Shitty Version of Breakout'],
	['constellations', 'Sometimes the Colors Look Good But Often They Look Like LSD Puke'],
	['shapes', 'Coding Toys for Three-Year-Olds Is Harder Than It Looks'],
	['jump', 'Moving, Sliding, Jumping']
] as const;

// Source dates and the distinction between releases and archive records are in README.md.
const milestones: Omit<NewsEntry, 'area' | 'id'>[] = [
	{
		category: 'arcade',
		date: '2023-11-21',
		title: 'The Arcade opens',
		href: '/studio/arcade',
		action: 'added'
	},
	...originalArcade.map(([slug, title]) => ({
		category: 'arcade' as const,
		date: '2024-10-14',
		title,
		href: `/studio/arcade/${slug}`,
		action: 'archived' as const
	})),
	{
		category: 'arcade',
		date: '2025-08-11',
		title: 'Moving, Sliding, Jumping gets adjustable physics',
		href: '/studio/arcade/jump',
		action: 'edited'
	},
	{
		category: 'arcade',
		date: '2026-03-10',
		title: "I Learned About Flow Fields and Now I Can't Stop Staring",
		href: '/studio/arcade/flow',
		action: 'added'
	},
	{
		category: 'jukebox',
		date: '2021-06-11',
		title: 'Raekm Descends',
		href: 'https://soundcloud.com/tempoimmaterial/raekm-descends',
		action: 'added'
	},
	{
		category: 'jukebox',
		date: '2021-06-16',
		title: 'Vaska at Academy',
		href: 'https://soundcloud.com/tempoimmaterial/vaska-at-academy',
		action: 'added'
	},
	{
		category: 'feeling-machines',
		date: '2026-03-17',
		title: 'The Unspeakable Middle',
		href: 'https://feelingmachines.alicealexandra.com/the-unspeakable-middle',
		action: 'added'
	},
	{
		category: 'feeling-machines',
		date: '2026-03-21',
		title: "What the Headlines Won't Tell You",
		href: 'https://feelingmachines.alicealexandra.com/what-the-headlines-wont-tell-you',
		action: 'added'
	},
	{
		category: 'feeling-machines',
		date: '2026-04-26',
		title: 'Access Meets Appetite',
		href: 'https://feelingmachines.alicealexandra.com/access-meets-appetite',
		action: 'added'
	},
	{
		category: 'projects',
		date: '2024-09-25',
		title: 'A home for Birds of Malaiseville',
		href: 'https://www.birdsofmalaiseville.com/',
		action: 'added'
	},
	{
		category: 'projects',
		date: '2024-10-14',
		title: 'Betson, Ohio goes online',
		href: 'https://betson.alicealexandra.com/',
		action: 'added'
	},
	{
		category: 'projects',
		date: '2025-12-26',
		title: 'Anthropotpourri',
		href: 'https://anthropotpourri.vercel.app/',
		action: 'archived'
	}
];

export function studioHistory(paintings: Illustration[]): NewsEntry[] {
	const entries: NewsEntry[] = milestones.map((entry) => ({
		...entry,
		id: `studio-${entry.date}-${entry.href}`,
		area: 'studio'
	}));
	for (const painting of paintings) {
		const date = calendarDay(painting.date);
		if (!date) continue;
		entries.push({
			id: `studio-illustration-${painting.id}`,
			date,
			area: 'studio',
			category: 'illustrations',
			action: 'added',
			title: painting.name,
			href: `/studio/illustrations?painting=${encodeURIComponent(painting.id)}`
		});
	}
	return [...STUDIO_NEWS, ...entries];
}
