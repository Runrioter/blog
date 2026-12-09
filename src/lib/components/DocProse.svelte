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

	/* Blockquotes: the typography plugin wraps the first paragraph in
	 * open-quote and the last in close-quote, which puts a lone ASCII `"`
	 * outside the CJK 「」 the prose already uses. The quote block is already
	 * marked by the rule and the indent, so both pseudo-elements are cleared
	 * here for the same reason the code ticks are. */
	.doc-prose :global(blockquote p:first-of-type::before),
	.doc-prose :global(blockquote p:last-of-type::after) {
		content: none;
	}

	/* In-document table of contents (@mdsvex/plugin-toc, rendered into the
	 * article body by the `::toc` directive). Wrapped in :global because the
	 * nav tree is generated page markup, not a component of this library. */
	/* Paper TOC (option A): no card — the home-page table-of-contents language
	 * (hairline rules + mono labels + ▸ links on the paper background). The
	 * heading is injected via ::before because the toc plugin renders a bare
	 * <nav class="toc"><ul> with no title of its own. */
	.doc-prose :global(nav.toc) {
		margin: 0 0 2rem;
		padding: 0;
		font-size: 0.9em;
	}

	.doc-prose :global(nav.toc::before) {
		content: '目录';
		display: block;
		font-family: var(--font-mono);
		font-size: 0.8rem;
		letter-spacing: 0.12em;
		color: var(--color-muted);
		padding-bottom: 0.4rem;
		margin-bottom: 0.6rem;
		border-bottom: 1px solid var(--border-soft);
	}

	.doc-prose :global(nav.toc ul) {
		list-style: none;
		margin: 0;
		padding-left: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.doc-prose :global(nav.toc > ul) {
		padding-left: 0;
	}

	/* Prose gives list items their own margins; the flex gap already handles
	 * rhythm here, so zero them for the compact home-TOC density. */
	.doc-prose :global(nav.toc li) {
		margin: 0;
	}

	/* Monospace, regular weight — same link voice as the home TOC (prose
	 * would otherwise render these bold sans). Font-family also fixes the
	 * CJK-collapsed space after the marker. */
	.doc-prose :global(nav.toc a) {
		font-family: var(--font-mono);
		font-weight: 400;
	}

	.doc-prose :global(nav.toc a::before) {
		content: '▸';
		margin-right: 0.4em;
		color: var(--color-muted);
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
