<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import WavyUnderline from '#lib/components/ui/wavy-underline.svelte';
	import type { PageProps } from './$types';
	import Entry from '../entry.svelte';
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
<nav class="tabs" aria-label="Publications">
	{#each [{ slug: 'writing', name: 'All' }, ...data.publications] as pub}
		<a href="/career/{pub.slug}" aria-current={data.current === pub.slug ? 'page' : undefined}
			>{pub.name}<WavyUnderline /></a
		>
	{/each}
</nav>
<div class="shelf">
	{#each data.groups as group}
		<section>
			<div class="line">
				<h2>{group.name}</h2>
				{#if all && group.articles.length > 4}
					<a class="jump" href="/career/{group.slug}">All {group.name} writing<LinkArrow /></a>
				{/if}
			</div>
			{#if group.slug === 'vercel'}<p>
					I wrote technical articles and customer stories at Vercel, and ghostwrote product
					announcements with the company’s leaders.
				</p>{/if}
			<ul>
				{#each all ? group.articles.slice(0, 4) : group.articles as post}
					<Entry
						href={post.url}
						title={post.title}
						date={post.date}
						label={group.slug === 'vercel' ? post.kind : ''}
					/>
				{:else}<li>There’s no writing available here right now.</li>{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	/* Keep the publications in place when a shorter list replaces a longer one. */
	.shelf {
		border-top: var(--ui-surface-border);
		padding-top: clamp(var(--space-24), 3.6cqw, var(--space-32));
		min-height: 100vh;
		overflow-anchor: none;
	}
	section + section {
		margin-top: clamp(var(--space-48), 7.5cqw, var(--space-64));
	}
	p {
		margin-bottom: clamp(var(--space-20), 3cqw, var(--space-32));
		max-width: 38em;
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-16), 2cqw, var(--font-size-18));
		text-wrap: pretty;
	}
	li {
		list-style: none;
	}
</style>
