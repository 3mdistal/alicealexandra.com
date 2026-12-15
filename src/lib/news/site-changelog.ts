import { calendarDay } from './calendar.ts';

export type SiteUpdateSummary = {
	id: string;
	dateIso: string;
	title: string;
	summary: string;
	link?: { label: string; href: string };
};

// Keep the technical log intact. An optional opening note doubles as the Site diary entry.
// Older releases use a version heading and put the date in italics underneath.
export function parseChangelogSummaries(markdown: string): SiteUpdateSummary[] {
	const days = new Map<string, SiteUpdateSummary>();
	for (const block of markdown.replace(/\r\n/g, '\n').split(/^## +/m).slice(1)) {
		const [heading, ...lines] = block.split('\n');
		const body = lines.join('\n').replace(/^\s+/, '');
		const legacy = body.match(/^_([^_\n]+)_\n/);
		const label = (legacy?.[1] ?? heading ?? '').replace(/ *\(\d+\) *$/, '').trim();
		const dateIso = calendarDay(label);
		// Numbered releases on the same day share a single diary entry.
		if (!dateIso || days.has(dateIso)) continue;

		const intro = body.slice(legacy?.[0].length ?? 0).trimStart();
		const [headline, paragraph, invitation] = intro.split(/\n\s*\n/);
		const title = headline?.match(/^### +(.+)$/)?.[1];
		const link = invitation?.match(/^\[([^\]]+)\]\((\/(?!\/)[^\s)]+)\)$/);
		const firstChange = intro.match(/^- +(.+)$/m)?.[1];
		if (!title && !firstChange) continue;

		days.set(dateIso, {
			id: 'site-' + dateIso,
			dateIso,
			title: title ?? intro.match(/^\*\*(.+?)\*\*$/m)?.[1] ?? 'Site update',
			summary: title
				? (paragraph ?? '').replace(/\s+/g, ' ').trim()
				: firstChange!.replace(/\s*\(#[\d, #]+\)/g, '').replace(/`/g, ''),
			...(title && link && { link: { label: link[1]!, href: link[2]! } })
		});
	}
	return [...days.values()].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
}
