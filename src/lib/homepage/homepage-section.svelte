<script lang="ts">
	import { pageState } from '#lib/stores.ts';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	type Gsap = typeof import('gsap').gsap;

	export let name: 'about' | 'studio' | 'career' | 'blog' | 'news';
	export let transitionOutWrapper: () => void;

	let section: HTMLElement;
	let hover = true;
	let gsap: Gsap | null = null;
	let hasActivated = false;

	onMount(async () => {
		const mod = await import('gsap');
		gsap = mod.gsap;
	});

	function ease(yPos: number) {
		if (!gsap || $prefersReducedMotion) return;
		gsap.to(section, { y: yPos, ease: 'elastic.out', duration: 2 });
	}

	function animateOut() {
		if ($prefersReducedMotion || !gsap) {
			navigate();
			return;
		}

		const tl = gsap.timeline({ onComplete: navigate });
		tl.to(section, {
			y: '-50vh',
			delay: 0.25,
			ease: 'power4.in',
			duration: 0.75
		});
	}

	function lift() {
		if (hover) ease(-30);
	}

	function settle() {
		if (hover) ease(0);
	}

	function handleFocus(event: FocusEvent) {
		if ((event.currentTarget as HTMLElement).matches(':focus-visible')) lift();
	}

	function navigate() {
		goto(name);
	}

	// Plain primary clicks animate; anything else (new tab, context menu) stays native.
	function isPlainClick(event: MouseEvent) {
		return (
			event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
		);
	}

	function handleLinkClick(event: MouseEvent) {
		if (!isPlainClick(event)) return;
		event.preventDefault();
		activate();
	}

	function handleBandClick(event: MouseEvent) {
		if (!isPlainClick(event)) return;
		activate();
	}

	function activate() {
		if (hasActivated) return;
		hasActivated = true;
		pageState.set(name);
		hover = false;
		ease(0);
		animateOut();
		transitionOutWrapper();
	}
</script>

<!-- The band is a larger pointer target for the link inside it; keyboard users use the link. -->
<!-- svelte-ignore a11y-click-events-have-key-events -->
<div
	class="homepage-section {name}"
	bind:this={section}
	on:mouseenter={lift}
	on:mouseleave={settle}
	on:click={handleBandClick}
	role="presentation"
>
	<a
		href={name}
		class="homepage-section-link {name}"
		on:click={handleLinkClick}
		on:focus={handleFocus}
		on:blur={settle}
	>
		{name}
	</a>
</div>

