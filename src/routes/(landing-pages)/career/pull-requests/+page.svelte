<script lang="ts">
	import WavyUnderline from '#lib/components/ui/wavy-underline.svelte';
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import { afterNavigate, replaceState } from '$app/navigation';
	import { formatMonth, matches } from '../format.ts';
	import PullList from '../pull-list.svelte';
	let { data }: PageProps = $props();
	let query = $state('');
	let expanded = $state<string[]>([]);
	let org = $state('All');
	afterNavigate(({ to }) => {
		query = to?.url.searchParams.get('q') ?? '';
		const company = to?.url.searchParams.get('org');
		org = company === 'BuilderIO' || company === 'vercel' ? company : 'All';
	});
	function filter(text: string, company: string) {
		query = text;
		org = company;
		expanded = [];
		const url = new URL(page.url.href);
		if (query) url.searchParams.set('q', query);
		else url.searchParams.delete('q');
		if (org !== 'All') url.searchParams.set('org', org);
		else url.searchParams.delete('org');
		replaceState(url, page.state);
	}
	const filtered = $derived(
		data.pulls.filter(
			(pr) => (org === 'All' || pr.repo.startsWith(org + '/')) && matches(pr, query)
		)
	);
	const months = $derived(Object.entries(Object.groupBy(filtered, (pr) => pr.merged.slice(0, 7))));
</script>

<svelte:head>
	<title>Pull requests | Career | Alice Alexandra Moore</title>
	<meta
		name="description"
		content="Browse my merged public pull requests for Agent Native and other projects at Builder.io and Vercel."
	/>
</svelte:head>
<div class="filters" role="group" aria-label="Filter by organization">
	{#each ['All', 'BuilderIO', 'vercel'] as value}
		<button
			type="button"
			aria-pressed={org === value}
			onclick={() => {
				filter(query, value);
			}}>{value === 'vercel' ? 'Vercel' : value}<WavyUnderline /></button
		>
	{/each}
</div>
<div class="search">
	<svg viewBox="0 0 24 24" aria-hidden="true"
		><circle cx="10" cy="10" r="7" /><path d="M15 15l6 6" /></svg
	>
	<input
		type="search"
		aria-label="Search pull requests"
		placeholder="Search by title, repo or #"
		value={query}
		oninput={(event) => filter(event.currentTarget.value, org)}
	/>
	<span class="meta" aria-live="polite">{filtered.length.toLocaleString('en-US')} merged</span>
</div>
<div class="timeline">
	{#each months as [date, group], i (date)}
		{#if group}
			{@const limit = i === 0 ? 4 : 1}
			{@const open = expanded.includes(date)}
			<section>
				<h2>{formatMonth(date + '-01')}</h2>
				<div>
					<PullList pulls={group.slice(0, limit)} archive />
					{#if group.length > limit}
						<button
							class="toggle"
							type="button"
							aria-expanded={open}
							onclick={() =>
								(expanded = open
									? expanded.filter((value) => value !== date)
									: [...expanded, date])}
						>
							{open ? 'Show fewer' : `Show ${group.length - limit} more`} from {formatMonth(
								date + '-01'
							)}
						</button>
						{#if open}<PullList pulls={group.slice(limit)} archive />{/if}
					{/if}
				</div>
			</section>
		{/if}
	{:else}
		<p>No pull requests match this search.</p>
		<button
			class="clear"
			onclick={() => {
				filter('', 'All');
			}}>Clear filters</button
		>
	{/each}
</div>

<style>
	.filters,
	.search {
		display: flex;
		align-items: center;
		gap: var(--space-24);
	}
	button,
	input {
		border: none;
		background: none;
		color: inherit;
		font: inherit;
	}
	button {
		cursor: pointer;
		color: var(--color-text-muted);
	}
	.filters button {
		position: relative;
		padding-block: var(--space-8);
	}
	.filters button:is(:hover, :focus-visible, [aria-pressed='true']) {
		color: var(--color-reading-accent);
	}
	.toggle:is(:hover, :focus-visible),
	.clear {
		color: var(--color-reading-accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.search {
		gap: var(--space-12);
		margin-block: var(--space-16) var(--space-40);
		border-bottom: var(--ui-surface-border);
		padding-bottom: var(--space-8);
	}
	.search svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		width: var(--space-20);
	}
	input {
		flex: 1;
		min-width: 0;
		font-size: var(--font-size-18);
	}
	input::placeholder {
		color: var(--color-text-muted);
	}
	.timeline {
		min-height: 100vh;
		overflow-anchor: none;
	}
	section {
		display: grid;
		grid-template-columns: 21% 1fr;
		gap: var(--space-32);
	}
	section > div {
		position: relative;
		border-left: var(--ui-surface-border);
		padding: 0 0 var(--space-40) clamp(var(--space-16), 4cqw, var(--space-40));
		min-width: 0;
	}
	section > div::before {
		position: absolute;
		top: var(--space-16);
		left: calc(-1 * var(--space-4));
		border-radius: 50%;
		background: var(--color-reading-accent);
		width: var(--space-8);
		height: var(--space-8);
		content: '';
	}
	h2 {
		font-size: clamp(var(--font-size-24), 4cqw, var(--font-size-36));
	}
	.toggle {
		padding-block: var(--space-12);
		color: var(--color-reading-accent);
	}
	@container (max-width:580px) {
		section {
			display: block;
		}
		h2 {
			margin-bottom: var(--space-16);
		}
		section > div {
			margin-left: var(--space-4);
		}
		input {
			font-size: var(--font-size-16);
		}
		.search {
			gap: var(--space-6);
		}
	}
</style>
