<script lang="ts">
	// Direction describes the destination. Size follows the surrounding type.
	let {
		direction = 'forward',
		size = 'compact'
	}: {
		direction?: 'forward' | 'external' | 'back';
		size?: 'compact' | 'inline' | 'large';
	} = $props();
</script>

<svg class="link-arrow {direction} {size}" aria-hidden="true" viewBox="0 0 28 22">
	<path d="M1 11H25M16 2l9 9-9 9" />
</svg>

<style>
	svg {
		display: inline-block;
		flex: none;
		align-self: center;
		vertical-align: baseline;
		opacity: 0.84;
		transition:
			translate var(--duration-slower) var(--spring, var(--ease-standard)),
			opacity var(--duration-fast) var(--ease-standard);
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-width: 1.6;
		width: var(--space-20);
	}
	.inline {
		width: 0.85em;
	}
	.large {
		opacity: 0.65;
		stroke-width: 1.35;
		width: clamp(var(--space-20), 3.4cqw, var(--space-32));
	}
	.external {
		rotate: -45deg;
	}
	.back {
		rotate: 180deg;
	}
	:global(a:is(:hover, :focus-visible)) svg {
		opacity: 1;
	}
	@media (prefers-reduced-motion: no-preference) {
		:global(a:is(:hover, :focus-visible)) svg {
			translate: var(--space-4) 0;
		}
		:global(a:is(:hover, :focus-visible)) .large {
			translate: var(--space-6) 0;
		}
		:global(a:is(:hover, :focus-visible)) .external {
			translate: var(--space-4) calc(-1 * var(--space-4));
		}
		:global(a:is(:hover, :focus-visible)) .back {
			translate: calc(-1 * var(--space-4)) 0;
		}
	}
</style>
