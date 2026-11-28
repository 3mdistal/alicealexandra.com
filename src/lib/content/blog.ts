// Blog post shapes, shared by the server loaders (blog.server.ts) and the pages
// that render them. The loaders themselves are server-only.

export interface BlogPostMeta {
	id: string;
	slug: string;
	title: string;
	subtitle: string;
	category: string;
	publicationDate: string;
	formattedPublicationDate: string;
	readTime: string;
	coverImage: string;
}

export interface BlogPost extends BlogPostMeta {
	summary: string;
	ogDescription: string;
	coverImageCaption: string;
	notionId: string;
	content: string;
}
