import { loadPulls } from '#lib/server/career/archive.ts';
export const prerender = true;
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Indiana/Indianapolis' });
export async function load() {
	const pulls = await loadPulls();
	return {
		pulls: pulls.map((pull) => ({ ...pull, merged: localDate.format(new Date(pull.merged)) }))
	};
}
