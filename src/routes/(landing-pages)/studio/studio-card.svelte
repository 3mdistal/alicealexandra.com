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
	<div class="print">
		<OptimizedImage
			src={card.imageUrl}
			alt={card.imageAlt}
			sizes="(max-width: 619px) 86vw, (max-width: 959px) 41vw, 320px"
		/>
		<span aria-hidden="true">{card.logoText}</span>
	</div>
	<div class="caption">
		<p class="medium">{card.subtitle}</p>
		<h2 id={'title-' + card.id}>{card.title}</h2>
		<p id={'description-' + card.id}>{card.description}</p>
		<div class="invitation">
			{card.buttonText}&nbsp;<LinkArrow
				size="inline"
				direction={external ? 'external' : 'forward'}
			/>
		</div>
	</div>
</a>

<style>
	a {
		display: block;
		overflow-wrap: anywhere;
	}
	a:hover {
		color: inherit;
		text-decoration: none;
	}
	.print {
		position: relative;
		rotate: var(--tilt, 0deg);
		box-shadow: var(--shadow-1);
		background: var(--color-print);
		padding: var(--space-8);
	}
	.print :global(img) {
		background: var(--color-bg);
		aspect-ratio: 4/3;
		width: 100%;
		object-fit: cover;
	}
	span {
		display: grid;
		position: absolute;
		right: var(--space-20);
		bottom: var(--space-20);
		place-items: center;
		border: var(--ui-control-border-width) solid var(--color-fixed-white);
		border-radius: 50%;
		background: var(--color-monogram);
		aspect-ratio: 1;
		width: var(--space-48);
		color: var(--color-fixed-white);
		font: var(--font-size-24) var(--font-script);
	}
	.caption {
		padding: var(--space-24) var(--space-6) 0;
	}
	.medium {
		font-size: var(--font-size-14);
		letter-spacing: 0.04em;
	}
	h2 {
		margin-block: var(--space-4) var(--space-8);
		font-weight: var(--font-weight-regular);
		font-size: clamp(var(--font-size-30), 2.7vw, var(--font-size-36));
		line-height: 1.1;
		letter-spacing: -0.035em;
	}
	p {
		color: var(--color-text-muted);
		font-weight: var(--font-weight-regular);
		font-size: var(--font-size-16);
		line-height: 1.5;
	}
	.invitation {
		margin-top: var(--space-12);
		color: var(--color-accent);
		font: italic var(--font-weight-regular) var(--font-size-20)/1.25 var(--font-serif);
		text-wrap: pretty;
	}
	@media (prefers-reduced-motion: no-preference) {
		.print {
			transition:
				translate var(--duration-slower) var(--spring, var(--ease-standard)),
				rotate var(--duration-slower) var(--spring, var(--ease-standard));
		}
		a:is(:hover, :focus-visible) .print {
			translate: 0 calc(-1 * var(--space-6));
			rotate: 0deg;
		}
	}
</style>
