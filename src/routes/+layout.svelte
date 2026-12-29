<script lang="ts">
	import '../app.css';
	import Avatar from '#lib/components/Avatar.svelte';
	import Header from './Header.svelte';
	import Breadcrumb from './Breadcrumb.svelte';
	import InteractiveTerminal from '#lib/components/InteractiveTerminal.svelte';
	import { shellTerminalProfile } from '#lib/terminal-profiles.ts';
	import { versionLabel } from '#lib/version.ts';
	import svelte from '#lib/images/svelte-logo.svg';
	import github from '#lib/images/github.svg';
	import SvelteKitDashboard from '#lib/components/SvelteKitDashboard.svelte';
	import { page, updated } from '$app/state';
	import { beforeNavigate } from '$app/navigation';
	import { fade } from 'svelte/transition';
	import { browser, building, dev, version } from '$app/env';
	import { version as svelteVersion } from 'svelte/package.json' with { type: 'json' };
	import { version as kitVersion } from '@sveltejs/kit/package.json' with { type: 'json' };

	let { children } = $props();

	const now = new Date().toISOString().slice(0, 10);

	type NavSource = 'terminal' | 'history' | null;

	// Where the last navigation came from, so the terminal only echoes
	// document-pane link clicks (never its own commands or back/forward).
	let navSource: NavSource = $state(null);
	let prevPath = $state(page.url.pathname);
	let api: { echoCommand: (line: string) => void } | null = $state(null);

	// The terminal is hidden by default; the Dashboard button in the footer
	// toggles it (see SvelteKitDashboard). The pane stays mounted while hidden
	// (only display-hidden), so the xterm session survives the toggle.
	// Kit's built-in upgrade detection (version.json polling + tab-focus and
	// response-header checks). Once a newer build is seen, navigation goes
	// through a full page load instead of client-side routing — the stale
	// bundle would otherwise fail to fetch route chunks that the deploy
	// replaced (the mid-deploy "500" on article clicks) — and a banner
	// invites a reload even when the reader never navigates.
	beforeNavigate(({ willUnload, to }) => {
		if (updated.current && !willUnload && to?.url) {
			location.href = to.url.href;
		}
	});

	let terminalVisible = $state(false);

	// Terminal block height, in percent of the shell body. Draggable via the
	// horizontal divider below the document pane; the xterm re-fits as it
	// resizes.
	// Default pane split: the intro is ~9 lines, so a slimmer terminal avoids
	// a large dead area below the prompt (still above clamp minimum 25).
	let terminalPct = $state(32);
	let dragging = $state(false);
	let body: HTMLElement;
	let docsPane: HTMLElement;

	const clampPct = (v: number) => Math.min(70, Math.max(25, v));

	function toggleTerminal() {
		terminalVisible = !terminalVisible;
	}

	function startDrag(e: PointerEvent) {
		if (!browser || !body) return;
		e.preventDefault();
		dragging = true;
		(e.target as HTMLElement).setPointerCapture(e.pointerId);
	}

	function moveDrag(e: PointerEvent) {
		if (!dragging || !body) return;
		const rect = body.getBoundingClientRect();
		if (rect.height <= 0) return;
		// Height grows upward from the bottom edge of the shell body.
		terminalPct = clampPct(((rect.bottom - e.clientY) / rect.height) * 100);
	}

	function endDrag() {
		dragging = false;
	}

	function nudgeDrag(e: KeyboardEvent) {
		if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			e.preventDefault();
			terminalPct = clampPct(terminalPct + (e.key === 'ArrowUp' ? 2 : -2));
		}
	}

	// The vite-injected base constant is stable in every context; the $app/paths
	// `resolve('')` it used to rely on is a relative URL during prerendering.
	function routePath(pathname: string): string {
		const b = __SVELTEKIT_PATHS_BASE__ ?? '';
		const rel = pathname.startsWith(b) ? pathname.slice(b.length) : pathname;
		return rel.replace(/^\//, '');
	}

	// Echo contract: routes already carry the .md convention (articles) vs
	// bare dirs (sections) — see the naming contract in AGENTS.md.
	function echoTarget(target: string): string {
		// Routes already carry the convention: sections are bare dirs, articles
		// are .md (e.g. /ai/basics.md) — echo them exactly as the URL shows.
		if (target === '') return 'home';
		return target;
	}

	$effect(() => {
		const onPop = () => {
			navSource = 'history';
		};
		if (browser) addEventListener('popstate', onPop);
		return () => browser && removeEventListener('popstate', onPop);
	});

	$effect(() => {
		const current = page.url.pathname;
		if (current === prevPath) return;
		prevPath = current;
		// The document pane is the inner scroller (.agent-docs) and survives the
		// route swap, so a new page would otherwise open at the previous page's
		// scroll offset. Reset to the top on every pathname change (hash-only
		// changes keep the same pathname and are left to the browser).
		if (docsPane) docsPane.scrollTop = 0;
		if (navSource !== null) {
			// Terminal or breadcrumb navigation — the terminal already showed it.
			navSource = null;
			return;
		}
		const target = routePath(current);
		api?.echoCommand(`open ${echoTarget(target)}`);
	});
</script>

<div class="app">
	{#if updated.current}
		<div class="update-banner" role="status" transition:fade={{ duration: 140 }}>
			<span class="dot green"></span>
			<span>新版本已发布，链接将直接打开最新页面。</span>
			<button type="button" class="update-reload" onclick={() => location.reload()}>刷新</button>
		</div>
	{/if}
	<Header />

	<section class="terminal-shell">
		<div class="terminal-header">
			<div class="lights" aria-hidden="true">
				<span class="dot red"></span>
				<span class="dot yellow"></span>
				<span class="dot green"></span>
			</div>
			<p class="terminal-title">runrioter@blog:</p>
			<Breadcrumb onNavigate={() => (navSource = 'terminal')} />
		</div>

		<div class={['agent-body', { dragging }]} bind:this={body}>
			<div class="agent-docs" bind:this={docsPane}>
				{#key page.url.pathname}
					<article class="doc-scroll" transition:fade={{ duration: 140 }}>
						{@render children()}
					</article>
				{/key}
			</div>

			<button
				class={['pane-divider', { hidden: !terminalVisible }]}
				aria-label="Resize terminal height"
				onpointerdown={startDrag}
				onpointermove={moveDrag}
				onpointerup={endDrag}
				onkeydown={nudgeDrag}
			>
				<span class="divider-grip" aria-hidden="true"></span>
			</button>

			<aside
				class={['agent-terminal', { collapsed: !terminalVisible }]}
				aria-label="Command terminal"
				style:height={`${terminalPct}%`}
			>
				<InteractiveTerminal
					historyKey={shellTerminalProfile.historyKey}
					introLines={shellTerminalProfile.introLines(now)}
					hint={shellTerminalProfile.hint}
					dirs={shellTerminalProfile.dirs}
					files={shellTerminalProfile.files}
					internalRoutes={shellTerminalProfile.internalRoutes}
					helpExamples={shellTerminalProfile.helpExamples}
					registerApi={(a) => (api = a)}
					onSelfNavigate={() => (navSource = 'terminal')}
				/>
				<div class="term-statusbar" aria-label="Terminal status">
					<span>Browser: {browser ? 'yes' : 'no'}</span>
					<span>Building: {building ? 'yes' : 'no'}</span>
					<span>Dev: {dev ? 'yes' : 'no'}</span>
					<span>Kit: {versionLabel(version)}</span>
					<button
						class="term-close"
						aria-label="Close terminal"
						title="Close terminal"
						onclick={() => (terminalVisible = false)}
					>
						✕
					</button>
				</div>
			</aside>
		</div>
	</section>

	<footer class="footer-bar">
		<div class="footer-main">
			<SvelteKitDashboard active={terminalVisible} onclick={toggleTerminal} />
			<span class="build-info" aria-label="Build information">
				v{__APP_VERSION__}
				<span class="build-info-runtime hidden md:inline">
					· svelte {svelteVersion} · kit {kitVersion}
				</span>
			</span>
			<Avatar logo={svelte} alt="Svelte" href="https://svelte.dev" />
		</div>
		<div class="footer-repo">
			<Avatar
				logo={github}
				alt="Runrioter's Blog"
				href="https://github.com/Runrioter/blog"
				invertOnDark
			/>
		</div>
	</footer>
</div>

<style>
	.app {
		display: flex;
		flex-direction: column;
		/* exactly the visual viewport — a min-height here (it used to be 100vh) would push the
		   shell past it on iOS and re-introduce the outer scroll */
		height: 100vh;
		height: 100dvh;
		gap: 0.5rem;
		/* The single inline inset every row shares (header, banner, window, footer) so the
		   theme buttons and the repository badge clear the viewport edge and line up with the
		   macOS window instead of touching it. */
		padding-inline: 0.5rem;
	}

	/* New-build notice (kit's `updated` detection); mono, terminal-flavored. */
	/* iOS 26's floating Liquid Glass toolbar overlays web content instead of
	 * reserving space; with viewport-fit=cover (app.html) the overlay area is
	 * reported through env(safe-area-inset-bottom), so the document end and
	 * every interactive strip get that much extra room. Elsewhere the inset is
	 * 0 and nothing moves. */
	.app > footer {
		padding-bottom: calc(0.35rem + env(safe-area-inset-bottom, 0px));
	}

	.update-banner {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.32rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--bg-panel);
		font-family: var(--font-mono);
		font-size: 0.78rem;
		color: var(--color-text);
	}

	.update-reload {
		margin-left: auto;
		padding: 0.1rem 0.6rem;
		border: 1px solid var(--accent);
		border-radius: 8px;
		background: transparent;
		color: var(--accent);
		font-family: inherit;
		font-size: inherit;
		cursor: pointer;
	}

	.update-reload:hover {
		background: var(--accent);
		color: var(--bg-panel);
	}

	.terminal-shell {
		border: 1px solid var(--border);
		background: var(--bg-panel);
		border-radius: 14px;
		overflow: hidden;
		box-shadow: var(--inset), var(--shadow);
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
	}

	.terminal-header {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.36rem 0.58rem;
		border-bottom: 1px solid var(--border);
		background: var(--bg-header);
	}

	.lights {
		display: flex;
		gap: 0.35rem;
	}

	.dot {
		width: 0.62rem;
		height: 0.62rem;
		border-radius: 999px;
	}

	.red {
		background: #f85149;
	}

	.yellow {
		background: #d29922;
	}

	.green {
		background: #3fb950;
	}

	.terminal-title {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 0.74rem;
		color: var(--color-muted);
		white-space: nowrap;
		letter-spacing: 0.02em;
	}

	/* Document on top, terminal block at the bottom of the shell body. */
	.agent-body {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		background: var(--bg-deep);
	}

	.agent-body.dragging {
		cursor: row-resize;
		user-select: none;
	}

	.agent-body.dragging * {
		user-select: none !important;
	}

	.agent-docs {
		flex: 1;
		min-width: 0;
		min-height: 0;
		overflow-y: auto;
		overflow-x: hidden;
		scrollbar-width: thin;
		scrollbar-color: var(--scroll-thumb) var(--scroll-track);
		background: var(--bg-deep);
	}

	.agent-docs :global(:is(p, li, h1, h2, h3, h4, td, th)) {
		overflow-wrap: anywhere;
	}

	.doc-scroll {
		max-width: 52rem;
		margin: 0 auto;
		padding: 1.4rem 1.8rem 3rem;
	}

	.pane-divider {
		height: 6px;
		flex-shrink: 0;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 3px;
		cursor: row-resize;
		background: transparent;
		position: relative;
		touch-action: none;
	}

	.pane-divider.hidden {
		display: none;
	}

	.pane-divider .divider-grip {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 2.75rem;
		height: 4px;
		border-radius: 2px;
		background: var(--border);
		transition:
			background 120ms ease,
			width 120ms ease;
	}

	.pane-divider:hover .divider-grip,
	.pane-divider:focus-visible .divider-grip,
	.agent-body.dragging .pane-divider .divider-grip {
		background: var(--accent);
		width: 3.5rem;
	}

	.pane-divider:focus-visible {
		outline: none;
	}

	.agent-terminal {
		height: 32%;
		flex-shrink: 0;
		min-height: 0;
		overflow: hidden;
		border-top: 1px solid var(--border);
		display: flex;
		flex-direction: column;
		/* Paper underlay: covers the frame before xterm paints its first grid
		 * (open / theme switch), killing the transient white flash band. */
		background: var(--term-bg);
	}

	.agent-terminal.collapsed {
		display: none;
	}

	.term-statusbar {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		flex-shrink: 0;
		padding: 0.14rem 0.6rem;
		border-top: 1px solid var(--border);
		background: var(--bg-header);
		font-family: var(--font-mono);
		font-size: 0.64rem;
		color: var(--color-muted);
		letter-spacing: 0.03em;
	}

	.term-close {
		margin-left: auto;
		border: 0;
		background: none;
		font-family: inherit;
		font-size: 0.72rem;
		line-height: 1;
		color: var(--color-muted);
		cursor: pointer;
		padding: 0.1rem 0.3rem;
		border-radius: 0.25rem;
	}

	.term-close:hover {
		color: var(--accent);
		background: color-mix(in oklab, var(--accent) 10%, transparent);
	}

	footer {
		padding-bottom: 0.35rem;
	}

	/* The toggle, build stamp and Svelte badge stay dead centre while the repository
	   mark rides the right edge; 1fr / auto / 1fr keeps the centre group truly centred
	   instead of nudging it left, and nothing leaves the flow (mobile safe-area padding
	   on .app > footer keeps applying). */
	.footer-bar {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		width: 100%;
	}

	.footer-main {
		grid-column: 2;
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.footer-repo {
		grid-column: 3;
		justify-self: end;
	}

	.build-info {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		letter-spacing: 0.04em;
		color: var(--fg-muted);
	}

	@media (max-width: 820px) {
		/* Desktop-like shell on mobile: the app fills the viewport (see the 100dvh on .app
		 * above) and the document pane scrolls inside it, so an open terminal always shows in
		 * the viewport at the same height as on desktop (inline terminalPct%), no matter how
		 * long the article is — and nothing outside it can scroll. */

		/* The status bar (and its ✕) sits at the viewport bottom on mobile; the
		 * glass toolbar would sit on top of it — lift it by the overlay inset. */
		.term-statusbar {
			padding-bottom: calc(0.14rem + env(safe-area-inset-bottom, 0px));
		}

		.app {
			padding-inline: 0.35rem;
		}

		.terminal-title {
			display: none;
		}

		.agent-docs {
			overflow-y: auto;
			overscroll-behavior: contain;
			-webkit-overflow-scrolling: touch;
		}

		/* last article lines must be able to scroll clear of the glass toolbar */
		.doc-scroll {
			padding: 1rem 1rem calc(2rem + env(safe-area-inset-bottom, 0px));
		}

		.pane-divider {
			display: none;
		}
	}
</style>
