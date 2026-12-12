<script lang="ts">
	import { onMount } from 'svelte';
	import { marked } from 'marked';
	import Card from '#lib/components/ui/card.svelte';
	import Pill from '#lib/components/ui/pill.svelte';
	import {
		STUDIO_NEWS,
		type NewsMainTab,
		type StudioNewsAction,
		type StudioNewsCategory
	} from '#lib/news/updates.ts';
	import { parseChangelogSummaries } from '#lib/news/site-changelog.ts';

	export let data: { blogEntries?: any[]; careerEntries?: any[] };

	// Read the CHANGELOG.md content
	import changelog from '../../../../CHANGELOG.md?raw';

	const GITHUB_REPO = '3mdistal/alicealexandra.com';

	const MAIN_TABS: Array<{ id: NewsMainTab; label: string }> = [
		{ id: 'about', label: 'About' },
		{ id: 'studio', label: 'Studio' },
		{ id: 'career', label: 'Career' },
		{ id: 'blog', label: 'Blog' },
		{ id: 'site', label: 'Site' }
	];

	const STUDIO_TABS: Array<{ id: 'all' | StudioNewsCategory; label: string }> = [
		{ id: 'all', label: 'All' },
		{ id: 'hfc', label: 'Hymns for Calliope' },
		{ id: 'postcards', label: 'Postcards' },
		{ id: 'tall-tales', label: 'Tall Tales' }
	];

	const STUDIO_CATEGORY_LABEL: Record<StudioNewsCategory, string> = {
		hfc: 'Hymns for Calliope',
		postcards: 'Postcards',
		'tall-tales': 'Tall Tales'
	};

	let activeTab: NewsMainTab = 'studio';
	let activeStudioFilter: 'all' | StudioNewsCategory = 'all';
	let showFullChangelog = false;

	function getStudioHref(entry: (typeof STUDIO_NEWS)[number]): string | null {
		return entry.href || null;
	}

	function getStudioTitle(entry: (typeof STUDIO_NEWS)[number]): string {
		return entry.title;
	}

	function studioActionLabel(action: StudioNewsAction): string {
		if (action === 'added') return 'Added';
		if (action === 'edited') return 'Edited';
		return 'Removed';
	}

	function linkifyGithubPrRefs(markdown: string): string {
		// Convert "(#123)" → "([#123](https://github.com/<repo>/pull/123))"
		// Keeps the changelog readable in raw markdown while rendering clickable links on /news.
		return markdown.replace(/\(#(\d+)\)/g, (_match, prNumber: string) => {
			return `([#${prNumber}](https://github.com/${GITHUB_REPO}/pull/${prNumber}))`;
		});
	}

	// Parse markdown to HTML
	const changelogHtml = marked.parse(linkifyGithubPrRefs(changelog));

	// Summaries should be plain text (no linkified markdown artifacts).
	// Full changelog rendering below keeps linkification.
	const siteSummaries = parseChangelogSummaries(changelog);

	function isMainTab(value: string | null): value is NewsMainTab {
		return (
			value === 'about' ||
			value === 'studio' ||
			value === 'career' ||
			value === 'blog' ||
			value === 'site'
		);
	}

	function isStudioFilter(value: string | null): value is 'all' | StudioNewsCategory {
		return value === 'all' || value === 'hfc' || value === 'postcards' || value === 'tall-tales';
	}

	function syncUrlParams() {
		if (typeof window === 'undefined') return;
		const url = new URL(window.location.href);
		url.searchParams.set('tab', activeTab);
		if (activeTab === 'studio') url.searchParams.set('studio', activeStudioFilter);
		else url.searchParams.delete('studio');

		if (activeTab === 'site' && showFullChangelog) url.searchParams.set('site', 'full');
		else url.searchParams.delete('site');
		window.history.replaceState({}, '', url.toString());
	}

	function setActiveTab(tab: NewsMainTab) {
		activeTab = tab;
		if (tab !== 'site') showFullChangelog = false;
		syncUrlParams();
	}

	function setStudioFilter(filter: 'all' | StudioNewsCategory) {
		activeStudioFilter = filter;
		syncUrlParams();
	}

	function formatDate(isoDate: string): string {
		const d = new Date(`${isoDate}T00:00:00`);
		return new Intl.DateTimeFormat('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		}).format(d);
	}

	$: studioEntries =
		activeStudioFilter === 'all'
			? STUDIO_NEWS
			: STUDIO_NEWS.filter((e) => e.category === activeStudioFilter);

	onMount(() => {
		const params = new URLSearchParams(window.location.search);
		const tab = params.get('tab');
		const studio = params.get('studio');
		const site = params.get('site');

		if (isMainTab(tab)) activeTab = tab;
		if (isStudioFilter(studio)) activeStudioFilter = studio;
		if (activeTab === 'site') showFullChangelog = site === 'full';

		// Normalize (removes invalid params / ensures defaults are reflected)
		syncUrlParams();
	});
</script>

<svelte:head>
	<title>News</title>
	<meta name="description" content="Recent changes and updates to Tempo Immaterial." />
</svelte:head>

<div class="container">
	<h1>News</h1>
	<div class="tabs" role="tablist" aria-label="News sections">
		{#each MAIN_TABS as tab (tab.id)}
			<button
				type="button"
				class="tab-button"
				class:active={activeTab === tab.id}
				role="tab"
				aria-selected={activeTab === tab.id}
				tabindex={activeTab === tab.id ? 0 : -1}
				on:click={() => setActiveTab(tab.id)}
			>
				{tab.label}
			</button>
		{/each}
	</div>

	<div class="panel">
		{#if activeTab === 'studio'}
			<div class="subtabs" role="tablist" aria-label="Studio filters">
				{#each STUDIO_TABS as tab (tab.id)}
					<button
						type="button"
						class="subtab-button"
						class:active={activeStudioFilter === tab.id}
						role="tab"
						aria-selected={activeStudioFilter === tab.id}
						tabindex={activeStudioFilter === tab.id ? 0 : -1}
						on:click={() => setStudioFilter(tab.id)}
					>
						{tab.label}
					</button>
				{/each}
			</div>

			<section class="entries" aria-label="Studio updates">
				{#if studioEntries.length === 0}
					<p class="coming-soon">No Studio updates yet.</p>
				{:else}
					{#each studioEntries as entry (entry.id)}
						{@const href = getStudioHref(entry)}
						{@const title = getStudioTitle(entry)}
						{@const action = entry.action}
						{@const categoryLabel = STUDIO_CATEGORY_LABEL[entry.category]}

						{#if href}
							<Card
								as="a"
								className="entry entry--link entry--studio"
								interactive
								{href}
								aria-label={`${studioActionLabel(action)} • ${categoryLabel}: ${title}`}
							>
								<div class="entry-left">
									<time class="entry-date" datetime={entry.date}>{formatDate(entry.date)}</time>
									<div class="entry-meta" aria-hidden="true">
										<span class="entry-category">{categoryLabel}</span>
										<Pill tone={action} strong>{studioActionLabel(action)}</Pill>
									</div>
								</div>
								<div class="entry-body">
									<p class="entry-heading">{title}</p>
								</div>
							</Card>
						{:else}
							<Card as="article" className="entry entry--studio">
								<div class="entry-left">
									<time class="entry-date" datetime={entry.date}>{formatDate(entry.date)}</time>
									<div class="entry-meta" aria-hidden="true">
										<span class="entry-category">{categoryLabel}</span>
										<Pill tone={action} strong>{studioActionLabel(action)}</Pill>
									</div>
								</div>
								<div class="entry-body">
									<p class="entry-heading">{title}</p>
								</div>
							</Card>
						{/if}
					{/each}
				{/if}
			</section>
		{:else if activeTab === 'about'}
			<p class="coming-soon">
				Coming soon. (Life events, books, movies, and other personal notes.)
			</p>
		{:else if activeTab === 'career'}
			<section class="entries" aria-label="Career articles">
				{#if !data.careerEntries || data.careerEntries.length === 0}
					<p class="coming-soon">No career articles yet.</p>
				{:else}
					{#each data.careerEntries as entry (entry.id)}
						<Card
							as="a"
							href={entry.href}
							className="entry entry--link entry--studio"
							aria-label={`Added • ${entry.category}: ${entry.title}`}
							target={entry.external ? '_blank' : undefined}
							rel={entry.external ? 'noopener noreferrer' : undefined}
						>
							<div class="entry-left">
								<time class="entry-date" datetime={entry.date}>{formatDate(entry.date)}</time>
								<div class="entry-meta" aria-hidden="true">
									<span class="entry-category">{entry.category}</span>
									<Pill tone="added" strong>Added</Pill>
								</div>
							</div>
							<div class="entry-body">
								<p class="entry-heading">{entry.title}</p>
							</div>
						</Card>
					{/each}
				{/if}
			</section>
		{:else if activeTab === 'blog'}
			<section class="entries" aria-label="Blog posts">
				{#if !data.blogEntries || data.blogEntries.length === 0}
					<p class="coming-soon">No blog posts yet.</p>
				{:else}
					{#each data.blogEntries as entry (entry.id)}
						<Card
							as="a"
							href={entry.href}
							className="entry entry--link entry--studio"
							aria-label={`Added • Blog: ${entry.title}`}
						>
							<div class="entry-left">
								<time class="entry-date" datetime={entry.date}>{formatDate(entry.date)}</time>
								<div class="entry-meta" aria-hidden="true">
									<span class="entry-category">Blog Post</span>
									<Pill tone="added" strong>Added</Pill>
								</div>
							</div>
							<div class="entry-body">
								<p class="entry-heading">{entry.title}</p>
							</div>
						</Card>
					{/each}
				{/if}
			</section>
		{:else if activeTab === 'site'}
			<section class="entries" aria-label="Site updates">
				{#if siteSummaries.length === 0}
					<p class="coming-soon">No site updates yet.</p>
				{:else}
					{#each siteSummaries as item (item.id)}
						<Card as="article" className="entry">
							<time class="entry-date" datetime={item.dateIso}>{formatDate(item.dateIso)}</time>
							<div class="entry-text">
								{#if item.summary}
									<p class="entry-text-line">{item.summary}</p>
								{/if}
								{#if item.items.length > 0}
									<ul class="entry-bullets">
										{#each item.items as bullet (bullet)}
											<li>{@html bullet}</li>
										{/each}
									</ul>
								{/if}
							</div>
						</Card>
					{/each}
				{/if}
			</section>

			<div class="site-actions">
				<button
					type="button"
					class="toggle-full"
					aria-expanded={showFullChangelog}
					on:click={() => {
						showFullChangelog = !showFullChangelog;
						syncUrlParams();
					}}
				>
					{showFullChangelog ? 'Hide full changelog' : 'View full changelog'}
				</button>
			</div>

			{#if showFullChangelog}
				<div class="changelog-content">
					{@html changelogHtml}
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.container {
		display: flex;
		flex-direction: column;
		align-items: center;
		background: radial-gradient(
			1200px 800px at 50% 0%,
			color-mix(in srgb, var(--color-accent) 10%, var(--color-bg)),
			var(--color-bg)
		);
		padding: var(--space-96) var(--space-20) var(--space-128);
		min-height: 100lvh;
	}

	h1 {
		margin-bottom: var(--space-40);
		color: var(--color-accent);
		font-weight: 500;
		font-size: clamp(3rem, 4.4vw, 4.25rem);
		letter-spacing: -0.02em;
		text-align: center;
	}

	.tabs {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-8);
		margin: 0 auto var(--space-32);
		width: 100%;
		max-width: 980px;
	}

	.tab-button {
		backdrop-filter: blur(8px);
		transition: all var(--duration-base) var(--ease-standard);
		cursor: pointer;
		border: 1px solid color-mix(in srgb, var(--color-border) 65%, transparent);
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--color-surface) 92%, var(--color-fixed-white));
		padding: var(--space-12) var(--space-20);
		color: var(--color-text-muted);
		font-weight: 500;
		font-size: var(--font-size-16);
		letter-spacing: 0.01em;

		&:hover {
			transform: translateY(-1px);
			filter: none;
			box-shadow: var(--shadow-1);
		}
	}

	.tab-button.active {
		border-color: var(--color-border);
		background: color-mix(in srgb, var(--color-accent) 18%, var(--color-surface-muted));
		color: var(--color-text);
	}

	.tab-button:focus-visible {
		outline: var(--a11y-focus-width) solid var(--a11y-focus-color);
		outline-offset: var(--a11y-focus-offset);
	}

	.panel {
		margin: 0 auto;
		width: 100%;
		max-width: 980px;
	}

	.subtabs {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-8);
		margin: 0 0 var(--space-24);
	}

	.subtab-button {
		transition: all var(--duration-base) var(--ease-standard);
		cursor: pointer;
		border: 1px solid color-mix(in srgb, var(--color-border) 65%, transparent);
		border-radius: var(--radius-pill);
		background: var(--color-surface-muted);
		padding: var(--space-8) var(--space-16);
		color: var(--color-text-muted);
		font-weight: 450;
		font-size: var(--font-size-16);

		&:hover {
			filter: none;
			background: color-mix(in srgb, var(--color-surface) 92%, var(--color-fixed-white));
		}
	}

	.subtab-button.active {
		border-color: var(--color-border);
		background: color-mix(in srgb, var(--color-accent) 18%, var(--color-surface-muted));
	}

	.entries {
		display: flex;
		flex-direction: column;
		gap: var(--space-12);
	}

	:where(.entries) > :global(.entry) {
		display: grid;
		grid-template-columns: 190px 1fr;
		gap: var(--space-24);
		box-shadow: 0 12px 30px -22px color-mix(in srgb, var(--color-fixed-black) 35%, transparent);
		border-radius: var(--radius-16);
	}

	:where(.entries) > :global(.entry--studio) {
		grid-template-columns: 170px 1fr;
		align-items: start;
	}

	:where(.entries) > :global(.entry--link) {
		color: inherit;
	}

	/* hover affordance without “link styling” */
	:where(.entries) > :global(.entry--link.entry--studio) {
		position: relative;
		/* leave room for the hover chevron */
		padding-right: var(--space-40);
	}

	:where(.entries) > :global(.entry--link.entry--studio)::after {
		position: absolute;
		top: 50%;
		right: 0.9rem;
		transform: translateY(-50%) translateX(-4px);
		opacity: 0;
		transition:
			opacity 160ms ease,
			transform 160ms ease,
			color 160ms ease;
		pointer-events: none;
		content: '→';
		color: var(--color-text-muted);
		font-size: var(--font-size-20);
	}

	:where(.entries) > :global(.entry--link.entry--studio:hover)::after {
		transform: translateY(-50%) translateX(0);
		opacity: 1;
		color: var(--color-text);
	}

	:where(.entries) > :global(.entry--link:focus-visible) {
		outline: var(--a11y-focus-width) solid var(--a11y-focus-color);
		outline-offset: var(--a11y-focus-offset);
	}

	:where(.entries) > :global(.entry--link.entry--studio:focus-visible)::after {
		transform: translateY(-50%) translateX(0);
		opacity: 1;
		color: var(--color-text);
	}

	.entry-date {
		color: var(--color-text-muted);
		font-size: var(--font-size-16);
		font-variant-numeric: tabular-nums;
	}

	.entry-left {
		display: flex;
		flex-direction: column;
		gap: var(--space-8);
	}

	/* Used by the Site tab summary layout */
	.entry-text {
		font-size: var(--font-size-16);
		line-height: 1.65;
	}

	.entry-body {
		display: flex;
		flex-direction: column;
		gap: var(--space-6);
		min-width: 0;
	}

	/* Studio cards: center the title vertically against the left meta column */
	:global(.entry--studio) .entry-body {
		align-self: center;
	}

	.entry-meta {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-6);
	}

	.entry-category {
		color: var(--color-text-muted);
		font-weight: 600;
		font-size: var(--font-size-16);
		line-height: 1.2;
		letter-spacing: 0.01em;
	}

	.entry-heading {
		margin: 0;
		color: var(--color-text);
		font-weight: 500;
		font-size: clamp(1.45rem, 1.6vw, 1.9rem);
		line-height: 1.35;
		font-family: var(--font-serif);
		word-break: break-word;
	}

	.entry-text-line {
		margin: 0;
	}

	.entry-bullets {
		margin: var(--space-6) 0 0;
		padding-left: var(--space-20);
		list-style-type: disc;
	}

	.entry-bullets li {
		margin: var(--space-4) 0;
		font-size: var(--font-size-16);
	}

	/* Inline code in the Site tab cards (generated from `parseChangelogSummaries`) */
	.entry-text :global(code) {
		border-radius: var(--radius-4);
		background-color: var(--color-surface-muted);
		padding: var(--space-4);
		font-size: 0.95em;
		font-family: var(--font-mono);
		word-break: break-word;
	}

	.coming-soon {
		margin: var(--space-32) 0;
		border-radius: var(--radius-12);
		/* A faint card: 30% white in light mode, a slight lift off the page in dark mode */
		background: color-mix(in srgb, var(--color-surface) 40%, transparent);
		padding: var(--space-32);
		color: var(--color-text-muted);
		font-style: italic;
		font-size: var(--font-size-18);
		line-height: 1.6;
		text-align: center;
	}

	.changelog-content {
		margin: 0 auto;
		width: 100%;
		max-width: 980px;
		font-size: var(--font-size-16);
		line-height: 1.7;
	}

	.changelog-content :global(h2) {
		margin-top: var(--space-32);
		margin-bottom: var(--space-16);
		color: var(--color-accent);
	}

	.changelog-content :global(ul) {
		margin-bottom: var(--space-24);
		margin-left: var(--space-24);
		list-style-type: disc;
	}

	.changelog-content :global(li) {
		margin-bottom: var(--space-8);
	}

	.changelog-content :global(p) {
		margin-bottom: var(--space-16);
	}

	/* Markdown code styling (CHANGELOG.md renders via `marked` → <code>/<pre>) */
	.changelog-content :global(code) {
		border-radius: var(--radius-4);
		background-color: color-mix(in srgb, var(--color-text) 8%, transparent);
		padding: var(--space-4) var(--space-6);
		font-size: 0.95em;
		font-family: 'Cutive Mono', 'Courier New', Courier, monospace;
		word-break: break-word;
	}

	.changelog-content :global(pre) {
		margin: var(--space-16) 0 var(--space-24);
		border-radius: var(--radius-8);
		background-color: color-mix(in srgb, var(--color-text) 8%, transparent);
		padding: var(--space-16);
		overflow-x: auto;
	}

	.changelog-content :global(pre code) {
		border-radius: 0;
		background: none;
		padding: 0;
		font-size: 0.95em;
		white-space: pre;
		word-break: normal;
	}

	.site-actions {
		margin: var(--space-16) 0 0;
	}

	.toggle-full {
		cursor: pointer;
		border: none;
		background: transparent;
		padding: 0;
		color: var(--color-accent-strong);
		font-weight: 500;
		font-size: var(--font-size-16);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	@media (max-width: 640px) {
		:where(.entries) > :global(.entry) {
			grid-template-columns: 1fr;
			gap: var(--space-4);
		}

		:where(.entries) > :global(.entry--studio) {
			gap: var(--space-8);
		}
	}
</style>
