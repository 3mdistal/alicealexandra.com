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
			const start = delay + index * 100;
			if (band === returning) {
				const compressed = 'translateY(0px) scaleY(0.62)';
				band.animate(
					[
						{ transform: fullScreen(returning), easing: 'cubic-bezier(0.52, 0, 0.45, 1)' },
						{ transform: compressed, offset: start / (start + 2000), easing: spring },
						{ transform: 'translateY(0px) scaleY(1)' }
					],
					start + 2000
				);
				band.querySelector('a')?.animate([{ opacity: 0 }, { opacity: 1 }], {
					delay: start,
					duration: 250,
					fill: 'backwards'
				});
			} else {
				band.animate(
					[
						{ transform: 'scaleY(0.3)', opacity: 0 },
						{ transform: 'scaleY(1)', opacity: 1 }
					],
					{ duration: 2000, delay: start, easing: spring, fill: 'backwards' }
				);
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

			// The hover springs back independently while the stack sinks, as on
			// the original homepage. Keep the pause, then accelerate into the page.
			band.animate([{ translate }, { translate: 'none' }], { duration: 2000, easing: spring });
			const end = i === index ? cover : i > index ? 'translateY(100vh)' : 'translateY(10vh)';
			return band.animate(
				[
					{ transform, opacity, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
					{
						transform: 'translateY(10vh)',
						opacity: 1,
						offset: 0.54,
						easing: 'cubic-bezier(0.68, 0, 0.66, 0.95)'
					},
					{ transform: end, opacity: 1 }
				],
				{ duration: 940, fill: 'forwards' }
			);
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
		if (returning) springIn(320, returning);
		else springIn(Math.max(100, introStart + BANDS_START_MS - performance.now()));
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
