<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolveArgs, type Route } from '#lib/routes.ts';

	/**
	 * Breadcrumb shown in the terminal title bar (the path-indicator's place).
	 * Each segment is a real link — the root (~) and every ancestor directory —
	 * so the current location is also a navigation control.
	 */
	let { onNavigate = () => {} }: { onNavigate?: () => void } = $props();

	// kit 3: page.url.pathname keeps the base prefix ('/blog/ai' on Pages). The
	// vite-injected __SVELTEKIT_PATHS_BASE__ constant holds the configured base
	// in every context ('' in dev, '/blog' on Pages) — unlike the $app/paths
	// `base` binding, which is a relative URL during prerendering. Strip it
	// before splitting into breadcrumb segments.
	function routeSegments(pathname: string): string[] {
		const b = __SVELTEKIT_PATHS_BASE__ ?? '';
		const rel = pathname.startsWith(b) ? pathname.slice(b.length) : pathname;
		return rel.replace(/^\//, '').split('/').filter(Boolean);
	}

	const segments = $derived(routeSegments(page.url.pathname));

	// The URL is rebuilt at runtime, so the joined string needs asserting back to a
	// known route (see #lib/routes.ts for why dynamic values also have to be spread
	// into resolve(): kit 3 types that parameter one way per route).
	function asRoute(...parts: string[]): Route {
		return parts.filter(Boolean).join('/') as Route;
	}

	// Terminal-side navigation: the doc-pane echo must not fire again.
	// Resolves exactly once here — the rule requires a literal resolve() in
	// every goto, so callers pass unresolved path segments, never hrefs.
	function navigate(...parts: string[]) {
		onNavigate();
		void goto(resolve(...resolveArgs(asRoute(...parts))));
	}
</script>

<nav class="breadcrumb" aria-label="You are here">
	<a class="crumb" href={resolve('')} onclick={() => navigate()}> ~ </a>
	{#each segments as segment, i (segment + i)}
		<span class="sep" aria-hidden="true">/</span>
		<a
			class="crumb"
			href={resolve(...resolveArgs(asRoute(...segments.slice(0, i + 1))))}
			onclick={() => navigate(...segments.slice(0, i + 1))}
		>
			{segment}
		</a>
	{/each}
</nav>

<style>
	.breadcrumb {
		display: flex;
		align-items: center;
		gap: 0.15rem;
		min-width: 0;
		font-family: var(--font-mono);
		font-size: 0.7rem;
		line-height: 1.2;
		color: var(--color-muted, #8b949e);
		white-space: nowrap;
		overflow: hidden;
	}

	.crumb {
		color: inherit;
		text-decoration: none;
		padding: 0.05rem 0;
	}

	/* Green on hover/focus = "clickable, navigates there" */
	.crumb:hover,
	.crumb:focus-visible {
		color: var(--color-accent, #ff3e00);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.crumb:focus-visible {
		outline: none;
	}

	.sep {
		color: color-mix(in srgb, var(--color-muted, #8b949e) 55%, transparent);
		user-select: none;
	}
</style>
