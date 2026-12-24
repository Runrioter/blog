<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="table-scroll">
	{@render children()}
</div>

<style>
	/* Wide markdown tables (e.g. the t2i model table) keep readable column
	 * widths and scroll horizontally inside their own box on narrow screens,
	 * instead of squeezing cells into unreadable wraps or widening the doc
	 * pane. The first column (model name) stays pinned while scrolling. */
	.table-scroll {
		max-width: 100%;
		overflow-x: auto;
		margin: 1.5rem 0;
	}

	.table-scroll :global(table) {
		margin: 0;
		min-width: 44rem;
	}

	/* Short columns (date, official links) stay on one line; the description
	 * column wraps. */
	.table-scroll :global(th:nth-child(3)),
	.table-scroll :global(td:nth-child(3)),
	.table-scroll :global(th:nth-child(6)),
	.table-scroll :global(td:nth-child(6)) {
		white-space: nowrap;
	}

	.table-scroll :global(th:first-child),
	.table-scroll :global(td:first-child) {
		position: sticky;
		left: 0;
		background: var(--bg-app);
	}

	.table-scroll :global(td:first-child) {
		z-index: 1;
	}
</style>
