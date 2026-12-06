import { describe, expect, it } from 'vitest';
import { mapOutsideFences, replaceOutsideCode, segmentMarkdown } from './markdown-code.ts';

const WIKILINK = /(!?)\[\[(?:[^]|(?!\]\)).)+?\]\]/g;
const link = (whole: string) => (whole.includes('!') ? whole : `[${whole.slice(2, -2)}](x)`);

describe('segmentMarkdown', () => {
	const doc = [
		'prose [[mdsvex]] here',
		'```ts',
		'\tS extends `${string}[[...${infer P}]]` ? P : never;',
		'```',
		'inline `[[literal]]` stays code',
		'~~~',
		'> [!note] inside a tilde fence',
		'~~~',
		'trailing [[pi-packages]]'
	].join('\n');

	it('reproduces the source when joined back', () => {
		expect(
			segmentMarkdown(doc)
				.map((s) => s.text)
				.join('')
		).toBe(doc);
	});

	it('marks fenced lines and inline spans as code', () => {
		const codes = segmentMarkdown(doc)
			.filter((s) => s.code)
			.map((s) => s.text.replace(/\n$/, ''));
		expect(codes).toEqual([
			'```ts',
			'\tS extends `${string}[[...${infer P}]]` ? P : never;',
			'```',
			'`[[literal]]`', // the inline span on the prose line
			'~~~',
			'> [!note] inside a tilde fence',
			'~~~'
		]);
		expect(segmentMarkdown('a `[[x]]` b').map((s) => s.text)).toEqual(['a ', '`[[x]]`', ' b']);
	});

	it('pairs backtick runs by length, so a span may contain a single backtick', () => {
		const segments = segmentMarkdown('a ``code with ` tick`` [[y]]');
		expect(segments.map((s) => `${s.code ? 'C' : 'P'}:${s.text}`)).toEqual([
			'P:a ',
			'C:``code with ` tick``',
			'P: [[y]]'
		]);
	});

	it('treats an unclosed fence as code to end of document', () => {
		const segments = segmentMarkdown('[[a]]\n```\n[[b]]');
		expect(segments.every((s, i) => (i === 0 ? !s.code : s.code))).toBe(true);
	});

	it('needs the same fence char and at least the same length to close', () => {
		const doc2 = ['~~~', '```', 'still code [[x]]', '~~~', '[[out]]'].join('\n');
		expect(replaceOutsideCode(doc2, WIKILINK, link)).toBe(
			['~~~', '```', 'still code [[x]]', '~~~', '[out](x)'].join('\n')
		);
	});
});

describe('replaceOutsideCode', () => {
	it('rewrites prose links and leaves real code alone', () => {
		const source = [
			'see [[mdsvex]] for the parser.',
			'',
			'```ts',
			'type N<S> = S extends `${string}[[...${infer P}]]` ? `(${P})` : never;',
			'```',
			'',
			'the double-bracket form is `[[...name]]`, unlike [[pi-packages]].'
		].join('\n');
		expect(replaceOutsideCode(source, WIKILINK, link)).toBe(
			[
				'see [mdsvex](x) for the parser.',
				'',
				'```ts',
				'type N<S> = S extends `${string}[[...${infer P}]]` ? `(${P})` : never;',
				'```',
				'',
				'the double-bracket form is `[[...name]]`, unlike [pi-packages](x).'
			].join('\n')
		);
	});

	it('rejects non-global patterns instead of silently matching once', () => {
		expect(() => replaceOutsideCode('a [[b]]', /\[\[(.+?)\]\]/, (w) => w)).toThrow(/\/g/);
	});
});

describe('mapOutsideFences', () => {
	it('leaves callout look-alikes inside fences untouched', () => {
		const source = ['> [!tip] real', '', '```md', '> [!tip] example', '```'].join('\n');
		expect(mapOutsideFences(source, (prose) => prose.replace('> [!tip]', ':::tip'))).toBe(
			[':::tip real', '', '```md', '> [!tip] example', '```'].join('\n')
		);
	});
});
