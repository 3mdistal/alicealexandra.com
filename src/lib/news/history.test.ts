import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseChangelogSummaries } from './site-changelog.ts';
import { studioHistory } from './studio-history.ts';

describe('Site diary', () => {
	it('reads a note and its destination, grouping numbered releases by calendar day', () => {
		const markdown = [
			'## 26 Dec 2025 (2)',
			'### A letter',
			'The first line\ncontinues here.',
			'[Read it](/blog)',
			'**Features**',
			'- Internal details. (#12)',
			'## 26 Dec 2025',
			'- Earlier that day'
		].join('\n\n');
		expect(parseChangelogSummaries(markdown.replaceAll('\n', '\r\n'))).toEqual([
			{
				id: 'site-2025-12-26',
				dateIso: '2025-12-26',
				title: 'A letter',
				summary: 'The first line continues here.',
				link: { label: 'Read it', href: '/blog' }
			}
		]);
	});

	it('falls back to a section and its first change on old or unannotated dates', () => {
		const notes = parseChangelogSummaries(
			'## v1.2\n\n_12 Dec 2025_\n\n**Features**\n\n- New gallery. (#43, #44)\n\n## 1 Jan 2026\n\n- A fix.'
		);
		expect(notes.map((n) => [n.dateIso, n.title, n.summary])).toEqual([
			['2026-01-01', 'Site update', 'A fix.'],
			['2025-12-12', 'Features', 'New gallery.']
		]);
	});

	it('keeps the diary and full history in step', () => {
		const log = readFileSync(new URL('../../../CHANGELOG.md', import.meta.url), 'utf8');
		const days = new Set([...log.matchAll(/^## (\d+ \w+ \d{4})/gm)].map((match) => match[1]));
		const notes = parseChangelogSummaries(log);
		expect(notes).toHaveLength(days.size);
		expect(notes.every((note) => note.title && note.summary)).toBe(true);
	});
});

it('links paintings by stable ID, skips missing dates and keeps dated project milestones', () => {
	const painting = { id: '1', name: 'A study', order: 1, imageUrl: '', description: '' };
	const entries = studioHistory([
		{ ...painting, date: 'October 13, 2021' },
		{ ...painting, id: '2', date: '' }
	]);
	expect(entries.filter((entry) => entry.category === 'illustrations')).toMatchObject([
		{ date: '2021-10-13', title: 'A study', href: '/studio/illustrations?painting=1' }
	]);
	expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
	expect(entries).toContainEqual(
		expect.objectContaining({ category: 'arcade', action: 'archived', date: '2024-10-14' })
	);
});
