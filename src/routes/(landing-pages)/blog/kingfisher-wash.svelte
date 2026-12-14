<!-- The wet brush behind the dotted flight path. It shares the wave's 1000-unit column, sits below
     the wave, and dissolves before it reaches the title. -->
<img src="/images/blog/wash.webp" alt="" width="1620" height="630" decoding="async" />

<style>
	img {
		position: absolute;
		top: -11.8cqw;
		left: 18%;
		opacity: 0.74;
		z-index: -1;
		width: 90%;
		max-width: none;
		pointer-events: none;
	}
	@container (max-width: 510px) {
		img {
			top: -10cqw;
			left: 21%;
			/* The wordmark reaches further across a phone, so the brush starts below it. */
			mask-image: radial-gradient(90% 42% at 0 0, transparent 72%, var(--color-fixed-black));
			width: 104%;
		}
	}
	@media (prefers-color-scheme: dark) {
		img {
			opacity: 0.4;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		img {
			animation: soak calc(2 * var(--duration-slower)) var(--ease-standard);
		}
	}
	@keyframes soak {
		from {
			opacity: 0;
		}
	}
</style>
