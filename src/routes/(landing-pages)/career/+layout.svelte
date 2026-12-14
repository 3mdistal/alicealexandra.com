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
			<div class="top">
				<a class="wordmark" href="/">tempo immaterial</a>
				<nav aria-label="Career">
					{#each links as [title, path], i}
						<a href={path} aria-current={(home ? 0 : code ? 2 : 1) === i ? 'page' : undefined}
							>{title}<WavyUnderline /></a
						>
					{/each}
				</nav>
			</div>
			<div class="scene" class:compact={!home}>
				{#if home}
					<h1>down the<br />rabbit hole.</h1>
					<p>Things I’ve built and written about.</p>
				{:else}
					<h1>{code ? 'pull requests.' : 'writing.'}</h1>
				{/if}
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
				<svg class="wave" viewBox="0 0 1000 100" aria-hidden="true">
					<path
						d="M-5000 20 H-320 Q-130 0 0 32 C290 115 514 -52 778 34 S1100 3 1280 20 H6000 V120H-5000Z"
						fill="var(--color-reading-wave)"
					/>
					<path
						d="M-5000 46 H-320 Q-130 10 0 49 C290 137 490 -16 753 50 S1110 23 1280 46 H6000 V120H-5000Z"
						fill="var(--color-reading-bg)"
					/>
				</svg>
				<FallingCards compact={!home} />
			</div>
		</div>
	</header>
	<div class="body">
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
	h1,
	main :global(:where(h2, h3)) {
		font-weight: var(--font-weight-light);
		line-height: 1.14;
		letter-spacing: -0.035em;
		text-wrap: pretty;
	}
	:where(main) :global(h2) {
		font-style: italic;
		font-size: clamp(var(--font-size-30), 5.2cqw, var(--font-size-48));
	}
	main :global(h3) {
		font-size: clamp(var(--font-size-24), 3.6cqw, var(--font-size-36));
	}
	main :global(.meta) {
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-14), 1.85cqw, var(--font-size-18));
	}
	main :global(.jump) {
		display: inline-flex;
		align-items: center;
		gap: var(--space-8);
		color: var(--color-reading-accent);
		font-size: clamp(var(--font-size-14), 1.85cqw, var(--font-size-18));
	}
	main :global(nav a) {
		position: relative;
		padding-block: var(--space-8);
		white-space: nowrap;
	}
	main :global(nav a:is(:hover, :focus-visible, [aria-current])) {
		color: var(--color-accent);
		text-decoration: none;
	}
	main :global(:where(.row)) {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-16);
		border-top: var(--ui-surface-border);
		padding-block: var(--space-20);
		overflow-wrap: anywhere;
	}
	main :global(.row > .link-arrow) {
		color: var(--color-reading-accent);
	}

	header {
		background: var(--color-bg);
		overflow: clip;
	}
	.column {
		container-type: inline-size;
		margin: auto;
		max-width: calc(var(--content-column) / 0.86);
	}
	.top,
	nav,
	footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-24);
	}
	.top {
		margin-inline: 7%;
		padding-right: max(0px, calc(var(--space-128) - (50vw - 43cqw)));
		min-height: var(--space-80);
	}
	.wordmark {
		font: var(--font-weight-light) clamp(var(--font-size-14), 2cqw, var(--font-size-20))
			var(--font-serif);
		letter-spacing: 0.2em;
	}
	nav {
		font-size: clamp(var(--font-size-14), 1.8cqw, var(--font-size-18));
	}
	.scene {
		position: relative;
		isolation: isolate;
		padding: 4% 7% 11%;
	}
	h1 {
		font-style: italic;
		font-size: clamp(var(--font-size-30), 7.6cqw, var(--font-size-72));
		line-height: 1.04;
		letter-spacing: -0.043em;
	}
	p {
		margin-top: var(--space-16);
		max-width: 55%;
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-16), 2.15cqw, var(--font-size-24));
		text-wrap: balance;
	}
	.wave {
		position: absolute;
		bottom: calc(-1 * var(--landing-wave-overlap));
		left: 0;
		width: 100%;
		overflow: visible;
	}
	.art {
		position: absolute;
		right: 12%;
		bottom: -2cqw;
		transform: rotate(7deg);
		transform-origin: center bottom;
		z-index: -1;
		width: 25%;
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
	.compact {
		padding-block: 4% 10%;
	}
	.compact h1 {
		font-size: clamp(var(--font-size-30), 6.4cqw, var(--font-size-72));
	}
	.compact .art {
		right: 14%;
		bottom: -1cqw;
		width: 16%;
	}
	.body {
		container-type: inline-size;
		margin: auto;
		padding-block: clamp(var(--space-24), 3vw, var(--space-48)) var(--space-80);
		width: 86%;
		max-width: var(--content-column);
	}
	footer {
		flex-wrap: wrap;
		gap: var(--space-16);
		margin-top: var(--space-64);
		border-top: var(--ui-surface-border);
		padding-block: var(--space-24);
		color: var(--color-reading-accent);
	}
	@container (max-width:700px) {
		.top {
			flex-direction: column;
			align-items: flex-start;
			gap: var(--space-8);
			padding-top: var(--space-20);
			padding-right: 0;
		}
		nav {
			gap: clamp(var(--space-8), 4cqw, var(--space-20));
		}
		.scene,
		.compact {
			padding-block: 7% 13%;
		}
		h1 {
			font-size: clamp(var(--font-size-30), 9.4cqw, var(--font-size-72));
		}
		.art {
			right: 10%;
			width: 30%;
		}
		.stars {
			left: -16%;
			width: 132%;
		}
		p {
			margin-top: var(--space-8);
			max-width: 52%;
			font-size: clamp(var(--font-size-14), 3.7cqw, var(--font-size-18));
		}
		.compact h1 {
			font-size: clamp(var(--font-size-30), 9.1cqw, var(--font-size-72));
		}
		.compact .art {
			right: 10%;
			width: 20%;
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
