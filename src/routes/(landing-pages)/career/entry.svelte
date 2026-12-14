<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import { formatDate } from './format.ts';
	// One dated line of work, laid out like the entries on Blog and News.
	let {
		href,
		title,
		date = '',
		label = '',
		detail = '',
		compact = false
	}: {
		href: string;
		title: string;
		date?: string;
		label?: string;
		detail?: string;
		compact?: boolean;
	} = $props();
</script>

<li class:compact>
	<a {href} target="_blank" rel="noreferrer">
		<div class="meta">
			{#if date}<time datetime={date}>{formatDate(date)}</time>{/if}
			{#if label}<span>{label}</span>{/if}
		</div>
		<div>
			<svelte:element this={compact ? 'p' : 'h3'} class="title">{title}</svelte:element>
			{#if detail}<p class="detail">{detail}</p>{/if}
		</div>
		<LinkArrow size="large" direction="external" />
	</a>
</li>

<style>
	li {
		border-top: var(--ui-surface-border);
		list-style: none;
	}
	a {
		display: grid;
		grid-template-columns: max(19cqw, var(--space-128)) minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-6) clamp(var(--space-12), 3.5cqw, var(--space-32));
		padding-block: clamp(var(--space-20), 3cqw, var(--space-32));
		overflow-wrap: anywhere;
	}
	a:is(:hover, :focus-visible) {
		color: inherit;
		text-decoration: none;
	}
	.meta {
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-14), 2cqw, var(--font-size-18));
		line-height: 1.4;
	}
	span {
		display: block;
		color: var(--color-reading-accent);
		font-size: 0.9em;
	}
	time + span {
		margin-top: 0.2em;
	}
	.title {
		font-weight: var(--font-weight-regular);
		font-size: clamp(var(--font-size-24), 3.65cqw, var(--font-size-36));
		line-height: 1.15;
		font-family: var(--font-serif);
		letter-spacing: -0.028em;
		text-wrap: pretty;
	}
	.detail {
		margin-top: var(--space-4);
		color: var(--color-text-muted);
		font-size: var(--font-size-14);
	}
	.compact a {
		padding-block: clamp(var(--space-12), 1.8cqw, var(--space-16));
	}
	.compact .meta {
		font-size: clamp(var(--font-size-14), 1.8cqw, var(--font-size-16));
	}
	.compact .title {
		font-size: clamp(var(--font-size-18), 2.45cqw, var(--font-size-24));
		line-height: 1.25;
		letter-spacing: -0.015em;
	}
	@container (max-width: 540px) {
		a {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.meta {
			display: flex;
			column-gap: var(--space-12);
			grid-column: 1 / -1;
			flex-wrap: wrap;
			align-items: baseline;
		}
		.meta:empty {
			display: none;
		}
		.meta span {
			margin: 0;
			font-size: inherit;
		}
		.compact a {
			row-gap: var(--space-4);
			padding-block: var(--space-16);
		}
	}
</style>
