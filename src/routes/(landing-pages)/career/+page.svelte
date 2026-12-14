<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import type { PageProps } from './$types';
	import Entry from './entry.svelte';
	import PullList from './pull-list.svelte';
	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Career | Alice Alexandra Moore</title>
	<meta
		name="description"
		content="What I build for Agent Native, the pull requests behind it, and my writing for Builder.io, Parasail and Vercel."
	/>
</svelte:head>
{#each data.projects as project}
	<section>
		<h2>{project.name}</h2>
		<div class="story">
			<span>BuilderIO/<wbr /><span>agent-native</span></span>
			<p>{project.story}</p>
		</div>
		{#if project.article}
			<ul>
				<Entry
					href={project.article.url}
					title={project.article.title}
					date={project.article.date}
					label={project.article.publisher}
				/>
			</ul>
		{/if}
		<PullList pulls={project.pulls} />
		<a class="jump" href="/career/pull-requests?q={project.term}"
			>Search PRs for “{project.term}”<LinkArrow /></a
		>
	</section>
{/each}
<section>
	<div class="line">
		<h2>other apps.</h2>
		<a href="/career/pull-requests" class="jump">All pull requests<LinkArrow /></a>
	</div>
	<PullList pulls={data.other} />
</section>
<section>
	<div class="line">
		<h2>more writing.</h2>
		<a href="/career/writing" class="jump">All writing<LinkArrow /></a>
	</div>
	<ul>
		{#each data.writing as post}
			<Entry href={post.url} title={post.title} date={post.date} label={post.publisher} />
		{/each}
	</ul>
</section>

<style>
	section {
		margin-top: clamp(var(--space-48), 7.5cqw, var(--space-64));
	}
	section:first-of-type {
		margin-top: 0;
		border-top: var(--ui-surface-border);
		padding-top: clamp(var(--space-24), 3.6cqw, var(--space-32));
	}
	/* The story sits in the same two columns as the entries below it. */
	.story {
		display: grid;
		grid-template-columns: max(19cqw, var(--space-128)) minmax(0, 1fr);
		align-items: baseline;
		gap: var(--space-6) clamp(var(--space-12), 3.5cqw, var(--space-32));
		margin-block: clamp(var(--space-12), 2cqw, var(--space-20))
			clamp(var(--space-24), 3.6cqw, var(--space-32));
	}
	span {
		color: var(--color-text-muted);
		font-size: clamp(var(--font-size-14), 1.8cqw, var(--font-size-16));
		line-height: 1.4;
	}
	span span {
		white-space: nowrap;
	}
	p {
		max-width: 34em;
		font-size: clamp(var(--font-size-18), 2.4cqw, var(--font-size-24));
		line-height: 1.5;
		text-wrap: pretty;
	}
	section > .jump {
		margin-left: calc(
			max(19cqw, var(--space-128)) + clamp(var(--space-12), 3.5cqw, var(--space-32))
		);
	}
	@container (max-width: 540px) {
		.story {
			grid-template-columns: 1fr;
		}
		section > .jump {
			margin-left: 0;
		}
	}
</style>
