<script lang="ts">
	import type { Snapshot } from '@sveltejs/kit';
	import type { BlogPostMeta } from '#lib/content/blog.ts';
	import Blog from './blog.svelte';
	import BlogHero from './blog-hero.svelte';

	let { data }: { data: { posts: BlogPostMeta[] } } = $props();
	let category = $state<string | null>(null);

	// Return from an article to the same filtered list.
	export const snapshot: Snapshot<string | null> = {
		capture: () => category,
		restore: (value) => {
			category = value;
		}
	};
</script>

<svelte:head>
	<title>Blog | Alice Alexandra Moore</title>
	<meta
		name="description"
		content="Blog entries and writing that doesn't quite fit anywhere else, from Alice Alexandra Moore."
	/>
	<link rel="canonical" href="https://www.alicealexandra.com/blog" />

	<meta property="og:url" content="https://www.alicealexandra.com/blog" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Alice Alexandra Moore" />
	<meta property="og:title" content="Blog" />
	<meta
		property="og:description"
		content="Blog entries and writing that doesn't quite fit anywhere else, from Alice Alexandra Moore."
	/>
	<meta
		property="og:image"
		content="https://pub-a1233e2ec22b407fb8ef2b8a06521728.r2.dev/site/images/bird.webp"
	/>

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:site" content="@tempoimmaterial" />
	<meta name="twitter:creator" content="@tempoimmaterial" />
	<meta name="twitter:domain" content="alicealexandra.com" />
	<meta name="twitter:url" content="https://www.alicealexandra.com/blog" />
	<meta name="twitter:title" content="Blog" />
	<meta
		name="twitter:description"
		content="Blog entries and writing that doesn't quite fit anywhere else, from Alice Alexandra Moore."
	/>
	<meta
		name="twitter:image"
		content="https://pub-a1233e2ec22b407fb8ef2b8a06521728.r2.dev/site/images/bird.webp"
	/>
</svelte:head>

<main>
	<BlogHero />
	<Blog posts={data.posts} bind:category />
</main>

<style>
	main {
		background: var(--color-reading-bg);
		min-height: 100vh;
	}
</style>
