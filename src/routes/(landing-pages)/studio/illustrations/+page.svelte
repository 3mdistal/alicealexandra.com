<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { fade, scale } from 'svelte/transition';
	import type { Illustration } from '#lib/content/studio.ts';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';
	import { IMAGE_DOMAIN } from '#lib/utils/images.ts';

	// Props
	export let data;
	const paintings: Illustration[] = data?.illustrations ?? [];

	// Image quality parameters
	const lowQualityParams = '?tr=f-webp,w-800,q-40';
	const highQualityParams = '?tr=f-webp,w-1600,q-85';

	// State
	let selectedPainting: Illustration | null = null;
	let modalOpen = false;
	let highResImageLoaded = false;

	onMount(() => {
		const id = new URL(location.href).searchParams.get('painting');
		const painting = paintings.find((item) => item.id === id);
		if (painting) openModal(painting);
		return () => {
			if (modalOpen) document.body.style.overflow = '';
		};
	});

	function openModal(painting: Illustration) {
		selectedPainting = painting;
		modalOpen = true;
		highResImageLoaded = false;
		document.body.style.overflow = 'hidden';

		// Preload high-res image
		const highResSrc = painting.imageUrl;
		if (highResSrc) {
			const highResImage = new Image();
			highResImage.src = highResSrc + highQualityParams;
			highResImage.onload = () => {
				highResImageLoaded = true;
			};
		}
	}

	function showPainting(dialog: HTMLDialogElement) {
		const trigger = document.getElementById(`painting-${selectedPainting?.id}`);
		dialog.showModal();
		dialog.querySelector<HTMLButtonElement>('.close-button')?.focus({ preventScroll: true });
		dialog.addEventListener('outroend', () => {
			dialog.close();
			trigger?.focus();
		});
	}

	function closeModal() {
		modalOpen = false;
		selectedPainting = null;
		document.body.style.overflow = '';
		const url = new URL(location.href);
		if (url.searchParams.has('painting')) {
			url.searchParams.delete('painting');
			void goto(url, { shallow: true, replace: true });
		}
	}

	function handleImageLoad(event: Event) {
		const img = event.target as HTMLImageElement;
		img.style.opacity = '1';
	}

	function transitionDuration(duration: number): number {
		return $prefersReducedMotion ? 1 : duration;
	}
</script>

<svelte:head>
	<title>Illustrations</title>
	<meta
		name="description"
		content="Illustrations, paintings, and other visual art from Alice Alexandra Moore."
	/>
	<meta name="keywords" content="illustrations, paintings, visual art, alice alexandra moore" />

	<!-- Facebook Meta Tags -->
	<meta property="og:url" content="https://www.alicealexandra.com/studio/illustrations" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="Illustrations" />
	<meta
		property="og:description"
		content="Illustrations, paintings, and other visual art from Alice Alexandra Moore."
	/>
	<meta
		property="og:image"
		content="https://{IMAGE_DOMAIN}/studio/illustrations/still%2520across%2520the%2520waters.jpg"
	/>

	<!-- Twitter Meta Tags -->
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:site" content="@tempoimmaterial" />
	<meta name="twitter:creator" content="@tempoimmaterial" />
	<meta name="twitter:domain" content="alicealexandra.com/studio/illustrations" />
	<meta name="twitter:url" content="https://www.alicealexandra.com/studio/illustrations" />
	<meta name="twitter:title" content="Studio" />
	<meta
		name="twitter:description"
		content="Illustrations, paintings, and other visual art from Alice Alexandra Moore."
	/>
	<meta
		name="twitter:image"
		content="https://{IMAGE_DOMAIN}/studio/illustrations/still%2520across%2520the%2520waters.jpg"
	/>
	<meta name="twitter:image:alt" content="The illustrations page of alicealexandra.com." />
</svelte:head>

