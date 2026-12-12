<script lang="ts">
	import { onMount } from 'svelte';
	import gsap from 'gsap';
	import Button from '#lib/components/ui/button.svelte';
	import LinkButton from '#lib/components/ui/link-button.svelte';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';
	import type { StudioCard } from '#lib/content/studio.ts';
	import OptimizedImage from '#lib/components/ui/optimized-image.svelte';

	// Card Data
	export let card: StudioCard;

	// Extract fields from local content type
	const title = card.title;
	const subtitle = card.subtitle;
	const logo = card.logoText;
	const src = card.imageUrl;
	const alt = card.imageAlt;
	const description = card.description;
	const buttonText = card.buttonText;
	const url = card.destinationUrl;

	// UI Elements
	let front: HTMLDivElement;
	let back: HTMLDivElement;
	let backText: HTMLParagraphElement;
	let spinPoles: HTMLDivElement;

	// State Variables
	let loading = false;
	let frontOrBack = 'front';

	// Animation Timelines
	function seeBackTimeline() {
		// Animation sequence for showing the back of the card
		const tl = gsap.timeline();
		tl.to(back, { scale: 1, duration: 0.01 })
			.to(front, { scale: 0.96, duration: 0.1, ease: 'power4.easeIn' }, '<')
			.to(back, { scale: 0.96, duration: 0.1, ease: 'power4.easeIn' }, '<')
			.to(front, { rotateY: '180deg', ease: 'power4.easeOut' }, '<')
			.to(front, { opacity: 0, duration: 0.2, ease: 'power4.easeIn' }, '<')
			.to(back, { rotateY: '0deg', ease: 'power4.easeIn' }, '<')
			.to(back, { opacity: 1, duration: 0.2, ease: 'power4.easeOut' }, '<')
			.to(back, { scale: 1, duration: 0.3, ease: 'power3.easeOut' }, '< .15')
			.to(front, { scale: 1, duration: 0.3, ease: 'power3.easeOut' }, '<')
			.to(backText, { opacity: 1 }, '<');

		return tl.paused(true);
	}

	function seeBackTimelineMotionReduced() {
		const tl = gsap.timeline();
		tl.to(back, { scale: 1, duration: 0 })
			.to(spinPoles, { opacity: 0, duration: 0 })
			.to(back.children, { opacity: 0, duration: 0 })
			.to(back, { rotateY: '0deg', duration: 0 })
			.to(back, { opacity: 1 }, '<')
			.to(front.children, { opacity: 0 }, '<')
			.to(back.children, { opacity: 1 });

		return tl.paused(true);
	}

	function hideBackTimeline() {
		// Animation sequence for hiding the back of the card
		const tl = gsap.timeline();
		tl.to(front, { scale: 0.9, duration: 0.2, ease: 'power4.easeOut' })
			.to(back, { scale: 0.9, duration: 0.2, ease: 'power4.easeOut' }, '<')
			.to(front, { rotateY: '0deg', duration: 0.3 }, 0.15)
			.to(front, { opacity: 1, duration: 0.2 }, '<')
			.to(back, { rotateY: '-180deg', duration: 0.2, ease: 'power4.easeOut' }, '<')
			.to(back, { opacity: 0, duration: 0.2 }, '<')
			.to(backText, { opacity: 0, duration: 0.1 }, '<')
			.to(back, { scale: 1, duration: 0.05, ease: 'power4.easeIn' }, 0.2)
			.to(front, { scale: 1, duration: 0.1, ease: 'power4.easeIn' }, '<')
			.to(back, { scale: 0.01, duration: 0.1 });

		return tl.paused(true);
	}

	function hideBackTimelineMotionReduced() {
		const tl = gsap.timeline();
		tl.to(back.children, { opacity: 0 })
			.to(front.children, { opacity: 1 })
			.to(front.querySelector('.opacity-80'), { opacity: 0.8 }, '<')
			.to(back, { opacity: 0 }, '<')
			.to(back, { scale: 0.01, duration: 0 });

		return tl.paused(true);
	}

	// Event Handlers

	function reset() {
		// Reset the card to its initial state
		const tl = gsap.timeline();
		tl.to(back, { rotateY: '-180deg' }, '<')
			.to(back, { opacity: 0, duration: 0.2 }, '<')
			.to(backText, { opacity: 0, duration: 0 }, '<');

		return tl;
	}

	function seeBack() {
		// Show the back of the card
		if (frontOrBack === 'back') return;
		frontOrBack = 'back';

		if (loading === true) return;

		if ($prefersReducedMotion) {
			seeBackTimelineMotionReduced().play();
			return;
		}

		seeBackTimeline().play();
		return;
	}

	function hideBack() {
		// Hide the back of the card
		if (frontOrBack === 'front') return;
		frontOrBack = 'front';

		if (loading === true) return;

		if ($prefersReducedMotion) {
			hideBackTimelineMotionReduced().play();
			return;
		}

		setTimeout(() => hideBackTimeline().play(), 200);
		return;
	}

	function handleClickMessage() {
		loading = true;
	}

	function handleFocusMessage(event: Event) {
		if (event.type === 'focus') {
			seeBack();
		} else if (event.type === 'blur') {
			hideBack();
		}
	}

	// Lifecycle Events
	onMount(() => {
		reset().play();
	});
