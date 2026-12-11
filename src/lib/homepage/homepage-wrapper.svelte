<script lang="ts" context="module">
	let hasHydrated = false;
</script>

<script lang="ts">
	import HomepageSection from '#lib/homepage/homepage-section.svelte';
	import { onNavigate } from '$app/navigation';
	import { names } from '../stores';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';

	type Gsap = typeof import('gsap').gsap;

	// The bands spring in as the CSS title intro finishes, measured from when that intro began.
	const BANDS_START_MS = 1000;

	let homepageWrapper: HTMLElement;
	let gsap: Gsap | null = null;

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
		if (!gsap) return;
		const delay = Math.max(0.1, (introStart + BANDS_START_MS - performance.now()) / 1000);
		gsap.to(homepageWrapper.children, {
			scaleY: 1,
			opacity: 1,
			ease: 'elastic',
			duration: 2,
			delay,
			stagger: 0.1,
			onStart: reveal
		});
	}

	let opening = false;

	// Wait for route data before moving. SvelteKit swaps pages once the wave covers the screen.
	onNavigate(async ({ to, type }) => {
		if (!gsap || !to || opening || get(prefersReducedMotion) || type === 'popstate') return;
		const bands = Array.from(homepageWrapper.children);
		const selected = bands.find((band) => band.querySelector('a')?.pathname === to.url.pathname);
		if (!(selected instanceof HTMLElement)) return;

		opening = true;
		reveal();
		gsap.killTweensOf(bands);
		const bounds = selected.getBoundingClientRect();
		const center = bounds.top + bounds.height / 2 - Number(gsap.getProperty(selected, 'y'));
		// The deepest curve occupies less than 30% of its box. Stretch the band from
		// -70vh to 130vh so even that trough clears the top edge.
		const height = window.innerHeight;
		const timeline = gsap.timeline({ defaults: { duration: 0.6, ease: 'power2.inOut' } });
		timeline.to(
			selected,
			{
				y: height * 0.3 - center,
				scaleY: (2 * height) / selected.offsetHeight,
				opacity: 1
			},
			0
		);
		const foreground = bands.slice(bands.indexOf(selected) + 1);
		if (foreground.length) {
			timeline.to(foreground, { y: height }, 0);
		}
		await timeline;
	});

	onMount(async () => {
		const introStart = introStartedAt();

		if (get(prefersReducedMotion)) {
			reveal();
			return;
		}

		try {
			gsap = (await import('gsap')).gsap;
		} catch {
			reveal();
			return;
		}

		// Prevent a one-frame flash of the "final" layout before GSAP applies initial values.
		gsap.set(homepageWrapper, { opacity: 1 });
		gsap.set(homepageWrapper.children, {
			scaleY: 0.3,
			opacity: 0
		});

		springIn(introStart);
	});
</script>

<div class="waves">
	<nav
		bind:this={homepageWrapper}
		inert={opening}
		aria-label="Sections"
		data-sveltekit-preload-code="hover"
	>
		{#each $names as name}
			<HomepageSection {name} {opening} {gsap} />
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