<div class="background">
	<div class="art-grid">
		{#each paintings as painting, i}
			{@const imageUrl = painting.imageUrl}
			{@const name = painting.name}
			{@const date = painting.date}
			<button
				id="painting-{painting.id}"
				type="button"
				class="grid-item"
				on:click={() => openModal(painting)}
				aria-label={name ? `Open ${name}` : 'Open artwork'}
				style="--delay: {i * 0.1}s"
				in:scale={{
					duration: transitionDuration(800),
					delay: i * 100,
					easing: (t) => t * (2 - t)
				}}
			>
				<div class="image-wrapper">
					<img
						src={imageUrl + lowQualityParams}
						alt={name}
						class="grid-image"
						loading="lazy"
						on:load={handleImageLoad}
					/>
					<div class="image-overlay">
						<h3>{name}</h3>
						<p class="date">{date}</p>
					</div>
				</div>
			</button>
		{/each}
	</div>

	{#if modalOpen && selectedPainting}
		{@const selectedImageUrl = selectedPainting.imageUrl}
		{@const selectedName = selectedPainting.name}
		{@const selectedDate = selectedPainting.date}
		{@const selectedDescription = selectedPainting.description}
		<dialog
			use:showPainting
			class="modal-overlay"
			aria-label={selectedName}
			on:cancel|preventDefault={closeModal}
			transition:fade={{ duration: transitionDuration(300) }}
		>
			<button
				type="button"
				class="modal-backdrop"
				tabindex="-1"
				on:click={closeModal}
				aria-label="Close modal"
			></button>
			<div class="modal-content" transition:scale={{ duration: transitionDuration(300) }}>
				<img
					src={selectedImageUrl + (highResImageLoaded ? highQualityParams : lowQualityParams)}
					alt={selectedName}
					class="modal-image"
					style="opacity: {highResImageLoaded ? 1 : 0.99}"
				/>
				<div class="modal-info">
					<h2>{selectedName}</h2>
					<p class="date"><em>{selectedDate}</em></p>
					<p class="description">{selectedDescription}</p>
				</div>
				<button
					class="close-button"
					aria-label="Close painting"
					on:keydown={(event) => {
						// Close is the only interactive control in the dialog.
						if (event.key === 'Tab') event.preventDefault();
					}}
					on:click={closeModal}>×</button
				>
			</div>
		</dialog>
	{/if}
</div>

<style>
	.background {
		background-color: var(--color-content-bg);
		padding: var(--space-16);
		min-height: 100vh;
		color: var(--color-content-text);
	}

	.art-grid {
		column-gap: var(--space-24);
		columns: 1;
		margin: 0 auto;
		padding: var(--space-16);
		width: 100%;
		max-width: 1800px;
	}

	.grid-item {
		--a11y-focus-offset-local: calc(var(--a11y-focus-offset) + 2px);
		display: block;
		position: relative;
		break-inside: avoid;
		-webkit-column-break-inside: avoid;
		page-break-inside: avoid;
		transform-origin: center;
		opacity: 0;
		animation: fadeIn 0.5s ease forwards;
		animation-delay: var(--delay);
		cursor: pointer;
		contain: paint;
		margin-bottom: var(--space-24);
		border: none;
		background: transparent;
		isolation: isolate;
		padding: 0;
		width: 100%;
		text-align: left;
	}

	.grid-item:focus-visible .image-overlay {
		transform: translateY(0);
	}

	.grid-item:focus-visible .image-wrapper {
		transform: translateY(-4px);
		box-shadow:
			0 0 0 2px color-mix(in srgb, var(--color-content-text) 55%, transparent),
			0 4px 6px color-mix(in srgb, var(--color-fixed-black) 10%, transparent);
	}

	.image-wrapper {
		position: relative;
		transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		box-shadow: 0 4px 6px color-mix(in srgb, var(--color-fixed-black) 10%, transparent);
		border-radius: var(--radius-8);
		overflow: hidden;
	}

	.grid-image {
		display: block;
		transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		width: 100%;
		height: auto;
	}

	.image-overlay {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		transform: translateY(100%);
		transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		background: linear-gradient(
			to top,
			color-mix(in srgb, var(--color-fixed-black) 80%, transparent),
			transparent
		);
		padding: var(--space-24);
	}

	@media (hover: hover) and (pointer: fine) {
		.grid-item:hover {
			z-index: 1;
		}

		.image-wrapper:hover {
			transform: translateY(-4px);
		}

		.image-wrapper:hover .image-overlay {
			transform: translateY(0);
		}
	}

	.image-overlay h3 {
		margin: 0;
		color: var(--color-fixed-white);
		font-weight: 500;
		font-size: var(--font-size-20);
	}

	.image-overlay .date {
		margin: var(--space-8) 0 0;
		color: color-mix(in srgb, var(--color-fixed-white) 80%, transparent);
		font-size: var(--font-size-14);
	}

	@keyframes fadeIn {
		from {
			transform: translateY(20px);
			opacity: 0;
		}
		to {
			transform: translateY(0);
			opacity: 1;
		}
	}

	@media (min-width: 640px) {
		.art-grid {
			columns: 2;
		}
	}

	@media (min-width: 1024px) {
		.art-grid {
			columns: 3;
		}
	}

	@media (min-width: 1280px) {
		.art-grid {
			columns: 4;
		}
	}

	@media (min-width: 1536px) {
		.art-grid {
			columns: 5;
		}
	}

	.modal-overlay {
		display: flex;
		position: fixed;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		justify-content: center;
		align-items: center;
		z-index: 1000;
		margin: 0;
		border: 0;
		background-color: color-mix(in srgb, var(--color-fixed-black) 95%, transparent);
		padding: var(--space-32);
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		overflow-y: auto;
	}

	.modal-overlay::backdrop {
		background: transparent;
	}

	.modal-backdrop {
		--a11y-focus-offset-local: -4px;
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
		cursor: pointer;
		border: none;
		background: transparent;
		padding: 0;
	}

	.modal-content {
		display: flex;
		position: relative;
		flex-direction: column;
		align-items: center;
		z-index: 1;
		backdrop-filter: blur(10px);
		border-radius: var(--radius-12);
		background-color: var(--color-content-bg);
		padding: var(--space-32);
		max-width: 90vw;
		max-height: 90vh;
		color: var(--color-content-text);
	}

	.modal-image {
		transition: opacity 0.3s ease;
		border-radius: var(--radius-4);
		max-width: 100%;
		max-height: 70vh;
		object-fit: contain;
	}

	.modal-info {
		margin-top: var(--space-24);
		width: 100%;
		max-width: 600px;
		text-align: center;
	}

	.modal-info h2 {
		margin-bottom: var(--space-8);
		color: var(--color-content-text);
		font-size: var(--font-size-30);
	}

	.modal-info .date em {
		opacity: 0.9;
		margin: var(--space-16) 0;
		color: var(--color-content-secondary);
		font-style: italic;
		font-size: var(--font-size-18);
	}

	.modal-info .description {
		color: var(--color-content-text);
		line-height: 1.6;
		text-align: left;
		white-space: pre-line;
	}

	.close-button {
		display: flex;
		position: absolute;
		top: 1rem;
		right: 1rem;
		justify-content: center;
		align-items: center;
		transition: background-color 0.2s ease;
		cursor: pointer;
		border: none;
		border-radius: 50%;
		background-color: color-mix(in srgb, var(--color-content-bg) 90%, transparent);
		width: 2.5rem;
		height: 2.5rem;
		color: var(--color-content-text);
		font-size: var(--font-size-24);
	}

	.close-button:hover {
		background-color: color-mix(in srgb, var(--color-content-bg) 82%, transparent);
	}

	@media (max-width: 639px) {
		.modal-overlay {
			padding: 0;
		}

		.modal-content {
			--modal-content-padding-top: 3.5rem;
			justify-content: flex-start;
			border-radius: 0;
			padding: var(--modal-content-padding-top) var(--space-8) var(--space-24) var(--space-8);
			width: 100%;
			max-width: 100vw;
			height: 100%;
			max-height: 100vh;
			overflow-y: auto;
		}

		.modal-image {
			margin-top: auto;
			max-height: 65vh;
		}

		.close-button {
			position: fixed;
			top: 0.5rem;
			right: 0.5rem;
			z-index: 2;
			box-shadow: 0 2px 8px color-mix(in srgb, var(--color-fixed-black) 10%, transparent);
			background-color: var(--color-content-bg);
		}

		.modal-info {
			margin-bottom: auto;
			padding: 0 var(--space-8);
		}
	}
</style>