</script>

<div on:mouseenter={seeBack} on:mouseleave={hideBack} role="presentation" class="studio-card">
	<!-- Front of Card -->
	<div class="card-front" bind:this={front}>
		<div class="logo-container">
			<p class="logo-text">{logo}</p>
		</div>
		<div class="title-container">
			<h2>{title}</h2>
			<p><em>{subtitle}</em></p>
		</div>
		<OptimizedImage
			{src}
			{alt}
			class="background-image"
			sizes="(min-width: 1024px) 316px, (min-width: 768px) 50vw, 100vw"
		/>
		<div class="gradient-overlay"></div>
	</div>

	<!-- Back of Card -->
	<div class="card-back" bind:this={back}>
		<p bind:this={backText} class="description">
			<em>{description}</em>
		</p>

		{#if loading}
			<Button disabled>please hold...</Button>
		{:else}
			<LinkButton
				href={url}
				on:click={handleClickMessage}
				on:focus={handleFocusMessage}
				on:blur={handleFocusMessage}
				size="lg"
			>
				{buttonText}
			</LinkButton>
		{/if}
	</div>

	<!-- Spin Poles -->
	<div bind:this={spinPoles} class="spin-poles">
		<div class="pole pole-bottom"></div>
		<div class="pole pole-top"></div>
	</div>
</div>

<style>
	.studio-card {
		--studio-card-bg: var(--color-accent);
		display: flex;
		position: relative;
		justify-content: center;
		cursor: default;
		box-shadow: 0 25px 50px -12px color-mix(in srgb, var(--color-fixed-black) 25%, transparent);
		border: 2px solid var(--color-fixed-white);
		border-radius: var(--radius-24);
		aspect-ratio: 2/3;
		width: 20rem;
		overflow: hidden;
	}

	@media (prefers-color-scheme: dark) {
		.studio-card {
			--studio-card-bg: var(--color-bg);
		}
	}

	.card-front,
	.card-back {
		display: flex;
		position: absolute;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		border-radius: var(--radius-24);
		background-color: var(--studio-card-bg);
		width: 100%;
		height: 100%;
		overflow: hidden;
		object-fit: cover;
	}

	.card-front {
		gap: var(--space-64);
	}

	.card-back {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		opacity: 0;
		box-sizing: border-box;
		padding: var(--space-96) var(--space-48);
		--_button-accent: var(--color-fixed-white);
		--_button-bg: var(--studio-card-bg);
	}

	.logo-container {
		display: flex;
		position: relative;
		justify-content: center;
		align-items: center;
		z-index: 10;
		border: 2px solid var(--color-fixed-white);
		border-radius: 50%;
		background-color: var(--studio-card-bg);
		width: 4.5rem;
		height: 4.5rem;
	}

	.logo-text {
		--logo-text-font-size: 2.75rem;
		color: var(--color-fixed-white);
		font-weight: 500;
		font-size: var(--logo-text-font-size);
		font-family: 'Euphoria Script', cursive;
	}

	.title-container {
		z-index: 10;
	}

	.title-container h2 {
		margin-bottom: var(--space-24);
		color: var(--color-fixed-white);
		font-weight: 300;
		font-size: var(--font-size-36);
		letter-spacing: 0.15em;
		text-align: center;
	}

	.title-container p {
		font-size: var(--font-size-24);
		text-align: center;
	}

	.title-container em {
		color: var(--color-fixed-white);
	}

	.card-front :global(.background-image) {
		position: absolute;
		opacity: 0.8;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.gradient-overlay {
		position: absolute;
		opacity: 0.8;
		background: linear-gradient(
			to top,
			color-mix(in srgb, var(--studio-card-bg) 92%, var(--color-fixed-black)),
			transparent
		);
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.description {
		margin-bottom: var(--space-32);
		max-width: 100%;
		font-size: var(--font-size-24);
		text-align: center;
	}

	.description em {
		color: var(--color-fixed-white);
	}

	.spin-poles {
		display: flex;
		position: relative;
		z-index: -20;
		height: 100%;
		object-fit: cover;
	}

	.pole {
		background-color: var(--studio-card-bg);
		width: 0.25rem;
		height: 5%;
	}

	.pole-bottom {
		align-self: flex-end;
	}

	.pole-top {
		align-self: flex-start;
	}

	@media (min-width: 640px) {
		.card-back {
			padding: var(--space-40) var(--space-16);
		}
	}
</style>
