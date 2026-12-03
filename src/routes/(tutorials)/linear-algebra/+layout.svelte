<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import DocProse from '#lib/components/DocProse.svelte';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	const sectionEntryPath = resolve('linear-algebra');
	const isSectionEntryRoute = () => page.url.pathname === sectionEntryPath;
</script>

{#if isSectionEntryRoute()}
	<div class="grow">
		{@render children()}
	</div>
{:else}
	<DocProse>
		{@render children()}
	</DocProse>
{/if}
