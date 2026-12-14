<script lang="ts">
	let { compact = false }: { compact?: boolean } = $props();

	// Cards and suits are centered on 0 0. A card is 60 by 84.
	const suits = {
		heart: 'M0 5.5C-10-2-5-8 0-3.2C5-8 10-2 0 5.5Z',
		diamond: 'M0-6Q2-2 4.4 0Q2 2 0 6Q-2 2-4.4 0Q-2-2 0-6Z',
		spade:
			'M0-6C2-3 6-1 5.4 2C5 4.6 1.6 4.4.6 2.4Q.8 5 2.4 6H-2.4Q-.8 5-.6 2.4C-1.6 4.4-5 4.6-5.4 2C-6-1-2-3 0-6Z',
		club: 'M-.6 2.2A2.9 2.9 0 1 1-2.2-1.4A2.9 2.9 0 1 1 2.2-1.4A2.9 2.9 0 1 1 .6 2.2Q.8 5 2.4 6H-2.4Q-.8 5-.6 2.2Z'
	};
	const ranks = {
		A: ['M0 8L3 0L6 8M1 5.4H5', [[0, 0, 3]]],
		3: [
			'M.4.8Q5-1 4.8 2Q4.6 3.8 2 3.8Q5.4 3.8 5.2 6Q4.8 8.8 0 7.4',
			[
				[0, -23, 1],
				[0, 0, 1],
				[0, 23, -1]
			]
		],
		5: [
			'M5 0H1L.6 3.6Q5.6 2.4 5.2 5.6Q4.8 8.8 0 7.4',
			[
				[-11, -21, 1],
				[11, -21, 1],
				[0, 0, 1],
				[-11, 21, -1],
				[11, 21, -1]
			]
		],
		7: [
			'M0 0H5.4L2 8',
			[
				[-11, -23, 1],
				[11, -23, 1],
				[0, -11, 1],
				[-11, 0, 1],
				[11, 0, 1],
				[-11, 23, -1],
				[11, 23, -1]
			]
		]
	} as const;
	type Face = { suit: keyof typeof suits; rank: keyof typeof ranks } | 'back' | 'rabbit';
	type Card = { x: number; y: number; size: number; turn: number; tilt: number; face: Face };

	// Each throw leaves the hat small and edge-on, then opens as it nears the reader. The first
	// card flies highest, so the shorter header on nested pages drops it to keep the links clear.
	const wide: Card[] = [
		{ x: 424, y: -2, size: 1.45, turn: -4, tilt: 0.94, face: { suit: 'club', rank: 5 } },
		{ x: 568, y: 211, size: 0.84, turn: -34, tilt: 0.7, face: { suit: 'diamond', rank: 3 } },
		{ x: 490, y: 138, size: 1.16, turn: -17, tilt: 0.88, face: { suit: 'spade', rank: 'A' } },
		{ x: 1034, y: 184, size: 1.12, turn: 16, tilt: 0.88, face: { suit: 'heart', rank: 7 } },
		{ x: 1138, y: 207, size: 1.42, turn: 30, tilt: 0.84, face: 'rabbit' },
		{ x: 1262, y: 216, size: 1.62, turn: 8, tilt: 0.94, face: { suit: 'diamond', rank: 'A' } },
		{ x: 1392, y: 178, size: 1.8, turn: 24, tilt: 0.9, face: 'back' }
	];
	const narrow: Card[] = [
		{ x: 560, y: 214, size: 0.86, turn: -40, tilt: 0.6, face: 'back' },
		{ x: 567, y: -34, size: 1.36, turn: -18, tilt: 0.84, face: { suit: 'diamond', rank: 3 } },
		{ x: 716, y: -104, size: 1.7, turn: 8, tilt: 0.92, face: { suit: 'spade', rank: 'A' } },
		{ x: 926, y: -38, size: 1.95, turn: 22, tilt: 0.86, face: 'rabbit' }
	];
</script>

<!-- The cards hang from the bottom of the scene, behind both the hat and the wave. -->
<svg class:compact viewBox="0 0 1000 400" aria-hidden="true">
	<defs>
		<pattern id="card-lattice" width="8" height="8" patternUnits="userSpaceOnUse">
			<path d="M0 4L4 0L8 4L4 8Z" />
		</pattern>
	</defs>
	{#each [{ name: 'wide', cards: compact ? wide.slice(1) : wide }, { name: 'narrow', cards: compact ? narrow.slice(1) : narrow }] as { name, cards }}
		<g class={name}>
			{#each cards as { x, y, size, turn, tilt, face }}
				<g
					transform="translate({x} {y}) rotate({turn}) skewY({(1 - tilt) * 24}) scale({size *
						tilt} {size})"
				>
					<path
						class="card"
						d="M-25-42Q0-46 25-42Q30-41 30-37V38Q30 42 25 42Q0 38-25 42Q-30 43-30 38V-37Q-30-41-25-42Z"
					/>
					{#if face === 'back'}
						<path d="M-24-36Q0-40 24-36V36Q0 32-24 36Z" fill="url(#card-lattice)" />
					{:else if face === 'rabbit'}
						<path d="M-20-34Q0-37 20-34V34Q0 31-20 34ZM-20 10L20-10" />
						{#each [0, 180] as half}
							<g transform="rotate({half})">
								<path
									d="M-7-9C-15-16-13-29-8-31S-2-20-3-14M3-14C2-20 3-29 8-31S13-16 7-9M-9 3C-13-12 13-14 9-6M-4-6v.6M4-6v.6M-1-2.4H1L0-1.2Z"
								/>
								<path d={suits.heart} transform="translate(-25 -36) scale(.5)" />
							</g>
						{/each}
					{:else}
						{@const [glyph, pips] = ranks[face.rank]}
						{#each [0, 180] as half}
							<g transform="rotate({half}) translate(-26 -37)">
								<path d={glyph} transform="scale(.8)" />
								<path class="pip" d={suits[face.suit]} transform="translate(2.6 12) scale(.5)" />
							</g>
						{/each}
						{#each pips as [px, py, flip]}
							<path
								class="pip"
								d={suits[face.suit]}
								transform="translate({px} {py}) scale({flip})"
							/>
						{/each}
					{/if}
				</g>
			{/each}
		</g>
	{/each}
</svg>

<style>
	svg {
		position: absolute;
		bottom: 0;
		left: 0;
		opacity: 0.26;
		z-index: -2;
		fill: none;
		stroke: var(--color-accent-strong);
		stroke-linejoin: round;
		stroke-width: 1.1;
		width: 100%;
		overflow: visible;
		pointer-events: none;
	}
	/* Opaque paper, so a near card hides the one behind it. */
	.card {
		fill: var(--color-bg);
	}
	.pip {
		fill: var(--color-accent-strong);
		stroke: none;
	}
	pattern path {
		stroke-width: 0.8;
	}
	.narrow {
		display: none;
	}
	.compact .wide {
		transform: translate(258px, 78px) scale(0.67);
	}
	.compact .narrow {
		/* Leave room for the section links above short headers. */
		transform: translate(258px, 128px) scale(0.67);
	}
	@container (max-width: 700px) {
		.wide {
			display: none;
		}
		.narrow {
			display: inline;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		svg {
			animation: deal calc(2 * var(--duration-slower)) var(--ease-standard);
		}
	}
	@keyframes deal {
		from {
			opacity: 0;
		}
	}
</style>
