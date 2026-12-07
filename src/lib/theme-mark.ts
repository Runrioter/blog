/**
 * Blocky taiji (yin-yang) mark for the theme picker, in the same visual language as the Pi
 * logo: one square module snapped to a small grid, right angles only, flat fills, no curves
 * or gradients.
 *
 * Eight modules across. The two-stage corner stair reads as a disc; the S is a stepped
 * boundary whose last dark column runs 3-4-5-3-3-1-2-3, so it bulges right through the upper
 * rows and left through the lower ones. Both lobes are exact 180° rotations of each other
 * (26 modules apiece) and each is a single connected piece, because light mode shows only the
 * yang half and dark mode only the yin half.
 *
 * The two fish eyes are one-module squares set a full module deeper than a first guess would
 * put them (rows 2 and 5), so each sits nearer the middle of the mark, in the fat of its bulb.
 * They are drawn whenever their host lobe is — the yin seed inside the white half and the yang
 * seed inside the black half are what keep a lone half reading as taiji rather than a blob.
 * Every cell snaps to the grid; nothing is eyeballed.
 */
const GRID = [
	'  ##oo  ',
	' ####oo ',
	'######oo',
	'####oooo',
	'####oooo',
	'##oooooo',
	' ##oooo ',
	'  ##oo  '
] as const;

/** Fish eyes as [row, col]: each sits fully inside the opposite lobe. */
const EYES = [
	{ row: 2, col: 2, side: 'yang' as const },
	{ row: 5, col: 5, side: 'yin' as const }
];

export const TAIJI_GRID: readonly string[] = GRID;

const UNIT = 6; // user units per module → viewBox is 48×48
const ROWS = GRID.length;
const COLS = GRID[0].length;

export type TaijiSide = 'yin' | 'yang';

function cellAt(row: number, col: number): TaijiSide | null {
	const ch = GRID[row][col];
	return ch === '#' ? 'yin' : ch === 'o' ? 'yang' : null;
}

/** Modules of one lobe as [row, col] pairs — exported for the geometry tests. */
export function lobeCells(side: TaijiSide): Array<[number, number]> {
	const out: Array<[number, number]> = [];
	for (let r = 0; r < ROWS; r++) {
		for (let c = 0; c < COLS; c++) if (cellAt(r, c) === side) out.push([r, c]);
	}
	return out;
}

/** What colour surrounds an eye cell: its host lobe. */
export function eyeHost(eye: (typeof EYES)[number]): TaijiSide {
	return cellAt(eye.row, eye.col) ?? 'yin';
}

/** Fill geometry: one orthogonal sub-path per horizontal run of modules. */
function fillPath(cells: Array<[number, number]>): string {
	const byRow = new Map<number, Set<number>>();
	for (const [r, c] of cells) {
		if (!byRow.has(r)) byRow.set(r, new Set());
		byRow.get(r)!.add(c);
	}
	let d = '';
	for (const r of [...byRow.keys()].sort((a, b) => a - b)) {
		const cols = byRow.get(r)!;
		let c = 0;
		while (c < COLS) {
			if (!cols.has(c)) {
				c++;
				continue;
			}
			let w = 0;
			while (cols.has(c + w)) w++;
			d += `M${c * UNIT} ${r * UNIT}h${w * UNIT}v${UNIT}h${-w * UNIT}z`;
			c += w;
		}
	}
	return d;
}

type Edge = [number, number, number, number];
const DIRS = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1]
] as const;

const point = (x: number, y: number): string => `${x},${y}`;
const from = (e: Edge): string => point(e[0], e[1]);
const to = (e: Edge): string => point(e[2], e[3]);
const edgeKey = (e: Edge): string => `${from(e)}>${to(e)}`;

function dirOf(e: Edge): number {
	const dx = Math.sign(e[2] - e[0]);
	const dy = Math.sign(e[3] - e[1]);
	return DIRS.findIndex(([x, y]) => x === dx && y === dy);
}

/** How far `next` turns right from `prev`: 0 straight, 1 right, 2 back, 3 left. */
function turn(prev: Edge, next: Edge): number {
	return (dirOf(next) - dirOf(prev) + 4) % 4;
}

/**
 * Silhouette geometry: the union outline, so strokes trace the shape instead of every module
 * seam. Each module contributes four directed edges; an edge shared by two modules of the same
 * side appears in both directions and cancels out. Surviving edges are chained into closed
 * loops, preferring to go straight at pinch vertices.
 */
function outlinePath(cells: Array<[number, number]>): string {
	const edges = new Map<string, Edge>();
	for (const [r, c] of cells) {
		const x = c * UNIT;
		const y = r * UNIT;
		const ring: Edge[] = [
			[x, y, x + UNIT, y],
			[x + UNIT, y, x + UNIT, y + UNIT],
			[x + UNIT, y + UNIT, x, y + UNIT],
			[x, y + UNIT, x, y]
		];
		for (const e of ring) {
			const back: Edge = [e[2], e[3], e[0], e[1]];
			if (edges.delete(edgeKey(back))) continue; // shared edge → interior
			edges.set(edgeKey(e), e);
		}
	}

	const outgoing = new Map<string, Edge[]>();
	for (const e of edges.values()) {
		const k = from(e);
		if (!outgoing.has(k)) outgoing.set(k, []);
		outgoing.get(k)!.push(e);
	}

	const used = new Set<string>();
	let d = '';
	for (const start of edges.values()) {
		if (used.has(edgeKey(start))) continue;
		const pts: Array<[number, number]> = [];
		let cur: Edge | undefined = start;
		while (cur && !used.has(edgeKey(cur))) {
			if (pts.length > edges.size) throw new Error('taiji outline: runaway boundary trace');
			used.add(edgeKey(cur));
			pts.push([cur[0], cur[1]]);
			const prev: Edge = cur;
			const rest: Edge[] = (outgoing.get(to(prev)) ?? []).filter((e) => !used.has(edgeKey(e)));
			cur = rest.length
				? rest.reduce((best, e) => (turn(prev, e) < turn(prev, best) ? e : best))
				: undefined;
		}
		d += `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
	}
	if (used.size !== edges.size) throw new Error('taiji outline: some boundary edges were skipped');
	return d;
}

/** One module as a square sub-path (the fish eyes). */
function modulePath(row: number, col: number): string {
	const x = col * UNIT;
	const y = row * UNIT;
	return `M${x} ${y}h${UNIT}v${UNIT}h${-UNIT}z`;
}

const yinCells = lobeCells('yin');
const yangCells = lobeCells('yang');

export const taiji = {
	viewBox: `0 0 ${COLS * UNIT} ${ROWS * UNIT}`,
	/** Yin (black) lobe — the mark shown while dark mode is on. */
	yin: { fill: fillPath(yinCells), outline: outlinePath(yinCells) },
	/** Yang (white) lobe — the mark shown while light mode is on. */
	yang: { fill: fillPath(yangCells), outline: outlinePath(yangCells) },
	/** Dots painted over the combined mark, each in its host lobe's opposite colour. */
	eyes: EYES.map((eye) => ({ ...eye, d: modulePath(eye.row, eye.col) }))
};

export type TaijiMark = typeof taiji;
