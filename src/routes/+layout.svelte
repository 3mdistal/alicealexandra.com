<script lang="ts">
	import '#lib/styles/fonts.ts';
	import '../app.css';
	import type { Snippet } from 'svelte';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { getSurface, getTheme } from '#lib/theme/route-theme.ts';

	let { children }: { children: Snippet } = $props();

	const theme = $derived(getTheme(page.url.pathname));
	const surface = $derived(getSurface(page.url.pathname));

	$effect.pre(() => {
		document.documentElement.dataset['theme'] = theme;
		document.documentElement.dataset['surface'] = surface;
	});

	let curtain: HTMLDivElement;
	onNavigate(async ({ to }) => {
		if (to?.url.pathname !== '/' || theme === 'home' || $prefersReducedMotion) return;
		// Use the section theme even on nested pages with their own reading surface.
		const fade = curtain.animate([{ opacity: 0 }, { opacity: 1 }], {
			duration: 200,
			fill: 'forwards'
		});
		await fade.finished;
		return () => fade.cancel();
	});

	let fromHome = $state(false);
	afterNavigate(({ from, type }) => {
		fromHome = from?.url.pathname === '/' && type !== 'popstate' && theme !== 'home';
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href="/images/logo/logo.png" />
</svelte:head>

<div
	class="app"
	data-theme={theme}
	data-surface={surface}
	data-sveltekit-preload-data="hover"
	data-sveltekit-preload-code="eager"
>
	<a class="skip-link" href="#content">Skip to content</a>
	<div id="content" class:from-home={fromHome} tabindex="-1">
		{@render children()}
	</div>
	<div bind:this={curtain} class="curtain" data-theme={theme} aria-hidden="true"></div>
</div>

<style>
	.curtain {
		position: fixed;
		opacity: 0;
		z-index: 9999;
		inset: 0;
		background: var(--color-bg);
		pointer-events: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.from-home {
			animation: reveal-page var(--duration-slow) var(--ease-standard);
		}
	}
	@keyframes reveal-page {
		from {
			opacity: 0;
		}
	}
</style>
