<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import OptimizedImage from '#lib/components/ui/optimized-image.svelte';
	import type { StudioCard } from '#lib/content/studio.ts';

	let { card }: { card: StudioCard } = $props();
	const external = $derived(/^https?:\/\//.test(card.destinationUrl));
</script>

<a
	href={card.destinationUrl}
	aria-labelledby={'title-' + card.id}
	aria-describedby={'description-' + card.id}
>
	<div class="card">
		<div class="front">
			<div class="photo">
				<!-- Wider than the card, since a landscape photo is cropped to the portrait frame. -->
				<OptimizedImage src={card.imageUrl} alt={card.imageAlt} sizes="480px" />
			</div>
			<span aria-hidden="true">{card.logoText}</span>
			<div class="titles">
				<h2 id={'title-' + card.id}>{card.title}</h2>
				{#if card.subtitle}
					<p class="medium">{card.subtitle}</p>
				{/if}
			</div>
		</div>
		<div class="back">
			<p id={'description-' + card.id}>{card.description}</p>
			<div class="invitation">
				{card.buttonText}&nbsp;<LinkArrow
					size="inline"
					direction={external ? 'external' : 'forward'}
				/>
			</div>
		</div>
	</div>
</a>

<style>
	/* The card lies unfolded, its back below its front, so a touch reader sees the description and
	   opens the link in one tap. A mouse or trackpad gets the flip instead. */
	a {
		display: grid;
		container-type: inline-size;
		border-radius: var(--radius-24);
	}
	a:is(:hover, :focus-visible) {
		text-decoration: none;
	}
	.card {
		--edge: 2px solid var(--color-fixed-white);
		display: grid;
		grid-template: auto 1fr / minmax(0, 1fr);
		box-shadow: var(--shadow-3);
		border-radius: inherit;
		color: var(--color-fixed-white);
		text-align: center;
		overflow-wrap: break-word;
	}
	/* Unlike `hidden`, `clip` lets a face grow past its aspect ratio to fit its text. */
	.front,
	.back {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		border: var(--edge);
		background: var(--color-card);
		overflow: clip;
	}
	.front {
		position: relative;
		gap: min(var(--space-64), 14cqi);
		border-radius: var(--radius-24) var(--radius-24) 0 0;
		isolation: isolate;
		padding: var(--space-24) min(var(--space-16), 5cqi);
		aspect-ratio: 4/5;
	}
	.photo,
	.photo :global(img),
	.photo::after {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.photo {
		z-index: -1;
	}
	.photo :global(img) {
		object-fit: cover;
	}
	/* The scrim holds steady behind the text, then clears toward the top of the photo. */
	.photo::after {
		background: linear-gradient(
			to top,
			color-mix(in srgb, var(--color-card) 88%, transparent),
			var(--color-card-scrim) 40% 62%,
			color-mix(in srgb, var(--color-card) 15%, transparent)
		);
		content: '';
	}
	span {
		display: grid;
		flex: none;
		place-items: center;
		border: var(--edge);
		border-radius: 50%;
		background: var(--color-card);
		aspect-ratio: 1;
		width: min(4.5rem, 22cqi);
		font-size: min(var(--font-size-40), 12.5cqi);
		line-height: 1;
		font-family: var(--font-script);
	}
	.titles {
		width: 100%;
	}
	/* Sized to the card, so the longest single word, "anthropotpourri", fits on one line. The margin
	   balances the space that tracking leaves after the last letter. */
	h2 {
		margin-inline-end: -0.1em;
		font-weight: var(--font-weight-light);
		font-size: min(var(--font-size-36), 9.75cqi);
		line-height: 1.2;
		letter-spacing: 0.1em;
	}
	p {
		font-style: italic;
		font-size: var(--font-size-18);
		line-height: 1.5;
		text-wrap: pretty;
	}
	.medium {
		margin-top: var(--space-12);
		font-size: min(var(--font-size-24), 7.5cqi);
		line-height: 1.3;
		text-wrap: balance;
	}
	.back {
		gap: var(--space-20);
		border-top: 0;
		border-radius: 0 0 var(--radius-24) var(--radius-24);
		padding: var(--space-24) min(var(--space-24), 7cqi);
	}
	.invitation {
		border: var(--ui-control-border-width) solid currentColor;
		border-radius: var(--ui-control-radius);
		padding: var(--space-12) var(--space-20);
		font-weight: var(--font-weight-regular);
		font-size: var(--font-size-16);
		line-height: 1.3;
		text-wrap: balance;
	}
	@media (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) {
		a {
			perspective: 100rem;
		}
		.card {
			grid-template-rows: 1fr;
			transform-style: preserve-3d;
			rotate: y 0deg;
			aspect-ratio: 2/3;
		}
		.front,
		.back {
			grid-area: 1 / 1;
			backface-visibility: hidden;
			border: var(--edge);
			border-radius: inherit;
		}
		.front {
			aspect-ratio: auto;
		}
		.back {
			gap: var(--space-32);
			rotate: y 180deg;
			opacity: 0;
		}
		.back p {
			font-size: min(var(--font-size-24), 7.2cqi);
		}
		.invitation {
			font-size: min(var(--font-size-20), 6.5cqi);
		}
		a:is(:hover, :focus-visible) .card {
			rotate: y 180deg;
		}
		/* WebKit can paint the mirrored back through the front in software rendering.
		   Switch faces when the flip's easing curve reaches 90 degrees. */
		.front,
		.back {
			transition: opacity 0s calc(var(--duration-slower) * 0.14);
		}
		a:is(:hover, :focus-visible) .front {
			opacity: 0;
		}
		a:is(:hover, :focus-visible) .back {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.card {
			transition:
				rotate var(--duration-slower) cubic-bezier(0.35, 1.4, 0.5, 1),
				scale var(--duration-base) var(--ease-standard);
		}
		a:active .card {
			scale: 0.97;
		}
	}
</style>
