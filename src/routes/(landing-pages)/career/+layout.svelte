<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import WavyUnderline from '#lib/components/ui/wavy-underline.svelte';
	import { page } from '$app/state';
	import { spring } from '#lib/styles/spring.ts';
	import { IMAGE_DOMAIN } from '#lib/utils/images.ts';
	import FallingCards from './falling-cards.svelte';
	import type { Snippet } from 'svelte';
	let { children }: { children: Snippet } = $props();
	const home = $derived(page.url.pathname === '/career');
	const code = $derived(page.url.pathname === '/career/pull-requests');
	const links = [
		['Career', '/career'],
		['Writing', '/career/writing'],
		['Pull requests', '/career/pull-requests']
	] as const;
</script>

<main class="career-page" style:--spring={spring}>
	<header>
		<div class="column">
			<a href="/">tempo immaterial</a>
			<div class="scene" class:home>
				<div class="words">
					{#if home}
						<h1>down the<br />rabbit hole.</h1>
						<p>Things I’ve built and written about.</p>
					{:else}
						<h1>{code ? 'pull requests.' : 'writing.'}</h1>
					{/if}
				</div>
				<div class="art">
					<div class="rabbit">
						<img
							src="https://{IMAGE_DOMAIN}/site/images/rabbit-in-hat.webp"
							width="1200"
							height="1587"
							alt="A watercolor rabbit peeking out of a top hat."
							fetchpriority="high"
						/>
						<svg class="stars" viewBox="0 0 240 210" aria-hidden="true">
							<path
								d="M36 59 Q38 74 48 75 Q37 76 36 89 Q34 76 25 75 Q35 74 36 59Z M205 88 Q206 99 213 100 Q206 101 205 110 Q204 101 197 100 Q204 99 205 88Z M53 32v11 M48 37.5h10 M224 55v13 M218 61h12 M15 100v7m-3-3.5h6"
							/>
							<circle cx="16" cy="51" r="1" /><circle cx="206" cy="45" r="1" /><circle
								cx="55"
								cy="96"
								r="1"
							/>
						</svg>
					</div>
				</div>
				<svg class="wave" viewBox="0 0 1000 254" aria-hidden="true">
					<path
						fill="var(--color-reading-wave)"
						d="M-5000 118H-210 Q-95 118 8 146C322 240 598 20 1008 112Q1150 144 1310 144H6000V900H-5000Z"
					/>
					<path
						fill="var(--color-reading-bg)"
						d="M-5000 118H-210 Q-95 118 8 146C322 263 598 34 1008 146Q1150 186 1310 186H6000V900H-5000Z"
					/>
				</svg>
				<FallingCards compact={!home} />
			</div>
		</div>
	</header>
	<div class="body">
		<nav class="tabs" aria-label="Career">
			{#each links as [title, path], i}
				<a href={path} aria-current={(home ? 0 : code ? 2 : 1) === i ? 'page' : undefined}
					>{title}<WavyUnderline /></a
				>
			{/each}
		</nav>
		{@render children()}
		<footer>
			{#each links as [title, path]}
				{#if page.url.pathname !== path}<a class="jump" href={path}>
						{#if path === '/career'}<LinkArrow direction="back" />{title}{:else}{title}<LinkArrow
							/>{/if}
					</a>{/if}
			{/each}
		</footer>
	</div>
</main>

<style>
	main {
		--a11y-focus-color: var(--color-text);
		background: var(--color-reading-bg);
		min-height: 100vh;
		font-weight: var(--font-weight-regular);
		line-height: 1.48;
	}

	/* Shared defaults for the child routes. Each rule stays inside this layout. */
	:where(main) :global(h2) {
		font-style: italic;
		font-weight: var(--font-weight-light);
		font-size: clamp(var(--font-size-30), 5.2cqw, var(--font-size-48));
		line-height: 1.14;
		letter-spacing: -0.035em;
		text-wrap: pretty;
	}
	/* The section links and any filters below them match the rows on Blog and News. */
	main :global(.tabs) {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-4) clamp(var(--space-16), 4.65cqw, var(--space-40));
		padding-block: var(--space-12) var(--space-16);
		font-size: clamp(var(--font-size-14), 2.25cqw, var(--font-size-20));
	}
	main :global(.tabs + .tabs) {
		padding-top: 0;
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
	}
	main :global(.tabs > *) {
		display: inline-flex;
		position: relative;
		align-items: center;
		cursor: pointer;
		border: none;
		background: none;
		min-height: var(--a11y-hit-target);
		color: var(--color-text-muted);
		white-space: nowrap;
	}
	main :global(.tabs > :is(:hover, :focus-visible, [aria-current], [aria-pressed='true'])) {
		color: var(--color-text);
		text-decoration: none;
	}
	/* A section title with its link or button at the far end of the line. */
	main :global(.line) {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-4) var(--space-16);
		margin-bottom: clamp(var(--space-16), 2.6cqw, var(--space-24));
	}
	main :global(.jump) {
		display: inline-flex;
		align-items: center;
		gap: var(--space-8);
		min-height: var(--a11y-hit-target);
		color: var(--color-reading-accent);
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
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
	/* The words set the height, so the wave always passes below them. */
	.scene {
		display: grid;
		position: relative;
		margin-top: max(var(--space-12), 8cqw - var(--space-64));
		isolation: isolate;
	}
	.words,
	.wave {
		grid-area: 1 / 1;
	}
	.words {
		padding: 0 7% 11% 6.6%;
	}
	.home .words {
		padding-bottom: 13.5%;
	}
	h1 {
		font-style: italic;
		font-weight: var(--font-weight-light);
		font-size: max(var(--font-size-32), 8.6cqw);
		line-height: 1.06;
		letter-spacing: -0.042em;
	}
	p {
		margin: var(--space-16) 0 0 0.5%;
		max-width: 42%;
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-16), 2.15cqw, var(--font-size-24));
		text-wrap: balance;
	}
	.wave {
		align-self: end;
		z-index: -1;
		width: 100%;
		overflow: visible;
	}
	/* The hat sits behind the crest of the wave, measured up from the same edge. */
	.art {
		position: absolute;
		right: 18%;
		bottom: 10.4cqw;
		transform: rotate(7deg);
		transform-origin: center bottom;
		z-index: -1;
		width: 15.5%;
	}
	.home .art {
		right: 12%;
		bottom: 8.6cqw;
		width: 23%;
	}
	.stars {
		position: absolute;
		top: 0;
		left: -26%;
		fill: none;
		stroke: currentColor;
		stroke-linejoin: round;
		width: 152%;
		max-width: none;
		color: var(--color-accent-strong);
	}
	.body {
		container-type: inline-size;
		margin: auto;
		padding-bottom: var(--space-80);
		width: 86%;
		max-width: var(--content-column);
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--space-4) var(--space-24);
		margin-top: clamp(var(--space-64), 8cqw, var(--space-80));
		border-top: var(--ui-surface-border);
		padding-block: var(--space-16);
	}
	@container (max-width: 540px) {
		.scene {
			margin-top: var(--space-24);
		}
		h1 {
			font-size: min(var(--landing-title-size), var(--font-size-48));
		}
		p {
			margin-top: var(--space-8);
			max-width: 50%;
			font-size: clamp(var(--font-size-14), 3.7cqw, var(--font-size-18));
		}
		.art {
			bottom: 10cqw;
			width: 16.5%;
		}
		.home .art {
			right: 9%;
			bottom: 6.6cqw;
			width: 33%;
		}
		.stars {
			left: -16%;
			width: 132%;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.rabbit {
			transform-origin: 50% 85%;
			animation: pop 1800ms var(--spring);
		}
		.stars {
			animation: twinkle var(--duration-slower) var(--ease-standard) var(--duration-base) backwards;
		}
	}
	@keyframes pop {
		from {
			transform: translateY(12%) rotate(-5deg) scale(0.94);
			opacity: 0;
		}
	}
	@keyframes twinkle {
		from {
			transform: scale(0.75);
			opacity: 0;
		}
	}
</style>
