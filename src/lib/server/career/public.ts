// Keep the build cache and the public endpoint on the same allowlist. Never
// serialize raw responses or additional fields from the content checkout.
export const parasailUrl = /^https:\/\/www\.parasail\.io\/blog\/[a-z0-9-]+$/;

export function publicPull({
	repo,
	number,
	title,
	merged
}: {
	repo: string;
	number: number;
	title: string;
	merged: string;
}) {
	if (
		!/^(?:BuilderIO|vercel)\/[\w.-]+$/.test(repo) ||
		!Number.isSafeInteger(number) ||
		number < 1 ||
		typeof title !== 'string' ||
		!title.trim() ||
		!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(merged) ||
		!Number.isFinite(Date.parse(merged))
	)
		throw new Error('Invalid public pull request');
	return { repo, number, title, merged };
}

export function publicPost({ url, title, date }: { url: string; title: string; date: string }) {
	if (
		!parasailUrl.test(url) ||
		typeof title !== 'string' ||
		!title.trim() ||
		!/^\d{4}-\d\d-\d\d$/.test(date) ||
		!Number.isFinite(Date.parse(date))
	)
		throw new Error('Invalid Parasail post');
	return { url, title, date };
}
