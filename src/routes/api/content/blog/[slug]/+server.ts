import { error, type RequestHandler } from '@sveltejs/kit';
import {
	createBlogSourceChecksum,
	isValidBlogSlug,
	parseBlogMarkdown
} from '#lib/content/blog-source.ts';
import type { Config } from '@sveltejs/adapter-vercel';
import { loadEditableSource } from '#lib/server/content-repo.ts';

// Room for the GitHub calls' own time limits to answer before Vercel's does.
export const config: Config = { maxDuration: 60 };

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.isOwner) {
		throw error(403, 'Owner session required.');
	}

	const slug = params.slug;
	if (!slug || !isValidBlogSlug(slug)) {
		throw error(400, 'Invalid blog slug.');
	}

	const source = await loadEditableSource(`blog/${slug}.md`);
	if (!source) {
		throw error(404, 'Blog post not found.');
	}

	const document = parseBlogMarkdown(source.content);
	return Response.json({
		frontmatter: document.frontmatter,
		content: document.body,
		checksum: createBlogSourceChecksum(source.content),
		rawSource: source.content
	});
};
