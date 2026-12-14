<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import OptimizedImage from '#lib/components/ui/optimized-image.svelte';
	import type { StudioCard } from '#lib/content/studio.ts';
	import { tick } from 'svelte';

	let { card }: { card: StudioCard } = $props();
	const external = $derived(/^https?:\/\//.test(card.destinationUrl));

	// A fast sweep can leave the card before the browser fires transitionrun. Hold the turn
	// from entry until the outward rotation finishes, even if hover lasts less than a frame.
	let turning = $state(false);
	let panel: HTMLDivElement;
	async function turn() {
		if (turning) return;
		turning = true;
		await tick();
		const rotation = panel
			?.getAnimations()
			.find(
				(animation) =>
					animation instanceof CSSTransition && animation.transitionProperty === '--card-turn'
			);
		// Touch and reduced motion have no transition. A change in preference can cancel one.
		if (rotation) await rotation.finished.catch(() => {});
		turning = false;
	}
</script>

<a
	href={card.destinationUrl}
	aria-labelledby={'title-' + card.id}
	aria-describedby={'description-' + card.id}
	class:turning
	onpointerenter={turn}
	onfocus={(event) => event.currentTarget.matches(':focus-visible') && turn()}
>
	<div class="card" bind:this={panel}>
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
	@property --card-turn {
		syntax: '<angle>';
		inherits: true;
		initial-value: 0deg;
	}
	/* Runs from 0 to 1 on the way over and back to 0 on the way home. */
	@property --card-travel {
		syntax: '<number>';
		inherits: false;
		initial-value: 0;
	}
	/* The card lies unfolded, its back below its front, so a touch reader sees the description and
	   opens the link in one tap. A mouse or trackpad gets the flip instead. */
	a {
		--edge-width: 2px;
		--edge: var(--edge-width) solid var(--color-fixed-white);
		display: grid;
		container-type: inline-size;
		border-radius: var(--radius-24);
	}
	a:is(:hover, :focus-visible) {
		text-decoration: none;
	}
	.card {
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
			position: relative;
			perspective: 100rem;
			aspect-ratio: 2/3;
		}
		/* The frame holds still. The card shrinks inside it and turns on two short spindles, each as
		   long as the gap it opens. */
		a::before {
			position: absolute;
			z-index: -1;
			inset: 0;
			box-shadow: var(--shadow-3);
			border: var(--edge);
			border-radius: inherit;
			background: linear-gradient(
					var(--color-accent) 5%,
					transparent 5% 95%,
					var(--color-accent) 95%
				)
				center / var(--space-4) no-repeat;
			content: '';
		}
		.card {
			grid-template-rows: 1fr;
			transform-style: preserve-3d;
			rotate: y var(--card-turn);
			scale: calc(1 - 0.1 * sin(180deg * var(--card-travel)));
			margin: var(--edge-width);
			box-shadow: none;
			border-radius: calc(var(--radius-24) - var(--edge-width));
		}
		a:is(:hover, :focus-visible, .turning) .card {
			--card-turn: 180deg;
			--card-travel: 1;
		}
		.front,
		.back {
			grid-area: 1 / 1;
			backface-visibility: hidden;
			border: 0;
			border-radius: inherit;
		}
		/* WebKit can paint the mirrored back through the front in software rendering, so each face
		   also hides itself as the card passes edge-on. */
		.front {
			opacity: clamp(0, 999 * cos(var(--card-turn)), 1);
			aspect-ratio: auto;
		}
		.back {
			gap: var(--space-32);
			rotate: y 180deg;
			opacity: clamp(0, -999 * cos(var(--card-turn)), 1);
		}
		.back p {
			font-size: min(var(--font-size-24), 7.2cqi);
		}
		.invitation {
			font-size: min(var(--font-size-20), 6.5cqi);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		/* Coming home, the card waits, draws in to bare its spindles, then snaps round and seats. */
		.card {
			transition:
				--card-travel var(--duration-slow) linear 200ms,
				--card-turn var(--duration-base) cubic-bezier(0.45, 0, 0.25, 1) 320ms,
				transform var(--duration-base) var(--ease-standard);
		}
		/* Going over, it starts at once, swings past the back and springs into place. It seats last,
		   so the swing clears the frame. */
		a:is(:hover, :focus-visible, .turning) .card {
			transition:
				--card-travel var(--duration-slower) cubic-bezier(0.2, 0.6, 0.5, 1),
				--card-turn 520ms cubic-bezier(0.5, 0, 0.3, 1.4),
				transform var(--duration-base) var(--ease-standard);
		}
		a:active .card {
			transform: scale(0.97);
		}
	}
</style>
