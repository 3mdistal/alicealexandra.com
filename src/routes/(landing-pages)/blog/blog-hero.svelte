<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { spring } from '#lib/styles/spring.ts';
	import KingfisherWash from './kingfisher-wash.svelte';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';

	let painting: HTMLPictureElement;
	let accent = $state<string>();

	onMount(() => {
		accent = page.url.searchParams.get('accent') ?? undefined;
		if ($prefersReducedMotion) return;
		const entrance = painting.animate(
			[
				{ transform: 'translate(-4%, 4%) rotate(-5deg) scale(.92)', opacity: 0 },
				{ transform: 'none', opacity: 1 }
			],
			{ duration: 1800, easing: spring }
		);
		return () => entrance.cancel();
	});
</script>

<!-- Keep the tail and the final dash in the same coordinate system. The wave
     continues past the column on wide screens without stretching the bird. -->
{#snippet landscape(id: string, height: number, crest: string, paper: string, trail: string)}
	<svg class={id} viewBox="0 0 1000 {height}" aria-hidden="true">
		<defs>
			<clipPath {id}><path d={crest} /></clipPath>
		</defs>
		<path d={crest} fill="var(--color-reading-wave)" />
		<path d={paper} fill="var(--color-reading-bg)" />
		<g class="trail">
			<path d={trail} stroke="var(--color-text-muted)" />
			<path d={trail} stroke="var(--color-reading-muted)" clip-path="url(#{id})" />
		</g>
	</svg>
{/snippet}

<header>
	<div class="column">
		<a href="/">tempo immaterial</a>
		<div class="scene">
			<h1 style:color={accent}>blog.</h1>
			<KingfisherWash />
			{@render landscape(
				'wide-wave',
				300,
				'M-5000 95 H-260 Q-130 95 0 144 C313 270 621 1 1000 84 Q1130 113 1300 113 H6000 V310 H-5000 Z',
				'M-5000 95 H-260 Q-130 95 0 144 C300 301 638 16 1000 126 Q1130 165 1300 165 H6000 V310 H-5000 Z',
				'M214 65 C295 96 370 72 345 41 C317 11 271 80 356 119 S435 255 530 182'
			)}
			{@render landscape(
				'small-wave',
				420,
				'M0 233 C313 387 621 57 1000 160 V430 H0 Z',
				'M0 233 C300 426 638 76 1000 211 V430 H0 Z',
				'M318 92 C380 110 417 94 399 72 C376 43 347 108 407 153 S430 353 548 273'
			)}
			<picture bind:this={painting}>
				<source media="(prefers-color-scheme: dark)" srcset="/images/blog/kingfisher-dark.webp" />
				<img
					src="/images/blog/kingfisher-light.webp"
					alt="A watercolor kingfisher in flight."
					width="660"
					height="660"
					fetchpriority="high"
				/>
			</picture>
		</div>
	</div>
</header>

<style>
	header {
		background: var(--color-bg);
		overflow: clip;
	}
	.column {
		container-type: inline-size;
		margin: auto;
		/* The wordmark and title share the list’s 7% inset. */
		max-width: calc(var(--content-column) / 0.86);
	}
	a {
		display: inline-block;
		margin: var(--space-24) 7%;
		font: var(--font-weight-light) clamp(var(--font-size-14), 2cqw, var(--font-size-20))
			var(--font-serif);
		letter-spacing: 0.23em;
	}
	.scene {
		position: relative;
		margin-top: max(0px, 10cqw - var(--space-64));
		isolation: isolate;
	}
	h1 {
		position: absolute;
		top: 1.2cqw;
		left: 6.6%;
		font-style: italic;
		font-size: max(var(--font-size-40), 8.6cqw);
		line-height: 1.06;
		letter-spacing: -0.042em;
	}
	svg {
		position: relative;
		z-index: -1;
		width: 100%;
		overflow: visible;
	}
	.small-wave {
		display: none;
	}
	.trail {
		fill: none;
		stroke-dasharray: 1.5 6;
		stroke-linecap: round;
		stroke-width: 1.6;
	}
	picture {
		position: absolute;
		top: -7cqw;
		right: 15%;
		transform-origin: 50% 65%;
		width: 36%;
		pointer-events: none;
	}
	@container (max-width: 510px) {
		h1 {
			top: 3.2cqw;
			font-size: clamp(var(--font-size-32), 12.2cqw, var(--font-size-72));
		}
		picture {
			top: -2cqw;
			right: 8%;
			width: 42%;
		}
		.wide-wave {
			display: none;
		}
		.small-wave {
			display: block;
		}
		.trail {
			stroke-dasharray: 2 9;
			stroke-width: 2.6;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.trail {
			animation: draw var(--duration-slower) var(--ease-standard);
		}
	}
	@keyframes draw {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0);
		}
	}
</style>
