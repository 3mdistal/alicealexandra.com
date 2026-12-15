<script lang="ts">
	import OptimizedImage from '#lib/components/ui/optimized-image.svelte';
	import AboutSection1 from '#lib/content-components/about/section-1.svelte';
	import AboutSection2 from '#lib/content-components/about/section-2.svelte';
	import AboutSection3 from '#lib/content-components/about/section-3.svelte';
	import { spring } from '#lib/styles/spring.ts';
	import { IMAGE_DOMAIN } from '#lib/utils/images.ts';
	const AuthorPhoto = `https://${IMAGE_DOMAIN}/site/images/author-photo.webp`;
	const Mirror = `https://${IMAGE_DOMAIN}/site/images/mirror.webp`;
	const Owl = `https://${IMAGE_DOMAIN}/site/images/owl.webp`;
	import Socials from '#lib/icons/socials.svelte';
	import Crocuses from './crocuses.svelte';

	const hand = `https://${IMAGE_DOMAIN}/site/images/flowers-in-hand.webp`;

	// Start each painting once it comes into view. Prose never waits for the animation.
	function reveal(node: HTMLElement) {
		if (!('IntersectionObserver' in window)) return;
		const observer = new IntersectionObserver(([entry]) => {
			if (!entry?.isIntersecting) return;
			node.classList.add('entered');
			observer.disconnect();
		});
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}
</script>

<main style:--spring={spring}>
	<div class="opening">
		<a class="wordmark" href="/">tempo immaterial</a>
		<section>
			<h1>i’m alice, a<br />digital creator.</h1>
			<div class="hand">
				<Crocuses />
				<OptimizedImage
					src={hand}
					alt="A painted hand holding out flowers."
					loading="eager"
					fetchpriority="high"
					sizes="(min-width: 1783px) 820px, (min-width: 620px) 46vw, 82vw"
					width="1200"
					height="1200"
				/>
			</div>
			<!-- The wave gathers toward the hand. Its veins echo the painted petals. Every layer
			     starts as one line at the left, and the last path runs down behind the welcome. -->
			<svg class="tide" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true">
				<linearGradient id="vein" gradientUnits="userSpaceOnUse" x1="160" x2="560">
					<stop stop-color="currentColor" stop-opacity="0" />
					<stop offset="1" stop-color="currentColor" />
				</linearGradient>
				<path
					class="crest"
					d="M-5000 -22H-290Q-130 -22 0 20C235 96 390 88 640 -28S1010 -96 1330 -40S1900 16 2100 16H6000V3000H-5000Z"
				/>
				<path
					class="paper"
					d="M-5000 -22H-290Q-130 -22 0 20C235 96 410 106 640 48S1010 -12 1330 40S1900 92 2100 92H6000V3000H-5000Z"
				/>
				<path
					class="veins"
					d="M0 20C235 96 395 92 640 -9S1010 -75 1330 -20S1900 35 2100 35M0 20C235 96 400 97 640 10S1010 -54 1330 0S1900 54 2100 54M0 20C235 96 405 102 640 29S1010 -33 1330 20S1900 73 2100 73"
				/>
			</svg>
			<p>
				Welcome to Tempo Immaterial, a place that both showcases my own work and acts as the
				starting point for yours. I’m proud to be a queer, multi-disciplinary creative who works
				from the heart to elevate new and unique projects.
			</p>
		</section>
	</div>
	<article>
		<h2>tempo immaterial, verb, <em>to dream of perpetual insufficiency.</em></h2>
		<figure use:reveal>
			<OptimizedImage
				src={Owl}
				alt="A painting of a Screech Owl staring eerily at the viewer. Painting by Alice Alexandra Moore."
				width="1200"
				height="2115"
			/>
		</figure>
		<div class="prose"><AboutSection1 /></div>
	</article>
	<article class="portrait">
		<h2>i grew up in a backwoods town, just above the Ohio River.</h2>
		<figure use:reveal>
			<OptimizedImage src={AuthorPhoto} alt="Alice Alexandra Moore" width="800" height="800" />
		</figure>
		<div class="prose"><AboutSection2 /></div>
	</article>
	<article>
		<h2>why do i limit my definition of meaningful?</h2>
		<figure use:reveal>
			<OptimizedImage
				src={Mirror}
				alt="Painting of a person sitting, holding a mirror. By Alice Alexandra Moore."
				width="1200"
				height="1823"
			/>
		</figure>
		<div class="prose"><AboutSection3 /></div>
	</article>
	<footer id="connect">
		<h2>have thoughts to share?</h2>
		<p>
			Feel free to reach out to me on any of my socials. I'd love to hear from you. I'll get back to
			you as I'm able.
		</p>
		<Socials />
	</footer>
