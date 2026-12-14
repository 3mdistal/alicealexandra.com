<svelte:options namespace="svg" />

<script lang="ts">
	const range = (n: number) => Array.from({ length: n }, (_, i) => i);
	// Each tooth of the perforation is a short edge on either side of a punched hole.
	const teeth = (n: number, x: number, y: number) =>
		`l${1.4 * x} ${1.4 * y}a2.6 2.6 0 0 0 ${5.2 * x} ${5.2 * y}l${1.4 * x} ${1.4 * y}`.repeat(n);
	const stamp = `M0 0${teeth(12, 1, 0)}${teeth(15, 0, 1)}${teeth(12, -1, 0)}${teeth(15, 0, -1)}Z`;
	// The engraved sky leaves a round gap for the moon. The sea swells toward the viewer.
	const sky = range(19)
		.map((i) => {
			const y = 14 + i * 2.7;
			const gap = Math.sqrt(Math.max(0, 15 ** 2 - (y - 38) ** 2));
			return gap ? `M11 ${y}H${60 - gap}M${60 + gap} ${y}H85` : `M11 ${y}H85`;
		})
		.join('');
	const sea = range(8)
		.map((i) => {
			const y = 67 + i * 1.5 + i * i * 0.42;
			const swell = 1.6 + i * 1.1;
			return `M11 ${y}c12 ${swell * 2} 22 ${swell} 34 ${-swell * 0.4}s26 ${-swell * 1.6} 40 ${swell * 0.5}`;
		})
		.join('');
</script>

