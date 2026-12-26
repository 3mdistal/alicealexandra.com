<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { marked } from 'marked';
	import { spring } from '#lib/styles/spring.ts';
	import WavyUnderline from '#lib/components/ui/wavy-underline.svelte';
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import PostalMarks from './postal-marks.svelte';
	import type { NewsMainTab, StudioNewsCategory } from '#lib/news/updates.ts';
	import { parseChangelogSummaries } from '#lib/news/site-changelog.ts';
	import changelog from '../../../../CHANGELOG.md?raw';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const sections = ['all', 'studio', 'career', 'blog', 'site'] as const;
	const collections: Record<string, string> = {
		hfc: 'Hymns for Calliope',
		postcards: 'Postcards',
		'tall-tales': 'Tall Tales',
		illustrations: 'Illustrations',
		arcade: 'Arcade',
		jukebox: 'Jukebox',
		projects: 'Other projects'
	} satisfies Record<StudioNewsCategory, string>;
	// An archived work is dated by when this site first recorded it, not by when it was published.
	const notes: Record<string, string> = {
		edited: 'Edited',
		removed: 'Removed',
		archived: 'In the archive'
	};
	// Sections with a second row of filters, and the URL parameter that keeps each choice.
	const secondary = {
		studio: { param: 'studio', label: 'Studio collections' },
		blog: { param: 'category', label: 'Blog categories' }
	};
	const dates = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const summaries = parseChangelogSummaries(changelog);
	const fullLog = $derived(
		marked.parse(
			changelog.replace(
				/\(#(\d+)\)/g,
				'([#$1](https://github.com/3mdistal/alicealexandra.com/pull/$1))'
			),
			{ async: false }
		)
	);

	// Prerender the complete feed. Apply saved filters once the browser URL is available.
	let ready = $state(false);
	onMount(() => {
		ready = true;
	});
	const params = $derived.by(() => {
		if (!ready) return new URLSearchParams();
		const query = (page.shallow?.url ?? page.url).searchParams;
		// Older bookmarks point to the former Studio collection.
		if (query.get('tab') === 'studio' && query.get('studio') === 'feeling-machines') {
			return new URLSearchParams({ tab: 'blog', category: 'Tech' });
		}
		return query;
	});
	const tab = $derived(
		params.get('tab') === 'about'
			? 'about'
			: (sections.find((s) => s === params.get('tab')) ?? 'all')
	);
	const showFull = $derived(params.get('site') === 'full');
	const group = $derived(tab === 'studio' || tab === 'blog' ? secondary[tab] : undefined);
	const inSection = $derived(data.entries.filter((e) => tab === 'all' || e.area === tab));
	// Only categories with entries get a button. Blog puts the most recently used first.
	const names = $derived.by(() => {
		const used = new Set<string>(inSection.map((e) => e.category));
		return tab === 'studio' ? Object.keys(collections).filter((name) => used.has(name)) : [...used];
	});
	// An empty name means All, so a category can be called anything.
	const chosen = $derived((group && names.find((name) => name === params.get(group.param))) ?? '');
	const entries = $derived(chosen ? inSection.filter((e) => e.category === chosen) : inSection);

	function describe(entry: PageProps['data']['entries'][number]) {
		const category = entry.area === 'studio' ? collections[entry.category] : entry.category;
		// Latest mixes every section, so a post there also says it's from the blog.
		const origin = entry.area === 'blog' && tab === 'all' ? 'Blog' : '';
		return [origin, category, notes[entry.action]].filter(Boolean).join(' · ');
	}

	function select(section: NewsMainTab | 'all', param = '', value = '') {
		const url = new URL(page.url.href);
		for (const name of ['tab', 'studio', 'category', 'site']) url.searchParams.delete(name);
		if (section !== 'all') url.searchParams.set('tab', section);
		if (value) url.searchParams.set(param, value);
		return goto(url, { shallow: true, replace: true, state: page.state });
	}
</script>

<svelte:head>
	<title>News</title>
	<meta
		name="description"
		content="New writing, studio work and updates from Alice Alexandra Moore."
	/>
</svelte:head>

<main style:--spring={spring}>
	<header>
		<div class="column">
			<a href="/">tempo immaterial</a>
			<div class="scene">
				<h1>news.</h1>
				<svg viewBox="0 0 1000 254" aria-hidden="true">
					<PostalMarks />
					<path
						fill="var(--color-reading-wave)"
						d="M-5000 115H-200 Q-90 115 10 145C328 243 605 15 1010 115Q1160 149 1320 149H6000V260H-5000Z"
					/>
					<path
						fill="var(--color-reading-bg)"
						d="M-5000 115H-200 Q-90 115 10 145C328 267 605 25 1010 151Q1160 197 1320 197H6000V260H-5000Z"
					/>
					<g class="postmark">
						{#each [0, 14, 28] as offset}
							<path transform="translate(0 {offset})" d="M325 67c65 45 88 -32 160 0s95 -32 163 0" />
						{/each}
					</g>
				</svg>
				<img
					src="/images/news/letter.webp"
					width="900"
					height="600"
					alt="A sealed envelope with handwritten letters and a sprig of eucalyptus."
					fetchpriority="high"
				/>
			</div>
		</div>
	</header>

	<div class="feed">
		<div class="filters" role="group" aria-label="Filter news" class:ready>
			{#each sections as section}
				<button aria-pressed={tab === section} onclick={() => select(section)}
					>{section === 'all'
						? 'Latest'
						: section[0]?.toUpperCase() + section.slice(1)}<WavyUnderline /></button
				>
			{/each}
		</div>
		{#if group && names.length}
			<div class="filters secondary" role="group" aria-label={group.label}>
				{#each ['', ...names] as name}
					<button aria-pressed={chosen === name} onclick={() => select(tab, group.param, name)}
						>{(tab === 'studio' ? collections[name] : name) || 'All'}<WavyUnderline /></button
					>
				{/each}
			</div>
		{/if}

		{#if tab === 'site'}
			<button
				class="toggle"
				aria-expanded={showFull}
				onclick={() => select('site', 'site', showFull ? '' : 'full')}
				>{showFull ? 'Hide full changelog' : 'View full changelog'}<WavyUnderline /></button
			>
			{#if showFull}
				<div data-prose>{@html fullLog}</div>
			{:else}
				<ul aria-label="Site updates">
					{#each summaries as item (item.id)}
						<li class="update">
							<time datetime={item.dateIso}>{dates.format(new Date(item.dateIso))}</time>
							<div>
								<h2>{item.title}</h2>
								<p>{item.summary}</p>
								{#if item.link}
									<a class="jump" href={item.link.href}>{item.link.label}<LinkArrow /></a>
								{/if}
							</div>
						</li>
					{:else}<li>No site updates yet.</li>
					{/each}
				</ul>
			{/if}
		{:else if tab === 'about'}
			<p>Coming soon. Life events, books, movies, and other personal notes.</p>
		{:else}
			<ul aria-label="Latest updates">
				{#each entries as entry (entry.id)}
					<li>
						<svelte:element
							this={entry.href ? 'a' : 'article'}
							class="entry"
							href={entry.href || undefined}
							target={entry.external ? '_blank' : undefined}
							rel={entry.external ? 'noopener noreferrer' : undefined}
						>
							<div class="meta">
								<time datetime={entry.date}>{dates.format(new Date(entry.date))}</time>
								<span class={entry.area}>{describe(entry)}</span>
							</div>
							<h2>{entry.title}</h2>
							{#if entry.href}<LinkArrow
									size="large"
									direction={entry.external ? 'external' : 'forward'}
								/>{/if}
						</svelte:element>
					</li>
				{:else}<li>No updates yet.</li>
				{/each}
			</ul>
		{/if}
	</div>
</main>

<style>
	main {
		--a11y-focus-color: var(--color-text);
		background: var(--color-reading-bg);
		min-height: 100vh;
	}
	header {
		margin-bottom: calc(-1 * var(--landing-wave-overlap));
		background: var(--color-bg);
		overflow: clip;
	}
	.column {
		container-type: inline-size;
		margin: auto;
		max-width: calc(var(--content-column) / 0.86);
	}
	header a {
		display: inline-block;
		margin: var(--space-24) 7%;
		font: var(--font-weight-light) clamp(var(--font-size-14), 2cqw, var(--font-size-20))
			var(--font-serif);
		letter-spacing: 0.23em;
	}
	.scene {
		position: relative;
		margin-top: max(var(--space-12), 8cqw - var(--space-64));
	}
	h1 {
		position: absolute;
		top: 0;
		left: 6.6%;
		font-style: italic;
		font-size: max(var(--font-size-32), 8.6cqw);
		line-height: 1.06;
		letter-spacing: -0.042em;
	}
	svg {
		width: 100%;
		overflow: visible;
	}
	.postmark {
		opacity: 0.52;
		fill: none;
		stroke: var(--color-text-muted);
		stroke-linecap: round;
		stroke-width: 1.6;
	}
	img {
		position: absolute;
		top: -3cqw;
		right: 9%;
		transform-origin: 50% 65%;
		width: 39%;
	}
	.feed {
		container-type: inline-size;
		margin: auto;
		padding-bottom: var(--space-96);
		width: 86%;
		max-width: var(--content-column);
		font-weight: var(--font-weight-regular);
		overflow-wrap: anywhere;
	}
	.filters {
		display: flex;
		column-gap: clamp(var(--space-12), 4.65cqw, var(--space-40));
		flex-wrap: wrap;
		visibility: hidden;
		padding-block: var(--space-12) var(--space-16);
	}
	.ready,
	.secondary {
		visibility: visible;
	}
	.secondary {
		padding-top: 0;
	}
	button {
		position: relative;
		cursor: pointer;
		border: none;
		background: none;
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-14), 2.25cqw, var(--font-size-20));
	}
	.secondary button,
	.toggle {
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
	}
	.toggle {
		margin-bottom: var(--space-20);
	}
	button[aria-pressed='true'],
	button:hover {
		color: var(--color-text);
	}
	ul {
		min-height: 100vh;
		overflow-anchor: none;
		list-style: none;
	}
	li {
		border-top: var(--ui-control-border-width) solid var(--color-border);
	}
	.entry,
	.update {
		display: grid;
		grid-template-columns: max(19cqw, var(--space-128)) minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-6) clamp(var(--space-12), 3.5cqw, var(--space-32));
		padding-block: clamp(var(--space-20), 3cqw, var(--space-32));
	}
	.entry:hover {
		color: inherit;
		text-decoration: none;
	}
	.meta,
	time {
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
		line-height: 1.4;
	}
	span {
		display: block;
		margin-top: 0.2em;
		font-size: 0.9em;
	}
	.studio {
		color: var(--color-news-studio);
	}
	.career {
		color: var(--color-news-career);
	}
	.blog {
		color: var(--color-news-blog);
	}
	h2 {
		font-size: clamp(var(--font-size-24), 3.65cqw, var(--font-size-36));
		line-height: 1.15;
		letter-spacing: -0.028em;
		text-wrap: pretty;
	}
	.update {
		grid-template-columns: max(19cqw, var(--space-128)) 1fr;
		align-items: baseline;
	}
	.update p {
		margin-top: var(--space-8);
		max-width: var(--content-measure);
		font: italic var(--font-weight-light)
			clamp(var(--font-size-16), 2.25cqw, var(--font-size-20))/1.45 var(--font-serif);
	}
	.jump {
		display: inline-flex;
		align-items: center;
		gap: var(--space-8);
		padding-block: var(--space-8);
		color: var(--color-accent);
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
	}
	@container (max-width:540px) {
		h1 {
			font-size: min(var(--landing-title-size), var(--font-size-48));
		}
		.scene {
			margin-top: var(--space-24);
		}
		img {
			top: -5.5cqw;
			right: 3%;
			width: 46%;
		}
		.postmark {
			transform: translate(9%, 0);
			stroke-width: 2.5;
		}
		.filters {
			column-gap: var(--space-8);
			justify-content: space-between;
		}
		.secondary {
			column-gap: var(--space-16);
			justify-content: flex-start;
		}
		.entry {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.update {
			grid-template-columns: 1fr;
		}
		.meta {
			display: flex;
			column-gap: var(--space-12);
			grid-column: 1/-1;
			flex-wrap: wrap;
			align-items: baseline;
		}
		span {
			margin: 0;
			font-size: inherit;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		img {
			animation: deliver 1.8s var(--spring);
		}
		.postmark {
			animation: stamp var(--duration-slower) var(--ease-standard);
		}
	}
	@keyframes deliver {
		from {
			transform: translate(5%, -4%) rotate(6deg) scale(0.92);
			opacity: 0;
		}
	}
	@keyframes stamp {
		from {
			clip-path: inset(0 0 0 100%);
		}
		to {
			clip-path: inset(0);
		}
	}
</style>
