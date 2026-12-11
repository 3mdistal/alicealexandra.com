<script lang="ts" context="module">
	let hasHydrated = false;
</script>

<script lang="ts">
	import HomepageSection from '#lib/homepage/homepage-section.svelte';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { names } from '../stores';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';
	import { getTheme } from '#lib/theme/route-theme.ts';
	import { get } from 'svelte/store';

	import {
		springLift,
		waveArrival,
		waveDeparture,
		waveDip,
		waveTiming
	} from '#lib/styles/motion.ts';

	let homepageWrapper: HTMLElement;

	function introStartedAt(): number {
		const mountedAt = performance.now();
		if (hasHydrated) return mountedAt;
		hasHydrated = true;
		const firstPaint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
		return firstPaint ?? mountedAt;
	}

	function reveal() {
		homepageWrapper.style.opacity = '1';
		homepageWrapper.style.pointerEvents = 'auto';
	}

	// The same stagger and vertical stretch drive both arrivals. On the way
	// back, one band starts full-screen and compresses before joining the spring.
	function springIn(delay: number, returning?: HTMLElement) {
		reveal();
		const wait = homepageWrapper.animate(
			[{ pointerEvents: 'none' }, { pointerEvents: 'none' }],
			delay
		);
		if (returning) {
			folding = true;
			wait.onfinish = wait.oncancel = () => {
				folding = false;
			};
		}
		Array.from(homepageWrapper.children).forEach((band, index) => {
			const start = delay + index * waveTiming.stagger;
			const cover = band === returning ? fullScreen(returning) : undefined;
			band.animate(...waveArrival(start, cover));
			if (band === returning) {
				band.querySelector('a')?.animate([{ opacity: 0 }, { opacity: 1 }], {
					delay: start,
					duration: waveTiming.label,
					fill: 'backwards'
				});
			}
		});
	}

	let opening = false;
	let folding = false;

	// Both directions use the same full-screen pose, measured before any anticipation.
	function fullScreen(selected: HTMLElement) {
		const center =
			homepageWrapper.getBoundingClientRect().top + selected.offsetTop + selected.offsetHeight / 2;
		// The deepest curve occupies less than 30% of its box. Stretch the band from
		// -70vh to 130vh so even that trough clears the top edge.
		const height = window.innerHeight;
		return `translateY(${height * 0.3 - center}px) scaleY(${(2 * height) / selected.offsetHeight})`;
	}

	// Wait for route data before moving. SvelteKit swaps pages once the wave covers the screen.
	onNavigate(async ({ to, type }) => {
		if (!to || opening || get(prefersReducedMotion) || type === 'popstate') return;
		const bands = Array.from(homepageWrapper.children);
		const selected = bands.find((band) => band.querySelector('a')?.pathname === to.url.pathname);
		if (!(selected instanceof HTMLElement)) return;

		opening = true;
		reveal();
		const cover = fullScreen(selected);
		const index = bands.indexOf(selected);
		const animations = bands.map((band, i) => {
			const style = getComputedStyle(band);
			const { transform, translate, opacity } = style;
			for (const animation of band.getAnimations()) animation.cancel();

			band.animate(...springLift(translate, 'none'));
			const end = i === index ? cover : i > index ? 'translateY(100vh)' : waveDip;
			return band.animate(...waveDeparture({ transform, opacity }, end));
		});
		await Promise.all(animations.map((animation) => animation.finished));
	});

	let started = false;
	afterNavigate(({ from }) => {
		if (started) return;
		started = true;
		const introStart = introStartedAt();
		if (get(prefersReducedMotion)) {
			reveal();
			return;
		}

		const source = from && getTheme(from.url.pathname);
		const returning =
			source && homepageWrapper.querySelector<HTMLElement>('.homepage-section.' + source);
		if (returning) springIn(waveTiming.return, returning);
		else springIn(Math.max(100, introStart + waveTiming.intro - performance.now()));
	});
</script>

<div class="waves">
	<nav
		bind:this={homepageWrapper}
		class:opening
		inert={opening || folding}
		aria-label="Sections"
		data-sveltekit-preload-code="hover"
	>
		{#each $names as name}
			<HomepageSection {name} {opening} />
		{/each}
	</nav>
</div>

<style>
	/* Reserve readable space after the actual header, even when its text wraps.
	   The SVGs extend below the page. Only the first 60% of the canvas is visible. */
	.waves {
		position: relative;
		flex: 1 0 18rem;
		margin-top: min(5dvh, var(--space-64));
	}

	nav {
		position: absolute;
		inset: 0 0 auto;
		height: calc(100% / 0.6);
	}

	/* Hidden only when scripts run, so the menu still shows without JavaScript. */
	:global(html.js) nav {
		opacity: 0;
		pointer-events: none;
	}

	@media (min-width: 1024px), (orientation: landscape) and (min-width: 32rem) {
		.waves {
			flex-basis: 13rem;
			margin-top: min(2.3dvh, var(--space-48));
		}

		nav {
			container-type: size;
			height: calc(100% / 0.65);
		}
	}
</style>
