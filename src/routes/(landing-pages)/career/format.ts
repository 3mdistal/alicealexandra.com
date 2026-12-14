export type Pull = { repo: string; number: number; title: string; merged: string };
const month = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	year: 'numeric',
	timeZone: 'UTC'
});
const day = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC'
});
export function formatMonth(date: string) {
	return month.format(new Date(date));
}
export function formatDate(date: string) {
	return day.format(new Date(date));
}
export function matches(pull: Pull, query: string) {
	return `${pull.repo} #${pull.number} ${pull.title}`
		.toLowerCase()
		.includes(query.trim().toLowerCase());
}