<style>
	.homepage-section {
		position: absolute;
		bottom: 0;
		/* Keep clip geometry in sync with the container during reduced-motion resizes. */
		transition-property: none;
		cursor: pointer;
		background: var(--home-section-bg);
		width: 100%;
		height: var(--mobile-height, 100%);
		color: var(--home-section-label);
	}

	.homepage-section:hover {
		filter: brightness(0.95) hue-rotate(5deg) saturate(1.5);
	}

	@media (prefers-reduced-motion: reduce) {
		.homepage-section:hover {
			filter: none;
		}
	}

	.homepage-section-link {
		position: absolute;
		top: var(--mobile-y);
		translate: -50% -50%;
		border-radius: var(--radius-pill);
		padding: var(--space-6) var(--space-12);
		color: inherit;
		font-weight: 300;
		font-size: var(--font-size-18);
		line-height: 1.6;
		font-family: var(--font-serif);
		text-decoration: none;
		white-space: nowrap;
	}

	/* A pill plus a ring in the page text color reads against every band in both themes. */
	.homepage-section-link:focus-visible {
		outline: var(--a11y-focus-width) solid var(--color-text);
		outline-offset: 1px;
		background: color-mix(in srgb, var(--color-surface) 88%, transparent);
		color: var(--color-text);
	}

	.homepage-section {
		&.about {
			--home-section-bg: var(--home-about-bg);
			--home-section-label: var(--home-about-label);
			clip-path: url(#about-path);
		}

		&.studio {
			--home-section-bg: var(--home-studio-bg);
			--home-section-label: var(--home-studio-label);
			clip-path: url(#studio-path-mobile);
			--mobile-height: 90%;
		}

		&.career {
			--home-section-bg: var(--home-career-bg);
			--home-section-label: var(--home-career-label);
			clip-path: url(#career-path-mobile);
			--mobile-height: 78%;
		}

		&.blog {
			--home-section-bg: var(--home-blog-bg);
			--home-section-label: var(--home-blog-label);
			clip-path: url(#blog-path-mobile);
			--mobile-height: 68%;
		}

		&.news {
			--home-section-bg: var(--home-news-bg);
			--home-section-label: var(--home-news-label);
			clip-path: url(#news-path);
			--mobile-height: 55%;
		}
	}

	/* Anchor the center of each word halfway between the curves at its x position.
	   Percentages are relative to the individual clipped section. */
	.homepage-section-link.about {
		--mobile-y: 13.5%;
		left: 36%;
	}

	.homepage-section-link.studio {
		--mobile-y: 9%;
		left: 76%;
	}

	.homepage-section-link.career {
		--mobile-y: 9.5%;
		left: 59%;
	}

	.homepage-section-link.blog {
		--mobile-y: 16%;
		left: 75%;
	}

	.homepage-section-link.news {
		--mobile-y: 14%;
		left: 30%;
	}

	@media (min-width: 768px) {
		.homepage-section-link {
			font-size: var(--font-size-24);
		}
	}

	/* Wide composition: desktops, plus landscape phones and tablets. Keep in sync with the homepage. */
	@media (min-width: 1024px), (orientation: landscape) and (min-width: 32rem) {
		/* Scale only the depth of the SVGs. Keep the original curves from 4:3
		   through 16:9, then scale to bounded portrait and ultrawide depths.
		   All lengths refer to the nav canvas, so text never scales with a path. */
		.homepage-section {
			--curve-adjustment: calc(
				clamp(-32cqh, 60cqw - 80cqh, 0px) + clamp(0px, 27cqw - 48cqh, 17cqh)
			);
			--depth: var(--curve-adjustment);
			/* Shift each path around its own centerline, keeping adjacent bands apart. */
			--band-start: 0cqh;
			--pivot: 0.1;
			--shift: calc(var(--depth) * var(--pivot));
			top: calc(var(--band-start) - var(--shift));
			bottom: auto;
			height: calc(100% - var(--band-start) + var(--depth));

			&.studio {
				clip-path: url(#studio-path);
			}

			&.career {
				--band-start: 18cqh;
				--pivot: 0.04;
				clip-path: url(#career-path);
			}

			&.blog {
				--band-start: 25cqh;
				--pivot: 0.09;
				clip-path: url(#blog-path);
			}

			&.news {
				/* The last curve is already shallow. Keep its portrait depth. */
				--depth: max(0px, var(--curve-adjustment));
				--band-start: 50cqh;
				--pivot: 0.04;
			}
		}

		.homepage-section-link {
			top: calc(var(--label-y) + var(--shift));
			font-size: clamp(var(--font-size-18), min(2.4vw, 4.2dvh), var(--font-size-30));
		}

		.homepage-section-link.about {
			--label-y: calc(17.5cqh + var(--depth) * 0.05);
		}

		.homepage-section-link.studio {
			--label-y: calc(13cqh - var(--depth) * 0.02);
			left: 79%;
		}

		.homepage-section-link.career {
			--label-y: 10.25cqh;
			left: 60%;
		}

		.homepage-section-link.blog {
			--label-y: 20.25cqh;
			left: 76%;
		}

		.homepage-section-link.news {
			--label-y: 7.5cqh;
		}
	}

	@media (min-width: 2200px) and (min-height: 1200px) {
		.homepage-section-link {
			font-size: clamp(var(--font-size-30), min(2.4vw, 4.2dvh), var(--font-size-40));
		}
	}
</style>
