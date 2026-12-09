/**
 * The in-document table of contents is owned by the sync script, not by the note.
 *
 * `@mdsvex/plugin-toc` renders a `::toc(...)` directive into `<nav class="toc">` in the article body.
 * `generatePage` inserts that directive right after the H1 so every vault note gets a TOC without the
 * author remembering to ask for one.
 *
 * The insertion has to be idempotent: a note that already carries a directive (an author who wants a
 * different `min_depth`, or a note copied from a generated page) must not end up with two — two `::toc`
 * lines render two identical navs, which is exactly the duplicate-TOC bug this guard exists to prevent.
 */

const DIRECTIVE = /^::toc(?:\([^)]*\))?[ \t]*$/m;
const H1 = /^(# [^\n]*\n)/;

/** Add `::toc(min_depth=N)` after the note's H1, unless the note already has a TOC directive. */
export function withTocDirective(body: string, minDepth = 2): string {
	if (DIRECTIVE.test(body)) return body;
	const directive = `::toc(min_depth=${minDepth})\n`;
	return body.replace(H1, `$1${directive}`);
}
