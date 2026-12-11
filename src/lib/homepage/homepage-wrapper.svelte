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

	import { spring } from '#lib/styles/spring.ts';

	// The bands spring in as the CSS title intro finishes, measured from when that intro began.
	const BANDS_START_MS = 1000;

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

	function springIn(introStart: number) {
		const delay = Math.max(100, introStart + BANDS_START_MS - performance.now());
		reveal();
		homepageWrapper.animate([{ pointerEvents: 'none' }, { pointerEvents: 'none' }], delay);
		Array.from(homepageWrapper.children).forEach((band, index) => {
			band.animate(
				[
					{ transform: 'scaleY(0.3)', opacity: 0 },
					{ transform: 'scaleY(1)', opacity: 1 }
				],
				{
					duration: 2000,
					delay: delay + index * 100,
					easing: spring,
					fill: 'backwards'
				}
			);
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
		const dip = Math.min(window.innerHeight * 0.1, 80);
		const index = bands.indexOf(selected);
		const animations = bands.map((band, i) => {
			// Pick up a hover or an unfinished entrance exactly where it is.
			const style = getComputedStyle(band);
			const start = {
				transform: style.transform,
				translate: style.translate,
				opacity: style.opacity
			};
			for (const animation of band.getAnimations()) animation.cancel();
			const end = i === index ? cover : i > index ? 'translateY(100vh)' : 'translateY(0px)';
			return band.animate(
				[
					{ ...start, easing: 'cubic-bezier(0.28, 0.8, 0.35, 1.5)' },
					{
						transform: `translateY(${dip}px)`,
						translate: 'none',
						opacity: 1,
						offset: 0.32,
						easing: 'cubic-bezier(0.5, 0, 0.15, 1.13)'
					},
					{ transform: end, translate: 'none', opacity: 1 }
				],
				{ duration: 820, fill: 'forwards' }
			);
		});
		await Promise.all(animations.map((animation) => animation.finished));
	});

	function returnHome(selected: HTMLElement) {
		// Land on the same beat and rebound together to keep the label gaps intact.
		const bounce = Math.min(42, window.innerHeight * 0.055);
		function land(band: Element, start: string) {
			const shift = (amount: number) => `translateY(${amount * bounce}px)`;
			return band.animate(
				[
					{ transform: start, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' },
					{ transform: shift(1), offset: 0.5, easing: 'ease-in-out' },
					{ transform: shift(-0.36), offset: 0.72, easing: 'ease-in-out' },
					{ transform: shift(0.1), offset: 0.88, easing: 'ease-in-out' },
					{ transform: 'none' }
				],
				850
			);
		}
		folding = true;
		const fold = land(selected, fullScreen(selected));
		fold.onfinish = fold.oncancel = () => {
			folding = false;
		};
		for (let band = selected.nextElementSibling; band; band = band.nextElementSibling) {
			land(band, 'translateY(100vh)');
		}
		for (let band = selected.previousElementSibling; band; band = band.previousElementSibling) {
			land(band, 'none');
		}
		for (const link of homepageWrapper.querySelectorAll('a')) {
			link.animate([{ opacity: 0 }, { opacity: 1 }], {
				delay: 390,
				duration: 300,
				fill: 'backwards'
			});
		}
		reveal();
	}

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
		if (returning) returnHome(returning);
		else springIn(introStart);
	});
</script>

<div class="waves">
	<nav
		bind:this={homepageWrapper}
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
