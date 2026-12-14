<script lang="ts">
	import OptimizedImage from '#lib/components/ui/optimized-image.svelte';
	import AboutSection1 from '#lib/content-components/about/section-1.svelte';
	import AboutSection2 from '#lib/content-components/about/section-2.svelte';
	import AboutSection3 from '#lib/content-components/about/section-3.svelte';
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

<main>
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
					sizes="(min-width: 1760px) 880px, (min-width: 620px) 50vw, 82vw"
					width="1200"
					height="1200"
				/>
			</div>
			<div class="tide" aria-hidden="true">
				<svg viewBox="0 0 400 65" preserveAspectRatio="none"
					><path d="M0 5C130 106 241 -22 400 24V65H0Z" /></svg
				>
			</div>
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
		--edge: max(7vw, (100% - 1420px)/2);
		--gutter: clamp(var(--space-24), 8vw, var(--space-48));
		--half-gutter: calc(var(--gutter) / 2);
		--intro-width: min(39vw, 580px);
		margin: auto;
		background: var(--color-reading-bg);
		max-width: 1920px;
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
		margin: var(--space-24) var(--edge);
		color: var(--color-accent);
		font: 300 clamp(var(--font-size-14), 3.5vw, var(--font-size-18)) var(--font-serif);
		letter-spacing: 0.25em;
	}
	section {
		position: relative;
		isolation: isolate;
	}
	h1,
	h2 {
		color: var(--color-accent);
		font-weight: var(--font-weight-light);
		line-height: 1.04;
		letter-spacing: -0.035em;
	}
	h1 {
		margin: var(--landing-hero-gap) var(--edge) 0;
		font-size: var(--landing-title-size);
	}
	.hand {
		position: relative;
		z-index: 2;
		margin: calc(-1 * var(--half-gutter)) 0 0 auto;
		width: 82%;
	}
	.tide {
		position: relative;
		z-index: -1;
		margin-top: calc(-1 * var(--gutter));
		background: var(--color-reading-bg);
		height: var(--gutter);
	}
	.tide svg {
		position: absolute;
		bottom: calc(100% - var(--landing-wave-overlap));
		fill: var(--color-reading-bg);
		width: 100%;
		height: var(--landing-wave-height);
	}
	section p {
		background: var(--color-reading-bg);
		padding: var(--half-gutter) var(--gutter) var(--gutter);
		font-size: clamp(var(--font-size-18), 4.9vw, var(--font-size-24));
		line-height: 1.55;
	}
	article {
		margin: 0 var(--gutter);
		border-top: 1px solid var(--color-border);
		padding: var(--gutter) 0 calc(1.75 * var(--gutter));
	}
	h2 {
		font-size: clamp(var(--font-size-24), 7vw, var(--font-size-48));
		line-height: 1.14;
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
		padding: clamp(var(--space-48), 7vw, var(--space-96)) var(--gutter);
	}
	footer p {
		margin: 1.4em 0;
		max-width: 42ch;
	}
	@media (prefers-reduced-motion: no-preference) {
		:global(.from-home) h1 {
			animation: arrive var(--duration-slower) var(--ease-standard) var(--duration-fast) backwards;
		}
		:global(.from-home) .tide,
		:global(.from-home) section p {
			animation: reveal-paper var(--duration-slow) var(--ease-standard) var(--duration-base)
				backwards;
		}
		.hand :global(img),
		figure:global(.entered) :global(img) {
			animation: arrive var(--duration-slower) var(--ease-standard);
		}
	}
	@keyframes reveal-paper {
		from {
			opacity: 0;
		}
	}
	@keyframes arrive {
		from {
			transform: translateY(var(--space-24)) scale(0.96);
			opacity: 0;
		}
	}
	@media (min-width: 620px) {
		.wordmark {
			margin: clamp(var(--space-32), 3vw, var(--space-48)) var(--edge);
		}
		section {
			--art: min(50vw, 880px);
			display: grid;
			grid-template-rows: auto auto 1fr;
			grid-template-columns: minmax(0, 1fr);

			padding-top: calc(var(--landing-hero-gap) / 2);
			min-height: calc(var(--art) + var(--landing-hero-gap) / 2);
		}
		.hand {
			position: absolute;
			top: 0;
			right: 0;
			margin: 0;
			width: var(--art);
		}
		h1 {
			margin: 0 0 0 var(--edge);
			padding: var(--landing-hero-gap) 0;
		}
		.tide {
			margin: 0;
			height: 0;
		}
		section p {
			padding: calc(var(--landing-hero-gap) / 4) calc(100% - var(--edge) - var(--intro-width))
				var(--landing-hero-gap) var(--edge);
			font-size: clamp(var(--font-size-18), 1.65vw, var(--font-size-24));
		}
		article {
			margin: 0 var(--edge);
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
			max-height: 82svh;
		}
		.portrait figure {
			grid-row: 2;
			grid-column: 2;
		}
		footer {
			padding-inline: var(--edge);
		}
	}
	@media (min-width: 1920px) {
		main {
			--edge: 250px;
			box-shadow: 0 0 90px var(--color-border);
		}

		section {
			padding-top: var(--space-48);
		}
	}
</style>
