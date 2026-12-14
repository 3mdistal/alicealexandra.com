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
<div class="tabs" role="group" aria-label="Filter by organization">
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
	<span aria-live="polite">{filtered.length.toLocaleString('en-US')} merged</span>
</div>
<div class="timeline">
	{#each months as [date, group], i (date)}
		{#if group}
			{@const limit = i === 0 ? 4 : 1}
			{@const open = expanded.includes(date)}
			{@const name = formatMonth(date + '-01')}
			<section>
				<div class="line">
					<h2>{name}</h2>
					{#if group.length > limit}
						<button
							type="button"
							aria-expanded={open}
							aria-label="{open ? 'Show fewer' : `Show ${group.length - limit} more`} from {name}"
							onclick={() =>
								(expanded = open
									? expanded.filter((value) => value !== date)
									: [...expanded, date])}
							>{open ? 'Show fewer' : `Show ${group.length - limit} more`}<WavyUnderline /></button
						>
					{/if}
				</div>
				<PullList pulls={open ? group : group.slice(0, limit)} archive />
			</section>
		{/if}
	{:else}
		<p>No pull requests match this search.</p>
		<button
			type="button"
			onclick={() => {
				filter('', 'All');
			}}>Clear filters<WavyUnderline /></button
		>
	{/each}
</div>

<style>
	.search {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-12);
		border-bottom: var(--ui-surface-border);
		padding-bottom: var(--space-8);
	}
	.search svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-width: 1.5;
		width: var(--space-20);
	}
	.search span {
		margin-left: auto;
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
	}
	input {
		/* Move the count below the search field before it clips the hint. */
		flex: 1 1 min(12rem, 75%);
		border: none;
		background: none;
		min-width: 0;
		color: inherit;
		font: inherit;
		font-size: clamp(var(--font-size-16), 2cqw, var(--font-size-18));
	}
	input::placeholder {
		opacity: 1;
		color: var(--color-text-muted);
	}
	.timeline {
		padding-top: clamp(var(--space-24), 3.6cqw, var(--space-32));
		min-height: 100vh;
		overflow-anchor: none;
	}
	.timeline button {
		position: relative;
		cursor: pointer;
		border: none;
		background: none;
		color: var(--color-reading-accent);
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
	}
	section + section {
		margin-top: clamp(var(--space-32), 5cqw, var(--space-48));
	}
	h2 {
		font-size: clamp(var(--font-size-24), 4cqw, var(--font-size-36));
	}
</style>
