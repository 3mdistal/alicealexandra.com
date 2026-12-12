<script lang="ts">
	import { onMount } from 'svelte';
	import type { BlogPostMeta } from '#lib/content/blog.ts';
	import { spring } from '#lib/styles/spring.ts';

	let { posts, category = $bindable() }: { posts: BlogPostMeta[]; category: string | null } =
		$props();
	const categories = $derived([...new Set(posts.map((post) => post.category).filter(Boolean))]);
	const visiblePosts = $derived(
		category && categories.includes(category)
			? posts.filter((post) => post.category === category)
			: posts
	);
	let ready = $state(false);

	onMount(() => {
		ready = true;
	});
</script>

<div class="index" style:--spring={spring}>
	{#if categories.length}
		<div class="filters" role="group" aria-label="Filter posts by category" class:ready>
			{#each [null, ...categories] as item (item)}
				<button type="button" aria-pressed={category === item} onclick={() => (category = item)}>
					{item ?? 'All'}
					<svg aria-hidden="true" viewBox="0 0 48 8" preserveAspectRatio="none">
						<path d="M1 4 Q7 -1 13 4 T25 4 T37 4 Q42 0 47 4" vector-effect="non-scaling-stroke" />
					</svg>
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
					<svg class="arrow" aria-hidden="true" viewBox="0 0 28 22"
						><path d="M1 11H25M16 2l9 9-9 9" /></svg
					>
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
	svg {
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-width: 1.5;
	}
	button svg {
		position: absolute;
		bottom: 0;
		left: 0;
		opacity: 0;
		transition: opacity var(--duration-fast) var(--ease-standard);
		width: 100%;
		height: var(--space-8);
	}
	button:hover svg {
		opacity: 0.5;
	}
	button[aria-pressed='true'] {
		color: var(--color-reading-text);
	}
	button[aria-pressed='true'] svg {
		opacity: 1;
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
	.arrow {
		opacity: 0.65;
		transition:
			translate var(--duration-slower) var(--spring),
			opacity var(--duration-fast) var(--ease-standard);
		stroke-width: 1.35;
		width: clamp(var(--space-20), 3.4cqw, var(--space-32));
	}
	a:is(:hover, :focus-visible) {
		color: inherit;
		text-decoration: none;
	}
	a:is(:hover, :focus-visible) .arrow {
		translate: var(--space-6) 0;
		opacity: 1;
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
