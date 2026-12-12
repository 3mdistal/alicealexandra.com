import { error } from '@sveltejs/kit';
import { loadWriting } from '#lib/server/career/archive.ts';
export const prerender = true;
export async function entries() {
	return [
		{ publication: 'writing' },
		...(await loadWriting()).map(({ slug }) => ({ publication: slug }))
	];
}
export async function load({ params }: { params: { publication: string } }) {
	const all = await loadWriting();
	const groups =
		params.publication === 'writing'
			? all
			: all.filter((group) => group.slug === params.publication);
	if (!groups.length) error(404, 'Publication not found');
	return {
		groups,
		publications: all.map(({ slug, name }) => ({ slug, name })),
		current: params.publication
	};
}
