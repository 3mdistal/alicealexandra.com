<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import WavyUnderline from '#lib/components/ui/wavy-underline.svelte';
	import type { PageProps } from './$types';
	import { formatMonth } from '../format.ts';
	let { data }: PageProps = $props();
	const all = $derived(data.current === 'writing');
	const name = $derived(all ? 'Writing' : data.groups[0]?.name);
</script>

<svelte:head>
	<title>{name} | Career | Alice Alexandra Moore</title>
	<meta
		name="description"
		content={all
			? 'My published writing for Parasail, Builder.io and Vercel.'
			: `Articles and other work for ${name} by Alice Alexandra Moore.`}
	/>
</svelte:head>
<div class="book">
	<nav aria-label="Publications">
		{#each [{ slug: 'writing', name: 'All' }, ...data.publications] as pub}
			<a href="/career/{pub.slug}" aria-current={data.current === pub.slug ? 'page' : undefined}
				>{pub.name}<WavyUnderline /></a
			>
		{/each}
	</nav>
	<div>
		{#each data.groups as group}
			<section>
				<h2>{group.name}</h2>
				{#if group.slug === 'vercel'}<p class="meta">
						I wrote technical articles and customer stories at Vercel, and ghostwrote product
						announcements with the company’s leaders.
					</p>{/if}
				{#each all ? group.articles.slice(0, 4) : group.articles as post}
					<a class="row" href={post.url} target="_blank" rel="noreferrer">
						<div>
							<span class="meta"
								>{#if post.date}<time datetime={post.date}>{formatMonth(post.date)}</time
									>{/if}{#if group.slug === 'vercel'}
									· {post.kind}{/if}</span
							>
							<h3>{post.title}</h3>
						</div>
						<LinkArrow direction="external" />
					</a>
				{:else}<p>There’s no writing available here right now.</p>{/each}
				{#if all && group.articles.length > 4}
					<a class="jump" href="/career/{group.slug}">All {group.name} writing<LinkArrow /></a>
				{/if}
			</section>
		{/each}
	</div>
</div>

<style>
	.book {
		display: grid;
		grid-template-columns: 22% 1fr;
		align-items: start;
		gap: var(--space-40);
		min-height: 100vh;
	}
	nav {
		display: flex;
		position: sticky;
		top: var(--space-32);
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-12);
		font-size: var(--font-size-18);
	}
	section + section {
		margin-top: var(--space-64);
	}
	h2,
	p {
		margin-bottom: var(--space-20);
	}
	h3 {
		margin-top: var(--space-6);
	}
	.jump {
		margin-top: var(--space-12);
	}
	@container (max-width:650px) {
		.book {
			display: block;
		}
		nav {
			position: static;
			flex-direction: row;
			flex-wrap: wrap;
			gap: var(--space-16);
			margin-bottom: var(--space-32);
			font-size: var(--font-size-16);
		}
	}
</style>
