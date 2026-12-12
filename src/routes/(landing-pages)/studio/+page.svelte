<script lang="ts">
	import StudioCard from './studio-card.svelte';
	import OptimizedImage from '#lib/components/ui/optimized-image.svelte';
	import { IMAGE_DOMAIN } from '#lib/utils/images.ts';
	import { spring } from '#lib/styles/spring.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Studio</title>
	<meta
		property="description"
		content="The studio works of Alice Alexandra Moore. Enjoy fiction, film, fantasy, poetry, illustrations, music, essays, websites, and more."
	/>
	<meta
		property="keywords"
		content="alice, alexandra, moore, alice alexandra moore, alice moore, alexandra moore, studio, fiction, film, fantasy, poetry, illustrations, music, essays, websites"
	/>

	<!-- Facebook Meta Tags -->
	<meta property="og:url" content="https://www.alicealexandra.com/studio" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="Studio" />
	<meta
		property="og:description"
		content="The studio works of Alice Alexandra Moore. Enjoy fiction, film, fantasy, poetry, illustrations, music, essays, websites, and more."
	/>
	<meta property="og:image" content="https://{IMAGE_DOMAIN}/studio/studioog.jpg" />

	<!-- Twitter Meta Tags -->
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:site" content="@tempoimmaterial" />
	<meta name="twitter:creator" content="@tempoimmaterial" />
	<meta name="twitter:domain" content="alicealexandra.com/studio" />
	<meta name="twitter:url" content="https://www.alicealexandra.com/studio" />
	<meta name="twitter:title" content="Studio" />
	<meta
		name="twitter:description"
		content="The studio works of Alice Alexandra Moore. Enjoy fiction, film, fantasy, poetry, illustrations, music, essays, websites, and more."
	/>
	<meta name="twitter:image" content="https://{IMAGE_DOMAIN}/studio/studioog.jpg" />
	<meta name="twitter:image:alt" content="The studio page of alicealexandra.com." />
</svelte:head>

<main style:--spring={spring}>
	<header>
		<OptimizedImage
			src="https://{IMAGE_DOMAIN}/studio/ink.png"
			alt=""
			class="handwriting"
			sizes="100vw"
		/>
		<div class="column">
			<a href="/">tempo immaterial</a>
			<div class="scene">
				<h1>studio.</h1>
				<svg viewBox="0 0 1000 264" aria-hidden="true">
					<path
						fill="var(--color-reading-wave)"
						d="M-5000 86H-280Q-130 86 0 125C432 256 634 12 1020 102Q1190 142 1320 142H6000V270H-5000Z"
					/>
					<path
						fill="var(--color-reading-bg)"
						d="M-5000 132H-280Q-130 132 0 160C396 244 660 47 1020 102Q1190 128 1320 128H6000V270H-5000Z"
					/>
				</svg>
				<img
					src="/images/studio/inkwell.webp"
					alt="A watercolor magpie quill and an inkwell spilling blue ink."
					width="960"
					height="640"
					fetchpriority="high"
				/>
			</div>
		</div>
	</header>

	<ul aria-label="Studio collections">
		{#each data.cards as card (card.id)}
			<li><StudioCard {card} /></li>
		{:else}
			<li>The studio is empty for now.</li>
		{/each}
	</ul>
</main>

<style>
	main {
		--a11y-focus-color: var(--color-text);
		background: var(--color-reading-bg);
		min-height: 100vh;
	}
	header {
		position: relative;
		margin-bottom: calc(-1 * var(--landing-wave-overlap));
		background: var(--color-bg);
		isolation: isolate;
		overflow: clip;
	}
	header :global(.handwriting) {
		position: absolute;
		opacity: 0.14;
		z-index: -1;
		mask-image: linear-gradient(105deg, transparent 12%, var(--color-fixed-black) 70%);
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		pointer-events: none;
	}
	.column,
	ul {
		margin: auto;
		width: 86%;
		max-width: calc(var(--content-column) + var(--space-160));
	}
	.column {
		container-type: inline-size;
	}
	header a {
		display: inline-block;
		margin-block: var(--space-24);
		font: var(--font-weight-light) clamp(var(--font-size-14), 2cqw, var(--font-size-20))
			var(--font-serif);
		letter-spacing: 0.23em;
	}
	.scene {
		position: relative;
		margin-top: max(var(--space-24), 9cqw - var(--space-48));
	}
	h1 {
		position: absolute;
		top: 0;
		left: -0.4cqw;
		font: italic var(--font-weight-light) var(--landing-title-size)/1.06 var(--font-serif);
		letter-spacing: -0.042em;
	}
	svg {
		width: 100%;
		overflow: visible;
	}
	img {
		position: absolute;
		top: -7cqw;
		right: 5%;
		transform-origin: 30% 80%;
		width: 47%;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space-64) clamp(var(--space-32), 5vw, var(--space-64));
		padding-block: var(--space-24) var(--space-128);
		list-style: none;
	}
	li {
		--tilt: -1.6deg;
	}
	li:nth-child(3n + 2) {
		--tilt: 1.8deg;
	}
	li:nth-child(3n) {
		--tilt: -0.75deg;
	}
	@media (min-width: 960px) {
		li:nth-child(3n + 2) {
			padding-top: var(--space-32);
		}
	}
	@media (max-width: 959px) {
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 619px) {
		ul {
			grid-template-columns: 1fr;
			row-gap: var(--space-48);
			padding-top: var(--space-32);
			max-width: 26rem;
		}
		.scene {
			margin-top: max(var(--space-40), 10cqw);
		}
		h1 {
			font-size: min(var(--landing-title-size), var(--font-size-48));
		}
		img {
			top: -10cqw;
			right: -3%;
			width: 52%;
		}
	}
	@media (prefers-color-scheme: dark) {
		header :global(.handwriting) {
			opacity: 0.19;
			mix-blend-mode: screen;
			filter: grayscale(1) invert(1);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		img {
			animation: dip 2s var(--spring);
		}
		header :global(.handwriting) {
			animation: wash var(--duration-slower) var(--ease-standard);
		}
	}
	@keyframes dip {
		from {
			transform: rotate(-7deg) translateY(-5%) scale(0.92);
			opacity: 0;
		}
	}
	@keyframes wash {
		from {
			opacity: 0;
		}
	}
</style>
