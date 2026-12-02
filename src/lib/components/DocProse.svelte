<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		children,
		class: className = '',
		onElement
	}: {
		children: Snippet;
		class?: string;
		onElement?: (element: HTMLElement | undefined) => void;
	} = $props();

	let element: HTMLElement | undefined;

	$effect(() => {
		onElement?.(element);
	});
</script>

<section
	bind:this={element}
	class={`doc-prose prose prose-headings:scroll-mt-24 prose-headings:font-semibold max-w-none pt-3 pb-6 ${className}`}
>
	{@render children()}
</section>

<style>
	/* Map the typography plugin's palette to the theme tokens (the plugin
	 * reads --tw-prose-* on the .prose element). No prose-invert needed: the
	 * tokens already flip with light/dark. */
	.doc-prose {
		--tw-prose-body: var(--fg-muted);
		--tw-prose-headings: var(--fg);
		--tw-prose-lead: var(--fg-muted);
		--tw-prose-links: var(--link);
		--tw-prose-bold: var(--fg);
		--tw-prose-counters: var(--fg-faint);
		--tw-prose-bullets: var(--fg-faint);
		--tw-prose-hr: var(--border);
		--tw-prose-quotes: var(--fg-muted);
		--tw-prose-quote-borders: var(--border);
		--tw-prose-captions: var(--fg-faint);
		--tw-prose-code: var(--fg);
		--tw-prose-pre-code: var(--fg);
		--tw-prose-pre-bg: var(--bg-panel);
		--tw-prose-th-borders: var(--border);
		--tw-prose-td-borders: var(--border-soft);
	}

	.doc-prose :global(h1),
	.doc-prose :global(h2),
	.doc-prose :global(h3) {
		font-family: var(--font-mono);
	}

	.doc-prose :global(a) {
		text-decoration: underline;
		text-underline-offset: 2px;
		text-decoration-color: color-mix(in srgb, var(--link) 40%, transparent);
	}

	.doc-prose :global(a:hover) {
		color: var(--link-hover);
	}

	/* Heading self-links (@mdsvex/plugin-anchors wraps each headed text in
	 * <a href="#id">); the prose underline would shout on every heading. */
	.doc-prose :global(h1 > a),
	.doc-prose :global(h2 > a),
	.doc-prose :global(h3 > a) {
		text-decoration: none;
		color: inherit;
	}

	.doc-prose :global(h1 > a:hover),
	.doc-prose :global(h2 > a:hover),
	.doc-prose :global(h3 > a:hover) {
		color: var(--link);
	}

	.doc-prose :global(pre) {
		border: 1px solid var(--border);
		border-radius: 0.25rem;
	}

	/* Inline code: the typography plugin styles only the text colour, GitHub
	 * keeps a background — the theme has the --code-bg token for exactly this
	 * (accent-tinted, scheme-aware). `:where` keeps the specificity flat so
	 * prose styles still win where intended. The plugin also draws fake
	 * typewriter ticks via code::before/::after (content: "`"); GitHub shows
	 * none, so both pseudo-elements are cleared. */
	.doc-prose :global(:where(code):not(:where(pre *))) {
		background: var(--code-bg);
		padding: 0.15em 0.35em;
		border-radius: 0.25rem;
	}

	.doc-prose :global(:where(code):not(:where(pre *))::before),
	.doc-prose :global(:where(code):not(:where(pre *))::after) {
		content: none;
	}

	/* In-document table of contents (@mdsvex/plugin-toc, rendered into the
	 * article body by the `::toc` directive). Wrapped in :global because the
	 * nav tree is generated page markup, not a component of this library. */
	.doc-prose :global(nav.toc) {
		margin: 0 0 1.75rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		background: var(--bg-panel);
		font-size: 0.9em;
	}

	.doc-prose :global(nav.toc ul) {
		list-style: none;
		margin: 0;
		padding-left: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.doc-prose :global(nav.toc > ul) {
		padding-left: 0;
	}

	.doc-prose :global(nav.toc ul ul) {
		margin-top: 0.3rem;
	}

	.doc-prose :global(nav.toc a) {
		text-decoration: none;
		color: var(--link);
	}

	.doc-prose :global(nav.toc a:hover) {
		color: var(--link-hover);
		text-decoration: underline;
	}

	:global(.doc-prose :target) {
		scroll-margin-top: 6rem;
		background: color-mix(in oklab, var(--link) 18%, transparent);
		border-radius: 0.25rem;
	}
</style>
