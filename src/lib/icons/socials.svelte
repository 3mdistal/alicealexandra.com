<script lang="ts">
	import { onMount } from 'svelte';
	import { spring } from '#lib/styles/spring.ts';
	import { prefersReducedMotion } from '#lib/accessibility/prefers-reduced-motion.ts';
	import { IMAGE_DOMAIN } from '#lib/utils/images.ts';
	import OptimizedImage from '#lib/components/ui/optimized-image.svelte';

	const InstagramBear = `https://${IMAGE_DOMAIN}/site/images/instagram-bear.webp`;
	const BskySquirrel = `https://${IMAGE_DOMAIN}/site/images/bsky-squirrel.webp`;
	const SoundcloudRabbit = `https://${IMAGE_DOMAIN}/site/images/soundcloud-rabbit.webp`;
	const GithubCat = `https://${IMAGE_DOMAIN}/site/images/github-cat.webp`;

	let container: HTMLDivElement;

	onMount(() => {
		container.style.setProperty('--social-spring', spring);
		if ($prefersReducedMotion || !('IntersectionObserver' in window)) return;
		const observer = new IntersectionObserver(([entry]) => {
			if (!entry?.isIntersecting) return;
			observer.disconnect();
			if ($prefersReducedMotion || container.matches(':focus-within')) return;
			Array.from(container.children).forEach((item, index) => {
				item.animate(
					[
						{ transform: 'translateY(48px) scale(0.8)', opacity: 0 },
						{ transform: 'none', opacity: 1 }
					],
					{
						easing: spring,
						duration: 1200,
						delay: index * 90,
						fill: 'backwards'
					}
				);
			});
		});
		observer.observe(container);
		return () => observer.disconnect();
	});
</script>

<div bind:this={container} id="container">
	<div>
		<a
			href="https://www.instagram.com/alice.alexandra.moore"
			target="_blank"
			rel="noreferrer"
			aria-label="Visit Alice Alexandra Moore on Instagram"
		>
			<OptimizedImage
				src={InstagramBear}
				alt="Link to Instagram in the form of an illustrated polar bear taking a selfie. Painted by Alice Alexandra Moore."
			/>
		</a>
	</div>
	<div>
		<a
			href="https://bsky.app/profile/alicealexandra.com"
			target="_blank"
			rel="noreferrer"
			aria-label="Visit Alice Alexandra Moore on Bluesky"
		>
			<OptimizedImage
				src={BskySquirrel}
				alt="Link to Bluesky in the form of a squirrel drinking its morning coffee. Painted by Alice Alexandra Moore."
			/>
		</a>
	</div>
	<div>
		<a
			href="https://soundcloud.com/tempoimmaterial"
			target="_blank"
			rel="noreferrer"
			aria-label="Visit Alice Alexandra Moore on SoundCloud"
		>
			<OptimizedImage
				src={SoundcloudRabbit}
				alt="Link to Soundcloud in the form of an illustrated rabbit wearing headphones. Painted by Alice Alexandra Moore."
			/>
		</a>
	</div>
	<div>
		<a
			href="https://github.com/3mdistal/portfolio"
			target="_blank"
			rel="noreferrer"
			aria-label="View Alice Alexandra Moore's portfolio code on GitHub"
		>
			<OptimizedImage
				src={GithubCat}
				alt="Link to GitHub in the form of a cat. Painted by Alice Alexandra Moore."
			/>
		</a>
	</div>
</div>

<style>
	#container :global(img) {
		transition: transform 900ms var(--social-spring, var(--ease-standard));
		object-fit: contain;
	}

	a:hover {
		filter: none;
	}

	a:is(:hover, :focus-visible) :global(img) {
		transform: scale(1.1);
	}

	#container {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));

		@media screen and (min-width: 768px) {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
</style>
