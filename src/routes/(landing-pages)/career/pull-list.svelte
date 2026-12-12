<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import type { Pull } from './format.ts';
	let { pulls, archive = false }: { pulls: Pull[]; archive?: boolean } = $props();
</script>

<ul>
	{#each pulls as pull (pull.repo + pull.number)}
		<li>
			<a
				class="row"
				href="https://github.com/{pull.repo}/pull/{pull.number}"
				target="_blank"
				rel="noreferrer"
			>
				<span class="number">#{pull.number}</span>
				<span
					>{pull.title}
					{#if archive}<span class="repo"
							>{pull.repo} · <time datetime={pull.merged}>{pull.merged.slice(0, 10)}</time></span
						>{/if}
				</span>
				<LinkArrow direction="external" /></a
			>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
	}
	.row {
		grid-template-columns: auto 1fr auto;
		align-items: baseline;
		gap: var(--space-12);
		padding-block: var(--space-16);
		font-size: clamp(var(--font-size-16), 2cqw, var(--font-size-18));
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.number {
		color: var(--color-reading-accent);
		font-size: var(--font-size-14);
		white-space: nowrap;
	}
	.repo {
		display: block;
		margin-top: var(--space-6);
		color: var(--color-text-muted);
		font-size: var(--font-size-14);
	}
	@container (max-width:420px) {
		.row {
			gap: var(--space-8);
		}
	}
</style>
