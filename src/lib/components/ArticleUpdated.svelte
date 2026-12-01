<script lang="ts">
	/**
	 * "Updated" line for article page headers, rendered from the vault
	 * note's frontmatter `updated` (see scripts/sync-content.ts — the
	 * generated +page.svx embeds this component with a static date).
	 * Display-only, same visual family as ArticleTags.
	 */
	let { date = '' }: { date?: string } = $props();
</script>

{#if date}
	<p class="article-updated">
		<time datetime={date}>更新于 {date}</time>
	</p>
{/if}

<style>
	.article-updated {
		margin: 0.25rem 0 1rem;
		padding: 0;
		font-family: var(--font-mono);
		font-size: 0.72rem;
		color: var(--fg-faint);
	}
</style>
