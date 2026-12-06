import { error, type RequestHandler } from '@sveltejs/kit';
import {
	createBlogSourceChecksum,
	isValidBlogSlug,
	parseBlogMarkdown
} from '#lib/content/blog-source.ts';
import type { Config } from '@sveltejs/adapter-vercel';
import { isGitHubTimeout, loadPreferredContentTextFile } from '#lib/server/content-repo.ts';

// Room for the GitHub calls' own time limits to answer before Vercel's does.
export const config: Config = { maxDuration: 60 };

/** The file's text, or a 504 the editor can show when GitHub is too slow. */
async function loadEditableSource(filePath: string) {
	try {
		return await loadPreferredContentTextFile(filePath);
	} catch (caughtError) {
		if (isGitHubTimeout(caughtError)) {
			throw error(504, caughtError.message);
		}

		throw caughtError;
	}
}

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
