const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

// The gallery uses "October 13, 2021" and the changelog uses "13 Oct 2021".
// Parse calendar days without the browser's locale or time zone.
export function calendarDay(input: string): string | undefined {
	const label = input.trim().replace(/^(\w+) (\d+), (\d{4})$/, '$2 $1 $3');
	const named = label.match(/^(\d{1,2}) (\w+) (\d{4})$/);
	let iso = label;
	if (named) {
		const month = months.indexOf(named[2]!.slice(0, 3)) + 1;
		iso = `${named[3]}-${String(month).padStart(2, '0')}-${named[1]!.padStart(2, '0')}`;
	}
	if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
	const date = new Date(iso);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : undefined;
}
