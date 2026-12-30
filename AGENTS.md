# AGENTS.md

## Project Overview

This repository is Runrioter's personal blog, built as a static SvelteKit site.

Core stack:

- SvelteKit 3 with Svelte 5
- TypeScript in strict mode
- mdsvex for `.svx` content pages
- Tailwind CSS 4 via Vite and PostCSS
- Vitest for unit tests
- Playwright for end-to-end tests
- Prettier and ESLint for formatting and linting

The site is deployed to GitHub Pages from version tags matching `v*.*.*`. Production builds use `BASE_PATH` so generated links work under the repository subpath.

Quick entry for coding agents: see `docs/agent-context.md` before making edits.

## Repository Boundaries

Respect `.gitignore` when reading, searching, editing, or summarizing the project. Do not use ignored generated or local-only directories as project context.

Ignored paths include:

- `node_modules/`
- `.svelte-kit/`
- `build/`
- `test-results/`
- deployment output directories such as `.output/`, `.vercel/`, `.netlify/`, `.wrangler/`
- local environment files such as `.env` and `.env.*`
- notebook/checkpoint folders such as `jupyter/` and `.ipynb_checkpoints/`
- OS files such as `.DS_Store` and `Thumbs.db`

Generated files should be recreated through project commands instead of edited directly.

## Common Commands

Use npm; this project has `package-lock.json`.

- Install dependencies: `npm install`
- Start local development: `npm run dev`
- Type and Svelte check: `npm run check`
- Format all files: `npm run format`
- Lint: `npm run lint`
- Unit tests: `npm run test:unit -- --run`
- End-to-end tests: `npm run test:e2e`
- Full test suite: `npm run test`
- Production build: `npm run build`
- Preview production build: `npm run preview`
- Release (pre-flight + version bump + tag + push): `make release [BUMP=patch|minor|major]` — see `Makefile` and the `release` skill

Before finishing code changes, run the narrowest relevant validation. For shared route, layout, config, or deployment changes, prefer `npm run check` plus `npm run lint`; add tests or `npm run build` when the change affects rendering, routing, or static output.

## Code Style

- Follow the existing Prettier configuration: tabs, single quotes, no trailing commas, and 100-character print width.
- Keep TypeScript strict and avoid `any` unless there is a clear boundary that cannot be typed better.
- Prefer existing SvelteKit conventions over custom framework abstractions.
- Keep changes small and local to the feature or bug being addressed.
- Do not edit generated `$types` files or files inside ignored output directories.
- Use `#lib` imports (with explicit file extensions) for shared components and assets under `src/lib`.
- Use `resolve` from `$app/paths` for internal links that must work on GitHub Pages (`base` was removed in SvelteKit 3; note route paths no longer carry a leading slash).

## Svelte and Routing Guidelines

- This project uses Svelte 5 syntax. Prefer runes-style component props, for example `let { data } = $props();`.
- Routes live under `src/routes`.
- Route groups such as `src/routes/(tutorials)` organize URL structure without adding a path segment.
- Static content can be authored as `.svelte` pages or `.svx` pages where Markdown is a better fit.
- Keep `<svelte:head>` titles and descriptions updated for pages that represent user-visible content.
- The root layout prerenders the app. Preserve static-generation compatibility unless a task explicitly requires server-only behavior.
- Keep public static assets in `static/`; keep imported component assets in `src/lib/images`.

## Current IA and UI Architecture (Important)

The site shell is a code-agent style TUI inside a macOS-like terminal window.

```
.terminal-shell (one window: dots + title + path indicator)
└── .agent-body (stacked vertically)
    ├── .agent-docs   — current route rendered as a document (full width when the terminal is hidden)
    ├── .pane-divider — horizontal divider (hidden with the terminal)
    └── .agent-terminal — the ONLY xterm terminal (persistent, bottom block)
        └── .term-statusbar — env info (Browser/Building/Dev/Kit) + ✕ close button
```

### Agent Shell Rules