<!-- Drawn in the header wave's units and placed before the wave, so the paper covers the ink. -->
<g class="marks">
	<g class="script" transform="translate(356 -30) rotate(-7)">
		<g transform="scale(.1)">
			<path
				d="M0 0m201 -214c-105 48-180 135-228 201c-25 29-59 18-35-4c33-30 71 22 137 15c113-15 247-208 131-235c-81-21-175 22-166 66c10 22 58-6 55-20M178 0c41-7 93-52 110-92c9-30-39-11-67 38c-30 52-1 65 53 40c76-50 124-92 142-95c-32-28-106 45-114 79c-8 39 71-24 118-83c-54 70-73 107-27 87c45-46 81-89 108-122c-7 22 12 22 20 24c-42 52-76 99-28 86M583 0c45-45 82-90 112-127c-9 26 10 26 21 24c-45 57-80 106-29 89c41-7 93-52 110-92c9-30-39-11-67 38c-30 52-1 65 52 40c79-51 129-95 150-100c-35-27-113 50-120 83c-10 43 73-23 125-87c-59 76-78 115-29 92c82-53 136-99 154-104c-37-25-116 51-123 85c-11 47 117-69 241-235c-119 155-205 266-139 240c41-7 94-52 112-94c8-29-41-10-68 39c-31 54-2 67 53 41c44-43 81-88 114-128c-11 29 9 29 21 25c-47 60-83 110-29 90"
			/>
			<path
				d="M-40 300c36-25 78-64 113-108c-31 54-30 93-71 108c-29 13-7-5 43-12c63-48 90-84 100-84c-33-9-88 71-65 84c39-4 85-84 62-82c-12 23 8 25 18 43M223 300c31-31 66-76 81-89c-21 31-42 58-61 89c57-76 104-112 89-72c-10 22-34 49-46 72c59-76 104-112 89-72c-14 31-61 76 11 61c71-46 117-85 136-91c-32-24-103 45-109 75c-10 39 66-20 113-79c-54 69-71 105-26 83c27-25 64-71 86-93c-29 41-51 69-66 93c48-62 88-93 102-89c7 15-79 102-4 78c38-29 66-65 89-92c-51 63-61 94-39 88c26-10 62-53 92-88c-51 72-129 183-173 206c-32 4 33-69 153-125M798 300c51-25 155-140 183-202c11-34-50 14-109 106c-58 91-45 106 2 85c37-12 79-48 89-74c11-30-28-15-54 31c-20 36 3 46 42 33c52-46 107-111 140-158c-64 84-123 162-67 147c54-47 110-114 143-162c-66 86-125 166-68 150c33-5 76-42 91-76c7-23-33-8-56 32c-25 44-2 54 43 33c41-43 74-82 97-110c-5 19 11 19 18 21c-37 46-67 88-25 77c41-31 83-71 115-109c-28 48-27 88-72 109c-25 6-4-12 44-12M1015 176q32-19 71-15M1084 173q32-19 72-15"
			/>
			<path
				d="M220 580c54-48 108-113 139-157c-62 81-121 159-67 146c63-44 93-83 108-90c-40-2-100 84-70 90c37 4 86-83 67-88c-18 32 4 34 19 46M299 456q31-18 70-15M472 580c37-28 76-65 107-102c-27 46-26 83-67 102c-24 7-4-9 41-11c38-10 83-49 96-80c10-29-32-13-58 33c-24 42 1 53 46 35c30-29 65-74 82-89c-24 33-44 59-63 89c50-65 88-95 97-85c10 8-72 91-4 74c69-47 113-84 124-84c-27-24-91 37-99 69c-7 33 97-60 194-190c-93 121-163 210-112 194M917 580c37-27 66-64 90-93c-53 66-63 98-39 89c25-8 62-51 94-89c-53 76-132 187-176 209c-34 7 32-68 155-127c63-45 94-84 109-91c-41-2-101 85-71 91c37 4 87-84 68-89c-18 33 4 35 19 47c36-25 68-63 93-95c-57 69-73 101-46 95c25-1 66-54 97-95c-55 69-68 103-21 83"
			/>
		</g>
	</g>
	<g class="stamp">
		<path class="paper" d={stamp} />
		<path d="M8 8H88V112H8Z" />
		<path class="fine" d={sky + sea} />
		<path d="M66 25a15 15 0 1 0 8 18a12 12 0 0 1-8-18Z" />
		<path d="M40 104c-4-6-10-6-10-1s6 5 10-1s10-6 10-1s-6 6-10 0" transform="translate(8 0)" />
	</g>
	<g class="cancel">
		<circle r="55" />
		<circle r="53" />
		<circle r="36" />
		<path
			class="type"
			d="M-47 -15.4L-45.2 -20M-46.1 -17.7L-39.2 -15.1M-41.5 -26.9L-43.6 -23.4L-37.2 -19.6L-35.1 -23.1M-40.4 -21.5L-38.8 -24.3M-33.7 -25.2L-39.1 -30.3L-33.3 -28.9L-35.5 -34.4L-29.7 -29.8M-27.9 -31.5L-32.5 -37.3Q-29 -40 -27.8 -38.3Q-26.7 -36.6 -30 -34.2M-23.3 -43.5Q-20.8 -44.9 -19 -41.6Q-17.3 -38.4 -19.8 -37Q-22.3 -35.7 -24.1 -38.9Q-25.8 -42.2 -23.3 -43.5M-11.6 -48L-9.9 -40.8M-7.5 -41.4L-7.9 -48.8L-4.7 -43.9L-2.5 -49.4L-1.4 -42.1M1.1 -42.1L2.1 -49.4L4.3 -43.9L7.5 -48.9L7.1 -41.5M9.6 -41L14.3 -47.3L14.8 -39.4M11.2 -43L14.5 -42M20.5 -45L24.8 -42.7M22.7 -43.9L19.3 -37.3M31.3 -38.3L28 -40.7L23.6 -34.8L26.8 -32.4M25.8 -37.8L28.5 -35.9M28.7 -30.7L34.1 -35.8Q37.1 -32.6 35.5 -31.3Q34.1 -30.1 31.3 -33.2M32.8 -31.6L31.9 -27.4M39.3 -29.9L33.4 -25.4M35 -23.4L42.7 -24.8L37.7 -18.7M37.6 -23.8L39.3 -20.8M45.6 -19L38.7 -16.4L40.1 -12.8"
		/>
		<path
			class="type"
			d="M-17 46.4L-14.8 39.4L-12.2 47.9L-10 40.9M-2.8 42L-6.8 41.5L-7.7 48.8L-3.6 49.3M-7.2 45.1L-4 45.5M0.5 42.1L3 49.3L4.1 43.4L6.4 49L7.5 41.5M15 40.5Q14 39.5 12.6 40.1Q10.8 40.8 11.5 42.5Q12.1 43.7 13.9 43.4Q16 43.1 16.4 44.7Q16.8 46.6 14.9 47.1Q13.3 47.6 12.4 46.5"
		/>
		<!-- A clock face with no hands, for time immaterial. -->
		{#each range(12) as hour}
			<path d="M0-30V{hour % 3 ? -27 : -23}" transform="rotate({hour * 30})" />
		{/each}
		<circle r="1.4" />
		{#each range(5) as bar}
			<path
				transform="translate(60 {bar * 13 - 26})"
				d="M0 0c16-9 30-9 46 0s30 9 46 0 30-9 46 0 30 9 46 0 30-9 46 0"
			/>
		{/each}
	</g>
</g>

<style>
	.marks {
		opacity: 0.26;
		fill: none;
		stroke: var(--color-accent-strong);
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.2;
	}
	.script {
		stroke-width: 11;
	}
	.stamp {
		transform: translate(915px, -44px) rotate(7deg);
	}
	/* The header shows through the stamp, so only its ink is added. */
	.paper {
		stroke-width: 0.9;
	}
	.fine {
		stroke-width: 0.6;
	}
	.cancel {
		transform: translate(905px, 62px) rotate(-11deg);
	}
	.type {
		stroke-width: 1.5;
	}
	@container (max-width: 540px) {
		.script {
			display: none;
		}
		.stamp {
			transform: translate(838px, -92px) rotate(8deg) scale(1.7);
		}
		.cancel {
			transform: translate(574px, -36px) rotate(-5deg) scale(1.5);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.marks {
			animation: ink calc(2 * var(--duration-slower)) var(--ease-standard);
		}
	}
	@keyframes ink {
		from {
			opacity: 0;
		}
	}
</style>
