import { loadPulls, loadWriting } from '#lib/server/career/archive.ts';
export const prerender = true;
export async function load() {
	const [pulls, publications] = await Promise.all([loadPulls(), loadWriting()]);
	const articles = publications.flatMap((group) =>
		group.articles.map((article) => ({ ...article, publisher: group.name }))
	);
	function selected(...numbers: number[]) {
		return numbers.flatMap((number) =>
			pulls.filter((pr) => pr.repo === 'BuilderIO/agent-native' && pr.number === number)
		);
	}
	const article = (slug: string) =>
		articles.find((post) => post.url.endsWith('/' + slug) && post.date);
	return {
		projects: [
			{
				name: 'Agent Native Content',
				term: 'Content',
				story:
					'I spend most of my time building Content. If an agent rewrites a paragraph, I want to see which words changed, keep the edits I like, and undo the ones I regret.',
				article: article('connecting-teams-agentic-apps'),
				pulls: selected(10579, 10913, 10466)
			},
			{
				name: 'Clips',
				term: 'Clips',
				story:
					'I also work on Clips. I can point to a bug in a screen recording, send the link to an agent, and let it look at the exact frame I meant.',
				article: article('clips-loom-alternative'),
				pulls: selected(10440, 10855, 10645)
			}
		],
		other: selected(10739, 9559, 10006, 9863),
		writing: publications.flatMap((group) => {
			const post = articles.find(
				(item) =>
					item.publisher === group.name &&
					!item.url.endsWith('/clips-loom-alternative') &&
					!item.url.endsWith('/connecting-teams-agentic-apps')
			);
			return post ? [post] : [];
		})
	};
}
