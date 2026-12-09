import { describe, expect, it } from 'vitest';
import { withTocDirective } from './toc-directive.ts';

const countDirectives = (body: string) => body.match(/^::toc(?:\([^)]*\))?[ \t]*$/gm)?.length ?? 0;

describe('withTocDirective', () => {
	it('puts the directive right after the H1, before any prose', () => {
		const body = '# 标题\n\n正文第一段。\n';
		expect(withTocDirective(body)).toBe('# 标题\n::toc(min_depth=2)\n\n正文第一段。\n');
		expect(countDirectives(withTocDirective(body))).toBe(1);
	});

	it('never adds a second one when the note already asks for a TOC', () => {
		const body = '# 标题\n::toc(min_depth=2)\n\n正文。\n';
		const once = withTocDirective(body);
		expect(once).toBe(body);
		// and running the sync twice must not accumulate either
		expect(withTocDirective(once)).toBe(body);
		expect(countDirectives(withTocDirective(withTocDirective(body)))).toBe(1);
	});

	it('respects a hand-written min_depth instead of overriding it', () => {
		const body = '# 标题\n::toc(min_depth=3)\n\n正文。\n';
		expect(withTocDirective(body)).toBe(body);
	});

	it('recognises a bare directive with no options', () => {
		const body = '# 标题\n::toc\n\n正文。\n';
		expect(withTocDirective(body)).toBe(body);
	});

	it('leaves a body without an H1 alone (nothing to anchor the TOC to)', () => {
		const body = '只有一段话，没有标题。\n';
		expect(withTocDirective(body)).toBe(body);
	});

	it('does not mistake a directive-looking line inside prose for the real thing', () => {
		// the guard is line-anchored, so an inline mention must not suppress the insertion
		const body = '# 标题\n\n正文里提到 ::toc(min_depth=2) 这个写法。\n';
		expect(countDirectives(withTocDirective(body))).toBe(1);
	});
});
