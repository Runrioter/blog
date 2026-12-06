/**
 * Code-aware segmenting for the vault preprocessor (used by `scripts/sync-content.ts`).
 *
 * The vault is authored in Obsidian, so `[[Something]]` means a wikilink — but this blog
 * documents real code, and real code contains that exact sequence: SvelteKit's optional
 * rest params are `[[...name]]`, and a TypeScript template-literal type such as
 * `` `${string}[[...${infer P}]]` `` is only worth reading when written verbatim.
 * Rewriting those into links made `content:sync` fail, so every vault rewrite now runs on
 * prose only — the article keeps the real syntax instead of working around the editor.
 *
 * Rules (deliberately smaller than CommonMark, enough for authoring notes):
 *   - fenced blocks (``` or ~~~) are code; the closing run needs the same fence char and
 *     at least the same length; an unclosed fence makes the rest of the document code;
 *   - an inline code span is a backtick run closed by an equal-length run **on the same
 *     line**; multi-line spans are not supported — a stray backtick leaves its wikilinks
 *     unlinked (visible in review) instead of corrupting the output;
 *   - `mapOutsideFences` only skips fenced lines, which is what the block-level callout
 *     pass needs (`> [!kind]` is matched at line start).
 */

export type Segment = {
	text: string;
	/** true when the text sits inside a fenced block or an inline code span */
	code: boolean;
};

const FENCE_OPEN = /^[ \t]{0,3}(`{3,}|~{3,})/;
const isFenceClose = (line: string, fence: { char: string; length: number }): boolean =>
	new RegExp(`^[ \\t]{0,3}${fence.char}{${fence.length},}[ \\t]*$`).test(line);

/** Split a single non-fenced line into prose and inline-code segments. */
function splitInlineCode(line: string): Segment[] {
	const out: Segment[] = [];
	let plain = '';
	let i = 0;
	while (i < line.length) {
		if (line[i] === '`') {
			let end = i;
			while (line[end] === '`') end += 1;
			const length = end - i;
			let close = -1;
			for (let j = end; close < 0 && j < line.length;) {
				if (line[j] !== '`') {
					j += 1;
					continue;
				}
				let runEnd = j;
				while (line[runEnd] === '`') runEnd += 1;
				if (runEnd - j === length) close = j;
				j = runEnd;
			}
			if (close >= 0) {
				if (plain) out.push({ text: plain, code: false });
				out.push({ text: line.slice(i, close + length), code: true });
				plain = '';
				i = close + length;
				continue;
			}
		}
		plain += line[i];
		i += 1;
	}
	if (plain) out.push({ text: plain, code: false });
	return out;
}

/**
 * Break a document into prose / code segments. One segment per inline run, and joining
 * every segment with `\n`… reproduced exactly: `segments.map(s => s.text).join('')`
 * equals the source because line breaks are folded onto the last segment of each line.
 */
export function segmentMarkdown(source: string): Segment[] {
	const lines = source.split('\n');
	const out: Segment[] = [];
	let fence: { char: string; length: number } | undefined;

	lines.forEach((line, index) => {
		const newline = index === lines.length - 1 ? '' : '\n';
		const open = FENCE_OPEN.exec(line);
		if (fence) {
			out.push({ text: line + newline, code: true });
			if (isFenceClose(line, fence)) fence = undefined;
			return;
		}
		if (open) {
			fence = { char: open[1][0], length: open[1].length };
			out.push({ text: line + newline, code: true });
			return;
		}
		const segments = splitInlineCode(line);
		if (!segments.length) {
			out.push({ text: newline, code: false });
			return;
		}
		segments.forEach((segment, position) =>
			out.push({
				text: position === segments.length - 1 ? segment.text + newline : segment.text,
				code: segment.code
			})
		);
	});

	return out;
}

/**
 * `String.replace`'s own callback type, reused so callers can declare exactly the
 * parameters they need (`(...args: any[])` stays inside TypeScript's lib.d.ts instead of
 * being re-exported as our own `any`).
 */
type ReplaceCallback = Extract<Parameters<string['replace']>[1], (...args: never[]) => unknown>;

/**
 * `String.replace` restricted to prose: anything inside a fenced block or an inline code
 * span is copied through byte for byte. `pattern` must carry the `g` flag.
 */
export function replaceOutsideCode(
	source: string,
	pattern: RegExp,
	replacer: ReplaceCallback
): string {
	if (!pattern.global) throw new Error('replaceOutsideCode needs a /g pattern');
	return segmentMarkdown(source)
		.map((segment) =>
			segment.code
				? segment.text
				: segment.text.replace(new RegExp(pattern.source, pattern.flags), replacer)
		)
		.join('');
}

/** Apply `fn` to every run of non-fenced lines (block-level passes, e.g. callouts). */
export function mapOutsideFences(source: string, fn: (prose: string) => string): string {
	const out: string[] = [];
	let prose: string[] = [];
	let fence: { char: string; length: number } | undefined;
	const flush = () => {
		if (prose.length) out.push(fn(prose.join('\n')));
		prose = [];
	};
	for (const line of source.split('\n')) {
		const open = FENCE_OPEN.exec(line);
		if (fence) {
			out.push(line);
			if (isFenceClose(line, fence)) fence = undefined;
			continue;
		}
		if (open) {
			flush();
			fence = { char: open[1][0], length: open[1].length };
			out.push(line);
			continue;
		}
		prose.push(line);
	}
	flush();
	return out.join('\n');
}
