<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import WavyUnderline from '#lib/components/ui/wavy-underline.svelte';
	import { onMount } from 'svelte';
	import type { BlogPostMeta } from '#lib/content/blog.ts';
	import { spring } from '#lib/styles/spring.ts';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	let { posts }: { posts: BlogPostMeta[] } = $props();
	const categories = $derived([...new Set(posts.map((post) => post.category).filter(Boolean))]);

	// Prerender all posts, then apply the category from the incoming link.
	let ready = $state(false);
	onMount(() => {
		ready = true;
	});
	const requested = $derived(
		ready ? (page.shallow?.url ?? page.url).searchParams.get('category') : null
	);
	const category = $derived(categories.find((item) => item === requested) ?? null);
	const visiblePosts = $derived(
		category ? posts.filter((post) => post.category === category) : posts
	);

	function selectCategory(item: string | null) {
		const url = new URL(page.url.href);
		if (item) url.searchParams.set('category', item);
		else url.searchParams.delete('category');
		return goto(url, { shallow: true, replace: true, state: page.state });
	}
</script>

<div class="index" style:--spring={spring}>
	{#if categories.length}
		<div class="filters" role="group" aria-label="Filter posts by category" class:ready>
			{#each [null, ...categories] as item (item)}
				<button type="button" aria-pressed={category === item} onclick={() => selectCategory(item)}>
					{item ?? 'All'}
					<WavyUnderline />
				</button>
			{/each}
		</div>
	{/if}
	<ul aria-label="Blog posts">
		{#each visiblePosts as post (post.slug)}
			<li>
				<a href="/blog/{post.slug}">
					<div class="meta">
						<time datetime={post.publicationDate}
							>{post.formattedPublicationDate.replace(/^(\w{3})\w+/, '$1')}</time
						>
						{#if post.category}<span>{post.category}</span>{/if}
					</div>
					<div class="words">
						<h2>{post.title}</h2>
						{#if post.subtitle}<p>{post.subtitle}</p>{/if}
					</div>
					<LinkArrow size="large" />
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	.index {
		--a11y-focus-color: var(--color-reading-text);
		container-type: inline-size;
		margin: auto;
		padding-inline: 7%;
		max-width: calc(var(--content-column) + 14%);
		color: var(--color-reading-text);
		font-weight: var(--font-weight-regular);
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4) clamp(var(--space-16), 4.65cqw, var(--space-40));
		visibility: hidden;
		padding-block: var(--space-12) var(--space-16);
	}
	.ready {
		visibility: visible;
	}
	button {
		position: relative;
		cursor: pointer;
		border: none;
		background: none;
		color: var(--color-reading-muted);
		font-size: clamp(var(--font-size-14), 2.25cqw, var(--font-size-20));
	}
	button[aria-pressed='true'] {
		color: var(--color-reading-text);
	}
	ul {
		padding-bottom: var(--space-80);
		/* Keep the filters in place when a shorter list would otherwise
		   push the current scroll position past the end of the page. */
		min-height: 100vh;
		overflow-anchor: none;
		list-style: none;
	}
	li {
		border-top: var(--ui-control-border-width) solid
			color-mix(in srgb, var(--color-reading-muted) 26%, transparent);
	}
	a {
		display: grid;
		grid-template-columns: max(16cqw, var(--space-96)) minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-8) clamp(var(--space-12), 3.5cqw, var(--space-32));
		padding-block: clamp(var(--space-20), 3.6cqw, var(--space-32));
		overflow-wrap: anywhere;
	}
	.meta {
		align-self: start;
		padding-top: 0.28em;
		color: var(--color-reading-muted);
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
	}
	span {
		display: block;
		margin-top: 0.3em;
	}
	h2 {
		font-size: clamp(var(--font-size-24), 4.28cqw, var(--font-size-40));
		line-height: 1.1;
		letter-spacing: -0.033em;
		text-wrap: pretty;
	}
	p {
		margin-top: var(--space-6);
		color: var(--color-reading-muted);
		font: italic var(--font-weight-light)
			clamp(var(--font-size-16), 2.6cqw, var(--font-size-24))/1.32 var(--font-serif);
	}
	a:is(:hover, :focus-visible) {
		color: inherit;
		text-decoration: none;
	}
	@container (max-width: 480px) {
		.filters {
			column-gap: var(--space-6);
			justify-content: space-between;
			/* Leave room for the fixed menu as the filters scroll past it. */
			padding-inline-end: calc(var(--space-80) - 7vw);
		}
		button {
			font-size: clamp(var(--font-size-12), 3.75vw, var(--font-size-14));
		}
		a {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.meta {
			grid-column: 1/-1;
			padding: 0;
		}
		span {
			display: inline;
		}
		span::before {
			content: ' · ' / '';
		}
	}
</style>
