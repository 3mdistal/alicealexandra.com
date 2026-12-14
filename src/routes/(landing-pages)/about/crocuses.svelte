<!-- Pencil studies of the flower in the painted hand. Place inside the hand's box: the sheet is
     registered to the painting, so the stems always rise from behind the palm. The drawing is a
     mask, so its graphite takes the page's ink in either theme. -->
<div aria-hidden="true"></div>

<style>
	div {
		position: absolute;
		/* Small screens have room for one stem, between the title and the menu. */
		top: -40%;
		left: 64%;
		opacity: 0.45;
		z-index: -1;
		mask: url('/images/about/crocus-sprig.webp') center / 100% 100% no-repeat;
		background: var(--color-accent);
		width: 37%;
		height: 52%;
		pointer-events: none;
	}
	@container (min-width: 620px) and (min-width: 28rem) {
		div {
			top: -24%;
			left: -40%;
			opacity: 0.32;
			mask-image: url('/images/about/crocuses.webp');
			width: 140%;
			height: 68%;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		div {
			animation: sketch calc(2 * var(--duration-slower)) var(--ease-standard);
		}
	}
	@keyframes sketch {
		from {
			opacity: 0;
		}
	}
</style>
