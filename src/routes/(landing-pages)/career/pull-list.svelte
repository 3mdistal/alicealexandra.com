<script lang="ts">
	import type { Pull } from './format.ts';
	import Entry from './entry.svelte';
	// Career's home page picks pull requests to fit its story, so only the archive dates them.
	let { pulls, archive = false }: { pulls: Pull[]; archive?: boolean } = $props();
</script>

<ul>
	{#each pulls as pull (pull.repo + pull.number)}
		<Entry
			compact
			href="https://github.com/{pull.repo}/pull/{pull.number}"
			title={pull.title}
			date={archive ? pull.merged : ''}
			label="#{pull.number}"
			detail={archive ? pull.repo : ''}
		/>
	{/each}
</ul>
