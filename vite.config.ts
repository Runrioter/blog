import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import type { Config } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { mdsvex } from 'mdsvex';
import { temml_math } from 'mdsvex/math';
import temml from 'temml';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { anchors } from '@mdsvex/plugin-anchors';
import { callouts } from '@mdsvex/plugin-callouts';
import { code_blocks } from '@mdsvex/plugin-code-blocks';
import { emoji } from '@mdsvex/plugin-emoji';
import { link_check } from '@mdsvex/plugin-link-check';
import { toc } from '@mdsvex/plugin-toc';
import tailwindcss from '@tailwindcss/vite';
// import attributes keep vite 8's native config loader happy (no warning)
import pkg from './package.json' with { type: 'json' };

/**
 * The shipped release version = the latest `v*` git tag (the deployment is
 * tag-driven; package.json's version stays at the npm initial value). Falls
 * back to package.json when there is no tag (fresh clone) or no git.
 */
function appVersion(): string {
	try {
		const tag = execSync('git describe --tags --abbrev=0 --match "v*"', {
			stdio: ['ignore', 'pipe', 'ignore']
		})
			.toString()
			.trim()
			.replace(/^v/, '');
		return tag || pkg.version;
	} catch {
		return pkg.version;
	}
}

/** Deterministic app-version name: the built commit (CI re-runs of the same
 *  commit must not trigger everyone's "new version" banner). Undefined when
 *  git is unavailable, falling back to kit's build-time default. */
function buildSha(): string | undefined {
	try {
		return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
			.toString()
			.trim();
	} catch {
		return undefined;
	}
}

/**
 * A self-rendering mdsvex language that emits its code escaped and verbatim
 * (an HtmlHighlighter). Used for `text`/`plaintext` fences: twinkleplop ships
 * no plain-text grammar, so an unregistered `text` fence warns once per
 * compile and file while already rendering plain. Braces need no escaping
 * here — mdsvex escapes highlighter output before it reaches the component.
 * The shell mirrors what twinkleplop itself emits (`pre.twinkleplop > code`),
 * so plain fences keep the exact typography of highlighted ones — without the
 * wrapper the code would collapse into inline text flow.
 */
function plain_language(code: string): string {
	const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	return `<pre class="twinkleplop language-text" data-language="text"><code>${escaped}</code></pre>`;
}

/**
 * SvelteKit 3 reads configuration from the `sveltekit(...)` plugin —
 * `svelte.config.js` is no longer used.
 */
const kitConfig: Config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: [vitePreprocess()],
	// SvelteKit 3: `adapter`/`paths`/`prerender` are top-level, no `kit` namespace.
	adapter: adapter({
		pages: 'build',
		assets: 'build',
		fallback: '404.html',
		precompress: false,
		strict: true
	}),
	paths: {
		// BASE_PATH is set to `/<repo-name>` by the GitHub Pages deployment workflow.
		base: process.argv.includes('dev')
			? ''
			: ((process.env.BASE_PATH as '' | `/${string}` | undefined) ?? '')
	},
	prerender: {
		handleHttpError: ({ message }) => {
			throw new Error(message);
		}
	},
	// Upgrade detection for readers with the site open across a deploy: kit
	// polls _app/version.json (plus tab-focus and response-header checks),
	// sets `updated.current`, and the layout reacts (see +layout.svelte).
	version: {
		name: buildSha(),
		pollInterval: 60_000
	},
	extensions: ['.svelte', '.svx']
};

export default defineConfig({
	// mdsvex 1.x is a vite plugin (no longer a preprocessor group); its
	// built-in heading_ids (github-style slugs via @mdsvex/parse heading_slug,
	// matching scripts/heading-slug.js) replaces the old rehype plugin API so
	// anchors stay stable.
	// First-party plugins (each ships its own stylesheet unless noted):
	//  - callouts: `:::kind` container directives → static .callout blocks
	//    (the vault's `> [!kind]` syntax is translated by sync-content.ts)
	//  - toc: `::toc` in-document heading list (inserted by sync-content.ts);
	//    the .toc styles live in DocProse.svelte
	//  - code_blocks: fenced code gets a copy button, title, caption
	//  - link_check: build-time warnings for dead #anchors and routes.
	//    Route/article links are file-style URLs (/ai/basics.md, no trailing
	//    slash) and sync-content.ts emits bare-name hrefs ("basics.md") whose
	//    browser base is the section dir, not the +page.svx dir — link_check's
	//    directory-based document model cannot resolve them, so those are
	//    ignored here (sync already guarantees the target note exists via its
	//    byName index); #anchor checks stay on.
	//  - highlight.languages aliases map `make` fences to the bash tokenizer
	//    (the tree-sitter language set has no Makefile grammar) and register
	//    `text`/`plaintext` as self-rendering plain languages, silencing the
	//    per-file "no highlighter for the language text" dev warning
	plugins: [
		tailwindcss(),
		mdsvex({
			heading_ids: true,
			// `$…$` / `$$…$$` become math, rendered to MathML by temml (ships
			// with mdsvex, no client runtime; browsers speak MathML Core).
			math: temml_math(temml),
			highlight: {
				languages: {
					make: 'bash',
					text: plain_language,
					plaintext: plain_language
				}
			},
			links: { routes: 'src/routes' },
			plugins: [
				callouts(),
				toc(),
				code_blocks(),
				// anchors makes each heading with an id a self-link (needs
				// heading_ids, which is on); emoji expands :shortcode: at build
				// time from the built-in gemoji table.
				anchors(),
				emoji(),
				link_check({
					routes: 'src/routes',
					// bare `Name.md` hrefs emitted by content:sync (file-style URLs)
					ignore: (href) => !href.includes('/') && /^[^#?]+\.md(?:[#?].*)?$/.test(href)
				})
			]
		}),
		sveltekit(kitConfig)
	],

	define: {
		// Injected at compile time, like __SVELTEKIT_PATHS_BASE__; declared in
		// src/app.d.ts and known to eslint (see eslint.config.js).
		__APP_VERSION__: JSON.stringify(appVersion())
	},

	test: {
		// app code under src/; build-tooling specs sit next to the script they cover
		include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.test.ts']
	}
});
