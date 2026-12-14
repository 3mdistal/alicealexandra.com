<!-- Place inside a positioned link or button. Read its accessible state directly. -->
<svg class="wavy-underline" aria-hidden="true" viewBox="0 0 48 8" preserveAspectRatio="none">
	<path d="M1 4 Q7 -1 13 4 T25 4 T37 4 Q42 0 47 4" vector-effect="non-scaling-stroke" />
</svg>

<style>
	svg {
		position: absolute;
		bottom: 0;
		left: 0;
		opacity: 0;
		transition: opacity var(--duration-fast) var(--ease-standard);
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-width: 1.5;
		width: 100%;
		height: var(--space-8);
		pointer-events: none;
	}
	:global(:where(:hover, :focus-visible)) > svg {
		opacity: 0.5;
	}
	:global(:is([aria-pressed='true'], [aria-current='page'])) > svg {
		opacity: 1;
	}
</style>