</main>

<style>
	main {
		--a11y-focus-color: var(--color-text);
		/* The left edge of the Blog and News columns. The essay keeps its wider right edge. */
		--spine: max(7%, 50% - var(--content-column) / 2);
		--edge: max(7%, 50% - 710px);
		--gutter: clamp(var(--space-24), 8vw, var(--space-48));
		background: var(--color-reading-bg);
		font-size: clamp(var(--font-size-18), 1.45vw, var(--font-size-24));
		line-height: 1.65;
	}
	.opening {
		container-type: inline-size;
		background: var(--color-bg);
		overflow: clip;
	}
	.wordmark {
		display: inline-block;
		margin: var(--space-24) var(--spine);
		/* Leave room for the floating menu even when only the text is enlarged. */
		margin-right: max(var(--spine), var(--space-64) + var(--space-8));
		color: var(--color-accent);
		font: var(--font-weight-light) clamp(var(--font-size-14), 2cqw, var(--font-size-20))
			var(--font-serif);
		letter-spacing: 0.23em;
	}
	@container (width < 13rem) {
		.wordmark {
			letter-spacing: 0.04em;
		}
	}
	section {
		/* How far the fingers reach into the wave on a phone. */
		--dip: 15cqw;
		position: relative;
		margin-top: clamp(var(--space-24), 10cqw - var(--space-48), var(--space-48));
		isolation: isolate;
	}
	h1,
	h2 {
		color: var(--color-accent);
		font-weight: var(--font-weight-light);
	}
	h1 {
		margin-left: calc(var(--spine) - 0.045em);
		font-style: italic;
		font-size: min(var(--landing-title-size), var(--font-size-48));
		line-height: 1.06;
		letter-spacing: -0.042em;
	}
	/* Match the News column independently of when the flowers fit beside the text. */
	@container (width > 540px) {
		h1 {
			font-size: max(var(--font-size-40), min(8.6cqw, 0.1 * var(--content-column)));
		}
	}
	.hand {
		position: relative;
		margin-left: auto;
		width: 82%;
	}
	.tide {
		position: relative;
		z-index: -1;
		margin: calc(-1 * var(--dip)) auto 0;
		width: 100%;
		max-width: calc(var(--content-column) / 0.86);
		height: 26cqw;
		overflow: visible;
		color: var(--color-accent);
	}
	.crest {
		fill: color-mix(in oklch, var(--color-accent) 18%, var(--color-bg));
	}
	.paper {
		fill: var(--color-reading-bg);
	}
	.veins {
		vector-effect: non-scaling-stroke;
		opacity: 0.4;
		fill: none;
		stroke: url('#vein');
	}
	section p {
		margin-inline: var(--spine);
		padding-bottom: var(--gutter);
		font-size: clamp(var(--font-size-18), 4.9cqw, var(--font-size-24));
		line-height: 1.55;
		text-wrap: pretty;
	}
	article {
		margin: 0 var(--edge) 0 var(--spine);
		border-top: 1px solid var(--color-border);
		padding: var(--gutter) 0 calc(1.75 * var(--gutter));
	}
	/* The wave already parts the opening from the essay. */
	.opening + article {
		border-top: 0;
	}
	h2 {
		font-size: clamp(var(--font-size-24), 7vw, var(--font-size-48));
		line-height: 1.14;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	em {
		font-weight: var(--font-weight-regular);
	}
	figure {
		margin: var(--space-32) auto;
	}
	figure :global(img) {
		margin: auto;
		border-radius: var(--radius-24);
		width: auto;
		max-height: 80svh;
	}
	.prose {
		display: grid;
		gap: 1.25em;
	}
	.prose :global(strong) {
		font-weight: var(--font-weight-regular);
	}
	.prose :global(a) {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	footer {
		background: var(--color-bg);
		/* Equal sides keep the icon grid centred while the heading stays on the essay's left edge. */
		padding: clamp(var(--space-48), 7vw, var(--space-96)) var(--spine);
	}
	footer p {
		margin: 1.4em 0;
		max-width: 42ch;
	}
	@media (prefers-reduced-motion: no-preference) {
		:global(.from-home) h1 {
			animation: arrive var(--duration-slower) var(--ease-standard) var(--duration-fast) backwards;
		}
		/* The homepage wave leaves the screen purple, then the paper rises out of the essay below. */
		:global(.from-home) .tide {
			animation: rise var(--duration-slower) var(--ease-standard) var(--duration-fast) backwards;
		}
		:global(.from-home) section p {
			animation: reveal var(--duration-slow) var(--ease-standard) var(--duration-slow) backwards;
		}
		.hand {
			transform-origin: 100% 40%;
			animation: offer 1.8s var(--spring);
		}
		.veins {
			animation: gather var(--duration-slower) var(--ease-standard);
		}
		figure:global(.entered) :global(img) {
			animation: arrive var(--duration-slower) var(--ease-standard);
		}
	}
	@keyframes rise {
		from {
			transform: translateY(36cqw);
		}
	}
	@keyframes reveal {
		from {
			opacity: 0;
		}
	}
	/* Growing from the wrist keeps the arm against the edge of the page as it springs. */
	@keyframes offer {
		from {
			transform: translateY(6%) scale(0.92);
			opacity: 0;
		}
	}
	@keyframes gather {
		from {
			clip-path: inset(-100% 0 -100% 100%);
		}
		to {
			clip-path: inset(-100% 0);
		}
	}
	@keyframes arrive {
		from {
			transform: translateY(var(--space-24)) scale(0.96);
			opacity: 0;
		}
	}
	@container (min-width: 620px) and (min-width: 28rem) {
		section {
			--art: min(46cqw, 820px);
			min-height: var(--art);
		}
		.hand {
			position: absolute;
			top: 0;
			right: 0;
			margin: 0;
			width: var(--art);
		}
		.tide {
			margin-top: 0;
			/* 13% of the column. The swell deepens beside the larger hand on wide screens. */
			height: clamp(min(13cqw, 136px), 9cqw, 240px);
		}
		section p {
			margin-right: 0;
			padding-bottom: 0;
			width: 45cqw;
			max-width: calc(0.5 * var(--content-column));
			font-size: clamp(var(--font-size-18), 2.15cqw, 0.025 * var(--content-column));
		}
	}
	@media (min-width: 620px) {
		article {
			padding: clamp(var(--space-40), 5vw, var(--space-80)) 0
				clamp(var(--space-64), 8vw, var(--space-128));
		}
		.prose {
			margin: 0 auto;
			max-width: 56ch;
		}
		h2 {
			font-size: clamp(var(--font-size-32), 3.6vw, var(--font-size-60));
		}
		figure :global(img) {
			max-height: 65svh;
		}
	}
	@media (min-width: 900px) {
		article {
			display: grid;
			grid-template-columns: 42fr 50fr;
			column-gap: 8%;
			align-items: start;
		}
		article h2 {
			grid-column: 1/-1;
			margin-bottom: min(4vw, var(--space-64));
			max-width: 32ch;
		}
		figure {
			position: sticky;
			top: 8vh;
			margin: 0;
			width: 100%;
		}
		figure :global(img) {
			margin-inline: 0;
			max-height: 82svh;
		}
		.portrait figure {
			grid-row: 2;
			grid-column: 2;
		}
	}
</style>