- `src/routes/+layout.svelte` is the only file that defines terminal window chrome (macOS dots, title, rounded corners, clipped content, layered shadow). Preserve these cues; do not add a second window frame.
- The xterm terminal is rendered exactly once, in the global layout, as a **bottom block** (document on top, terminal below). Page routes must never render `InteractiveTerminal` or any other terminal/xterm of their own.
- **Hidden by default**: `terminalVisible` in `+layout.svelte` gates the terminal; the footer `SvelteKitDashboard` button (`aria-pressed`) toggles it, and the status bar ✕ closes it. No localStorage — every load starts hidden.
- While hidden the terminal stays **mounted** (`.agent-terminal.collapsed { display: none }`) — never conditionally destroy it, the xterm session (buffer/history) must survive toggles. The fit/resize machinery already handles the display:none → visible refit.
- The terminal is persistent across routes: do NOT wrap it in `{#key page.url.pathname}` or route it through per-page components. Navigation must not reset or remount the terminal session.
- The docs container renders `{@render children()}` (the current route) inside `.agent-docs`; the macOS window is the only outer frame.
- The horizontal `pane-divider` drags the terminal height (`terminalPct`, clamp 25–70%, default 32). Keep the xterm pane clipped (`.agent-terminal { overflow: hidden }` — xterm's renderer can overflow its container and intercept clicks meant for the document pane).
- **The viewport belongs to the shell**: `html, body { height: 100%; overflow: hidden }` plus `.app { height: 100dvh }` — there must never be an outer scroller (no `min-height: 100vh` anywhere on the root or `.app`: on iOS Safari `vh` is the _largest_ viewport, so it forced a page-wide scroll under the panes). Inner scrollers only: `.agent-docs` (document) and the xterm pane.
- On mobile (<820px) there is no overlay: `.app` locks to `100vh/100dvh` and the document pane scrolls inside it, so an open terminal always sits in the viewport at desktop-equivalent height (in-flow inline `terminalPct%`) regardless of article length. Close via the status bar ✕ or the footer toggle. The divider is hidden on mobile.
- **iOS 26 Liquid Glass**: Safari's floating bottom toolbar overlays web content instead of reserving space, and with `viewport-fit=cover` (app.html) reports the overlay through `env(safe-area-inset-bottom)`. Three strips must keep that much extra room — the document scroll end (`.doc-scroll`), the terminal status bar (✕ lives there), and the in-flow footer. Insets are 0 everywhere else; never remove the `env()` terms when touching mobile layout.
- The theme picker (`src/routes/Header.svelte`) is **one button — the mark itself**, no popover: each click advances a cycle `auto -> light -> dark -> auto` (`CYCLE` + `nextChoice()`), so there is nothing to open/close, no `inert`/`aria-expanded` state and nothing that can disagree with the theme module. Its `aria-label`/`title` name both the current choice and what the next click does (`Colour theme: light — click for dark`); `header { gap }` keeps it off the wordmark on 320px screens.
- The global footer (SvelteKit dashboard toggle + avatars) stays below the window.

### Navigation Contract

- No top-level tab bar exists. Navigation happens by (a) clicking links in the document pane, or (b) terminal commands (`open <route>`, `cd`).
- Terminal navigation uses SvelteKit `goto()` (soft navigation — real URL changes, prerender-compatible). Never `window.location.href`.
- Document-pane link clicks echo a pseudo command line into the terminal (the layout watches `page.url.pathname` and calls the terminal's `echoCommand` API); terminal-initiated navigation and back/forward are intentionally not echoed. Do not remove this sync behavior without a reason.
- Route/URL structure is the source of truth for the right pane: `/` = welcome + table of contents, `/ai`/`/css`/`/aws`/`/dev`/`/linear-algebra`/`/calculus` = section TOC docs (landing pages), articles render their generated/handwritten content.
- **Article-route naming contract (`.md` suffix)**: article URLs carry a `.md` segment — `/ai/basics.md`, `/about.md`, `/css/bfc.md` — while section/landing routes stay bare (`/ai`). The terminal mirrors this exactly: articles are `.md` files, sections are bare dirs, and bare article names are **rejected** (0 compatibility). This applies to generated routes (sync-content.ts appends `.md`) AND handwritten ones (css tutorials, about — their route dirs are literally named `bfc.md`, `about.md`). When adding a page: implement it as a `.md` route, update the home `+page.svelte` toc entries and `#lib/terminal-profiles.ts` (dirs/files/internalRoutes) to the same naming, and keep examples in the home intro/terminal help in `.md` form.

### Route/Link Safety

- This repo enforces `svelte/no-navigation-without-resolve`.
- Internal links in Svelte templates should use `resolve(...)`; external anchors need `rel="noopener external"`.
- The terminal profile (`#lib/terminal-profiles.ts` → `shellTerminalProfile`) is the source of truth for the xterm session: `historyKey`, `introLines(date)`, `hint`, `dirs`, `files`, `internalRoutes`, `helpExamples`. Its `dirs`/`files`/`internalRoutes` mirror the real route tree — keep them in sync when routes are added or renamed.
- Keep route page files thin (title/meta + content), not terminal config blobs.

## Content and Tutorial Layout Conventions

- Tutorials are grouped under `src/routes/(tutorials)` (route group — no URL segment).
- **Component props are Svelte attribute templates, not plain text.** A raw `{` or `}` inside `caption="…"` / `explain="…"` becomes an expression and fails the _build_ (js_parse_error, invisible to `npm run check`); an ASCII double quote ends the attribute early. Write sets as 「1, x, x²」 / `e^(kx)` and use 「」 for quotes inside props.
- Math is enabled via the temml renderer registered in `vite.config.ts` (ships with mdsvex; pure MathML, no client runtime). mdsvex syntax is NOT plain LaTeX dollars: inline math is a dollar-wrapped code span ``$`O(n^2)`$``, display math is a code fence with info `math`. Bare `$…$` stays literal text — do not "fix" prose that relies on that (shell `$VAR` prose outside code spans would be safe anyway, but re-check when adding dollar-heavy content).
- Prose content for `ai`/`aws`/`dev`/`linear-algebra`/`calculus` is **generated** from the Obsidian vault in `content/` (git-ignored) via `npm run content:sync` — edit the source notes there, never the generated `+page.svx`/`toc.ts`. See `docs/content-workflow.md`.
- Vault transformations are **code-aware**: `[[wikilinks]]`, `![[embeds]]` and callouts are rewritten in prose only — fenced blocks and inline code spans stay literal (`scripts/markdown-code.ts`). Quote real code verbatim (SvelteKit's `[[...slug]]`, TS template-literal types); never distort an example to avoid the parser.
- Vault prose can still be interactive: `content:sync` lifts a note's leading imports and `<script>` block into the generated page's instance script, so a note can drive `#lib/components/*` demos (the linear-algebra chapters use `VectorPlane.svelte`, a draggable coordinate plane, and `Quiz.svelte`; the calculus chapter drives `RingUnroll.svelte` — concentric rings unrolled into strips under `y = 2πr` — and `AreaFunction.svelte`, whose readouts are computed from closed forms so the prose can quote their numbers). Demo logic belongs in `src/lib/components`, narration in the note.
- The vault is wired as the `obsidian` MCP server (project config `.pi/mcp.json`, vault id `blog`; `obsidian-mcp` reads/writes the markdown files directly — the Obsidian app need not run). Use `mcp__obsidian__*` tools to read/write/search vault notes. Notes with `draft: true` frontmatter stay in the vault but are **skipped** by `content:sync` (no route) — correct for journal/agent notes.
- Section landing pages (`/ai`, `/css`, `/aws`, `/dev`, `/linear-algebra`, `/calculus`) are table-of-contents documents built with `#lib/components/SectionToc.svelte`; every list except CSS comes from the generated `toc.ts` (CSS tutorials are handwritten and interactive). A multi-chapter section may add a chapter roadmap under its TOC (`linear-algebra/+page.svelte`). Its **row order is the published chapter numbering**: never keep a planned topic as a row when it will not become its own article (the folded-in 「点积与对偶」 row used to leave row 08 unclickable while shifting every later number one ahead of the articles' 「第 N 章」). Finished rows store their route and link with `resolve(...resolveArgs(route))` — no boolean flag to forget; planned rows carry no route and stay plain text (a future path cannot go through `resolve()` yet). An e2e test asserts the roadmap's links equal the generated TOC's, so the two lists cannot drift apart. Planned rows are legal only where every row will become its own article — `calculus/+page.svelte` mirrors all 16 chapters of the source series with their original chapter numbers, so row N stays 「第 N 章」 as chapters ship.
- Multi-chapter articles end with a three-line footer in the vault note: `- 原视频：…`, `- 下一章：[标题](next.md)（English title）`, `- 上一章：[标题](prev.md) ｜ 系列首页：终端里 cd linear-algebra`. The finale omits the 下一章 line. Teaser prose may _describe_ the next chapter but must not carry its own link — the footer owns navigation, so one e2e test can walk the whole chain by clicking 下一章 (it fails loudly when a chapter is published without a forward link).
- Article pages reuse `#lib/components/DocProse.svelte` for prose styling; reuse instead of duplicating typography wrappers. Section route layouts (`ai`/`t2i`/`css`/`aws`/`dev`/`linear-algebra`/`calculus`) wrap articles in `DocProse` but pass the section landing (TOC) through unwrapped — keep that split.
- Math-heavy prose: keep every inline formula short enough to wrap inside a narrow (390px) document pane — one long unbreakable MathML span pushes the pane into horizontal scroll (the e2e suite asserts `doc-scroll` never overflows). Diagram components cap their own width (`.plane { max-width: 32rem }`) so a square plane reads as a diagram, not a hero.
- Wide markdown tables wrap in `<TableScroll>` (import from `#lib/components/TableScroll.svelte` at the top of the vault note): it scrolls horizontally inside its own box on narrow screens with the first column pinned, so `doc-scroll` never overflows. The t2i model table uses it.
- Article chrome styles live in DocProse, not pages: inline code pills use `--code-bg` and must keep clearing typography's fake backticks (`code::before/::after { content: none }`); the plugin-generated `nav.toc` (from `::toc`) is styled as the paper TOC (no card; heading injected via `::before`).
- The page index is generated at build time as `/sitemap.xml` (`src/routes/sitemap.xml/+server.ts` derives every route from the `+page.{svelte,svx}` files, so it never drifts). README must not enumerate sections/articles — it goes stale; point to the sitemap instead.

## Styling Guidelines

- Tailwind CSS is available globally through `src/app.css`.
- Prefer Tailwind utility classes for layout and spacing when that matches nearby code.
- Use component-scoped `<style>` blocks for component-specific behavior or selectors that are clearer in CSS.
- Use `style lang="postcss"` when applying Tailwind utilities inside component CSS with `@apply`.
- Reuse existing CSS custom properties from `src/app.css` for theme colors and shared values where appropriate.
- Current visual direction is terminal-themed documentation UI (dark shell + mono-forward accents). Preserve this direction unless requested otherwise.

## Testing Guidelines

- Unit tests match `src/**/*.{test,spec}.{js,ts}` plus build-tooling specs next to the script they cover (`scripts/**/*.test.ts`).
- End-to-end tests live in `e2e`.
- Playwright starts `npm run build && npm run preview` on port `4173`.
- Add or update tests when changing behavior, route output, navigation, or reusable components.
- For content-only changes, `npm run check` and `npm run lint` are usually sufficient unless the content affects routing or build output.

## Deployment Notes

- Static builds output to `build/`.
- GitHub Pages deployment is configured in `.github/workflows/gh-deploy.yml`.
- The deploy workflow sets `BASE_PATH` to `/${{ github.event.repository.name }}` (consumed in `vite.config.ts`). Avoid hard-coded root-relative internal links; use SvelteKit helpers such as `$app/paths` `resolve`.
- The adapter is configured with `fallback: '404.html'` and strict static output. Broken prerendered routes should be treated as build failures.

## Agent Workflow

- Start by reading the relevant source and config files that are not ignored by `.gitignore`.
- Use `rg` or `rg --files` for searches so ignored files stay out of scope by default.
- Check `git status --short` before editing and do not revert unrelated user changes.
- **Server hygiene: a server you start is yours to stop.** Probe on a scratch port (`npm run dev -- --port 5199`, `vite preview --port 4199`) instead of the defaults, because 5173/4173 belong to the developer's own session. Kill only what you started — record the PID and kill that; never a blanket `pkill -f "vite dev"`, which silently steals the developer's server. Before finishing, assert both ports are free: `lsof -nP -iTCP:5173 -sTCP:LISTEN` and the same for `:4173`. A backgrounded server is reparented to init, so it survives your session invisible and vite's single-instance guard then blocks their `npm run dev` with "Found another Vite dev process … (PID …)".
- Do not run `npm ci` while a dev server may be running: it wipes `node_modules` under the live process, and the next start serves stale optimized deps (`504 Outdated Optimize Dep` — symptom: the xterm pane stays blank with only a console error). Stop running servers (with permission) or use `npm install` instead.
- **No auto-commit.** This project never commits by itself: after an implementation is finished, run the `review` skill (diff audit + validation gates) and let the user pick one of `COMMIT` / `RELEASE` / `HOLD`. Commit, push or release only after that explicit choice.
- **Pre-commit gate (mandatory):** `npm run lint` AND `npm run check` must both pass before any commit; add `npm run test:e2e` for UI/terminal/routing changes. If Prettier flags files, run `npm run format` first, then re-check. Never commit over a red gate — a lint-red `Breadcrumb.svelte` already slipped into history once (the new `svelte/no-navigation-without-resolve` requires a literal `resolve()` in every `href`/`goto`, and `no-undef` ignores `app.d.ts` globals in `.svelte` files).
- Prefer targeted edits over whole-file rewrites.
- Keep generated artifacts out of commits unless the user explicitly asks for them.
- After edits, report the files changed and the validation commands run. If a command was not run, state why.

## Regression Checklist for Agents

Before finishing UI/layout work, verify all of the following still hold:

- Exactly one terminal window at app-frame level (`src/routes/+layout.svelte`): dots + title + path indicator, rounded corners, clipped content, subtle depth cues.
- The xterm terminal mounts exactly once (global layout bottom block) and persists across routes and hide/show toggles; no page renders a terminal of its own.
- The terminal starts hidden (`collapsed`); `aria-pressed` on the footer toggle reflects state; status bar shows env info + ✕ close.
- The document pane renders the current route (full width when the terminal is hidden); home shows the welcome + TOC.
- Navigation works both ways: doc links (with terminal echo) and terminal `open` (no echo, `goto()`).
- `.app { padding-inline }` is the single inline inset for every row of the shell (header, update banner, window, footer) — rows must not carry their own horizontal margin, or one strip ends up flush against the viewport edge (the theme switcher and the repository badge both did). An e2e test asserts header / window / badge share the same left-right edges.
- `.agent-terminal` keeps `overflow: hidden` (xterm overflow intercepts clicks on the doc pane — covered by the e2e TOC-click test).
- Internal navigation still passes lint rules and works with the GitHub Pages base path.
- The theme control has **no capsule** (no border/panel background, no disc behind a selection). Its button is a **3rem hit box holding a 2rem glyph**, deliberately mirroring `RotatableAvatar`'s `h-12 w-12` wrapper around the `h-8 w-8` picture: that keeps the ink exactly 8px off both header edges (an e2e test measures the avatar's left inset against the mark's right inset — shrinking the button to the glyph size pulls the mark flush with the right edge while the avatar stays inset, which is the asymmetry this prevents). The focus ring uses `outline-offset: -0.5rem` so it wraps the glyph, not the hit box. Affordances are a `currentColor` shift on hover plus a `:active` `scale(0.92)` dip (disabled under `prefers-reduced-motion`) — **no rotation**: the mark must not hint that it will spin. Do not re-add a pill around it.
- Run `npm run lint`, `npm run check`, and `npm run test:e2e` for layout/navigation changes.

## Repo Agent Skills

Reusable workflows live in `.agents/skills/` (pi discovers them automatically; force with `/skill:<name>`):

- `review` — end-of-implementation gate: diff audit, validation gates, then the three-way decision (commit only / commit + release / hold). No auto-commit anywhere else.
- `release` — publishes from an already-committed, clean tree: `make release [BUMP=…]` (pre-flight incl. the `BASE_PATH` deploy-shape build + engine check, native `npm version` bump + tag + push), Actions monitoring and failure triage. It never reviews or commits feature code.
- `visual-check` — build → preview → Playwright probe (`.agents/skills/visual-check/scripts/shot.mjs`) → screenshot → cleanup loop, plus the known visual failure classes to assert.
- `content-update` — Obsidian vault edit → `npm run content:sync` → diff review → scaled validation → commit.
- `notes` — record/search project knowledge in the vault through the `obsidian` MCP server (journal/decisions/research notes with `draft: true`).
- `dependabot` — audit/merge dependabot dep-update PRs: staleness + conflict checks, changelog/breaking analysis, full-gate verification, adaptation refactors, and vault reports for severe incompatibilities.

## SvelteKit 3 / Svelte 5 Gotchas (learned the hard way)

- `resolve()` is strictly generic in kit 3.x (reproduced on 3.4.1): its parameter is one tuple **per route** (`ResolveArgs<T>` is distributive), so an argument whose static type is the whole `Path` union matches none of them — TypeScript only accepted it while the relation check was giving up on union size, so adding one more article made every dynamic link fail `npm run check`. Cast runtime-built strings to the route union _and_ spread them through `resolveArgs()` (`#lib/routes.ts`): `href={resolve(...resolveArgs(item.path))}`. Spreading keeps a literal `resolve()` inside every `href`/`goto`, which `svelte/no-navigation-without-resolve` demands (an imported wrapper fails the rule). The generated `AppTypes.Path` is a _callable_, so use `ReturnType<…>` (not the alias directly) for the string union.
- `$app/paths` `base` is not in the public types, and at runtime it is a **relative URL during prerendering** (`./`, `../`). The stable base in every context is the `__SVELTEKIT_PATHS_BASE__` compile constant (declared in `src/app.d.ts`). Remember the payload `base` is also relative, while `page.url.pathname` **keeps** the base prefix — strip it with `__SVELTEKIT_PATHS_BASE__` when comparing paths.
- Kit 3 ignores `svelte.config.js` — svelte/adapter/mdsvex config lives in the `sveltekit(...)` plugin in `vite.config.ts`. `#lib` is wired through the `imports` field in `package.json` (explicit file extensions required).
- Svelte 5 compiler/lint rules that bite: `:global()` accepts exactly one selector (use `:is(...)` for alternatives); `transition:` on a _component_ is an error (wrap the element or drop the transition); `$derived` rejects block-function form (use a helper + expression); use `onxxx={}` event attributes (`on:xxx` is deprecated); a non-interactive `role` on `<button>` is a lint violation (use `<div role=…>` for non-interactive widgets).
- Svelte 5.62 deprecates `class:` directives (use `class={['base', { cond }]}` or `class={{ cond }}`) and `{@const}` in runes mode (use declaration tags `{const x = $derived(expr)}`); `npm run check` must stay at **0 warnings** — a new deprecation warning is a gate failure, not noise.
- JSDoc `@type` casts don't work in `.ts` files (module syntax); use explicit `satisfies`/`as`.
- `prettier-plugin-svelte` **4.2+ puts element content on its own lines** instead of hugging `>` / `</` (Svelte 5 strips leading and trailing element whitespace anyway). Bumping it turns `npm run lint` red until `npm run format` runs once; the reflow is render-neutral — proven by diffing every prerendered page's body markup before vs after (`build/**/*.html`, head stripped).
- Runes modules (`*.svelte.ts`): module-level `$state` that gets _reassigned_ cannot be `export`ed, and `$derived` cannot be exported either (build error) — expose both through getter functions (reads stay reactive). Module-level `$effect` is rejected at runtime (`effect_orphan`) — do side effects explicitly (a function called from the setter + an event listener).
- The theme module (`src/lib/theme.svelte.ts`) owns `light`/`dark`/`auto`: `.dark` class on `<html>` (inline script in `app.html` prevents FOUC), tokens in `src/app.css` (`:root` = light, `.dark` overrides), Tailwind `dark:` variant via `@custom-variant dark (&:where(.dark, .dark *))`.
- The theme picker's glyph is a **blocky taiji generated from an 8-module grid** (`src/lib/theme-mark.ts`, geometry asserted by `theme-mark.test.ts`): light shows the yang (white) lobe, dark the yin (black) lobe, auto both. **Every painted lobe keeps the seed sown in it** (`seedsFor()` in Header picks the eyes whose host lobe is visible — a lone half without its dot reads as an anonymous blob), each eye sits one module deeper than the bulb's head (rows 2 and 5) so it leans to the middle, each lobe stays one connected piece, and every silhouette keeps a `currentColor` hairline — flat black on dark and flat white on light are otherwise invisible.
- xterm re-paint on theme switch: xterm 6's DOM renderer bakes colors into a `<style>` element at init, so it never reacts to `options.theme` changes by itself — the terminal listens for `blog:theme-change` (dispatched by the theme module) and calls `term.options.theme = …` + `term.refresh(0, term.rows - 1)` to rebuild every row. Don't `export let theme = $state(...)` — the docs' universal-reactivity pattern trips on build/SSR.

## xterm Invariants (`InteractiveTerminal.svelte`)

- Cell size is measured from a text span's width **divided by its character-run length** (xterm packs a whole same-style run into one span — a span is a run, not a cell), with `.xterm-char-measure-element` as the fallback source.
- Input is rendered with append + erase/DCH primitives (shell-`read` style). Never rewrite the whole input line per keystroke — on wrapped lines it corrupts the buffer and balloons history. Input is capped at one display row.
- The cursor cell renders as a _space_ in DOM `textContent` — don't treat it as phantom content.
- The grid must re-fit on host resize: `ResizeObserver` plus a settle loop after `document.fonts.ready` (async fonts change cell size without changing the host box). Keep the terminal host `overflow: hidden`.
- Programmatic writes pin late: `term.write()` parses asynchronously, so `scrollToBottom()`/`refresh()` called synchronously after a write act on the pre-parse buffer — with a pane shorter than the written content the viewport strands above the new lines (prompt / echoed commands invisible; only real keystrokes rescued it). Flag writes (`pinAfterParse`) and pin from the `onWriteParsed` hook.
- Terminal intro/hint copy keeps every line ≤ ~40 chars: a font-settle refit can narrow the grid, and xterm re-splits already-wrapped lines at the hard column edge (mid-word); `wrapToCols()` word-wraps wider grids but cannot undo later narrowing.
- Light terminal paper is a trio that must stay in sync: `--term-bg` (app.css) == `xtermPalettes.light.background` (theme.svelte.ts), also painted under `.agent-terminal` and the xterm viewport to kill pre-paint white flash.

## Release-Detection Contract (stale-tab "500" defense)

A GitHub Pages deploy replaces the hashed `_app/immutable` chunks; tabs opened before it crash on client-side navigation once their route chunks vanish (users saw errors clicking articles after a release). Three layers defend against this — keep all three:

- **Detection** (`vite.config.ts`): `version.name = buildSha()` (deterministic git sha so CI re-runs never false-positive) + `version.pollInterval: 60_000`. Kit polls `_app/version.json` and also checks on tab-focus and via response headers, flipping `updated.current`.
- **Reaction** (`+layout.svelte`): reads `updated` from `$app/state`; a banner offers reload, and the official `beforeNavigate` recipe reroutes every soft navigation through `location.href` once a new build is known. Never downgrade to store imports — `$app/stores` was removed in kit 3.
- **Recovery** (`src/hooks.client.ts`): dynamic-import failures trigger exactly one `location.reload()` per path (sessionStorage guard) so races that beat polling still self-heal; import for typing comes from `@sveltejs/kit/hooks` (`HandleClientError` is not on the root export).

Gotcha: `$app/env` `version` equals the configured version name — the status bar renders it via `versionLabel()` (sha → short sha, timestamp fallback). Do not assume it is numeric.

Testing this needs a **preview** build (polling and `updated.check()` are hard-disabled in DEV): temporarily lower `pollInterval`, mutate `.svelte-kit/output/client/_app/version.json` (the file `vite preview` serves — NOT `build/`), wait one poll interval.

## E2E Locator Patterns

- `getByRole('link', { name })` matches _substring_ names and can match several nodes — disambiguate with `.first()` or `filter({ hasText })`.
- `Quiz.svelte` option buttons carry a letter prefix in their accessible name (`A 6`), so never pass `exact: true` to `getByRole('button', { name })` for an option.
- A keyed `fade` (140ms) leaves the outgoing route in the DOM after navigation — filter, don't assume single-match.
- Wait for the terminal content (`.terminal-host .xterm-rows > div`) before any terminal interaction; type speed ~10ms.
- Hover/focus affordances: assert with `toHaveCSS` / computed style, not screenshots.
- Reach `.md` article routes by **clicking**, never `page.goto('/x.md')`: `vite preview` derives the
  response `content-type` from the request pathname, so prerendered `x.md.html` is served as
  `text/markdown` and Chromium shows HTML source instead of the page (kit bug; upstream PR
  sveltejs/kit#17946). Production (GitHub Pages) serves those URLs correctly as `text/html`.
- Test timeout is 20s (`playwright.config.ts`).
