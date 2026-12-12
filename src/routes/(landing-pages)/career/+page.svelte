<script lang="ts">
	import LinkArrow from '#lib/components/ui/link-arrow.svelte';
	import type { PageProps } from './$types';
	import PullList from './pull-list.svelte';
	import { formatMonth } from './format.ts';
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
		<div class="spread">
			<div>
				<p>{project.story}</p>
				{#if project.article}
					<a href={project.article.url} target="_blank" rel="noreferrer" class="feature">
						<span class="meta"
							>{project.article.publisher} · {formatMonth(project.article.date)}</span
						>
						<h3>{project.article.title}&nbsp;<LinkArrow size="inline" direction="external" /></h3>
					</a>
				{/if}
			</div>
			<div>
				<span class="meta">BuilderIO/agent-native</span>
				<PullList pulls={project.pulls} />
				<a class="jump" href="/career/pull-requests?q={project.term}"
					>Search PRs for “{project.term}”<LinkArrow /></a
				>
			</div>
		</div>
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
	{#each data.writing as post}
		<a class="row" href={post.url} target="_blank" rel="noreferrer"
			><div>
				<span class="meta">{post.publisher}{post.date ? ' · ' + formatMonth(post.date) : ''}</span>
				<h3>{post.title}</h3>
			</div>
			<LinkArrow direction="external" /></a
		>
	{/each}
</section>

<style>
	section + section {
		margin-top: clamp(var(--space-48), 7cqw, var(--space-80));
	}
	.line {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-8);
		margin-bottom: var(--space-24);
	}
	.spread {
		display: grid;
		grid-template-columns: 1fr 1.05fr;
		gap: clamp(var(--space-32), 6cqw, var(--space-64));
		margin-top: var(--space-24);
	}
	.feature {
		display: block;
		margin-top: var(--space-24);
	}
	p {
		font-size: clamp(var(--font-size-18), 2.4cqw, var(--font-size-24));
		line-height: 1.5;
		text-wrap: pretty;
	}
	.meta {
		display: block;
		margin-bottom: var(--space-8);
	}
	.feature .meta {
		color: var(--color-reading-accent);
	}
	.spread .jump {
		margin-top: var(--space-8);
	}
	@container (max-width:650px) {
		.spread {
			grid-template-columns: 1fr;
			gap: var(--space-32);
		}
	}
</style>
