import { describe, expect, it } from 'vitest';
import { eyeHost, lobeCells, taiji, TAIJI_GRID } from './theme-mark.ts';

const ROWS = TAIJI_GRID.length;
const COLS = TAIJI_GRID[0].length;
const key = (r: number, c: number): string => `${r},${c}`;
const asSet = (cells: Array<[number, number]>): Set<string> =>
	new Set(cells.map(([r, c]) => key(r, c)));

/** Half-turn of the field: the symmetry a taiji has. */
const spin = (r: number, c: number): [number, number] => [ROWS - 1 - r, COLS - 1 - c];

function connected(cells: Array<[number, number]>): boolean {
	const rest = asSet(cells);
	const start = cells[0];
	const seen = new Set<string>([key(start[0], start[1])]);
	const queue: Array<[number, number]> = [start];
	while (queue.length) {
		const [r, c] = queue.pop()!;
		for (const [dr, dc] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		] as const) {
			const k = key(r + dr, c + dc);
			if (rest.has(k) && !seen.has(k)) {
				seen.add(k);
				queue.push([r + dr, c + dc]);
			}
		}
	}
	return seen.size === cells.length;
}

describe('blocky taiji mark', () => {
	it('splits the disc into two congruent lobes', () => {
		const yin = lobeCells('yin');
		const yang = lobeCells('yang');
		expect(yin.length).toBe(26);
		expect(yin.length).toBe(yang.length);
		const modules = TAIJI_GRID.join('')
			.split('')
			.filter((ch) => ch === '#' || ch === 'o');
		expect(yin.length + yang.length).toBe(modules.length);
	});

	it('makes the two lobes exact half-turns of each other', () => {
		expect(asSet(lobeCells('yin').map(([r, c]) => spin(r, c)))).toEqual(asSet(lobeCells('yang')));
	});

	it('keeps every lobe one connected piece, since a single half is displayed alone', () => {
		for (const side of ['yin', 'yang'] as const) {
			const cells = lobeCells(side);
			expect(connected(cells), `${side} lobe is fragmented`).toBe(true);
			const rows = cells.map(([r]) => r);
			const cols = cells.map(([, c]) => c);
			// a letter P: the stem spans the full height and the bowl is wide
			expect([Math.min(...rows), Math.max(...rows)]).toEqual([0, ROWS - 1]);
			expect(Math.max(...cols) - Math.min(...cols)).toBeGreaterThanOrEqual(5);
		}
	});

	it('puts every fish eye deep inside the opposite lobe', () => {
		expect(taiji.eyes).toHaveLength(2);
		for (const eye of taiji.eyes) {
			const host = eyeHost(eye);
			expect(host).not.toBe(eye.side);
			for (const [dr, dc] of [
				[1, 0],
				[-1, 0],
				[0, 1],
				[0, -1]
			] as const) {
				const ch = TAIJI_GRID[eye.row + dr][eye.col + dc];
				expect(ch === (host === 'yin' ? '#' : 'o'), `eye at ${eye.row},${eye.col} is exposed`).toBe(
					true
				);
			}
		}
		// the two eyes are each other's half-turn, like the lobes
		const spun = new Set(taiji.eyes.map((e) => `${8 - 1 - e.row},${8 - 1 - e.col}`));
		expect(spun).toEqual(new Set(taiji.eyes.map((e) => `${e.row},${e.col}`)));
	});

	it('snaps all geometry to the module grid', () => {
		expect(taiji.viewBox).toBe(`0 0 ${COLS * 6} ${ROWS * 6}`);
		for (const d of [taiji.yin.fill, taiji.yang.fill, taiji.yin.outline, taiji.yang.outline]) {
			const numbers = d.match(/-?\d+(\.\d+)?/g) ?? [];
			expect(numbers.length).toBeGreaterThan(0);
			for (const value of numbers) expect(Math.abs(Number(value)) % 6, `off-grid ${value}`).toBe(0);
		}
	});

	it('traces each lobe as one closed silhouette, not a seam per module', () => {
		const loops = (d: string): number => d.split('M').length - 1;
		expect(loops(taiji.yin.outline)).toBe(1);
		expect(loops(taiji.yang.outline)).toBe(1);
		// fills merge into horizontal runs, outlines stay single loops
		expect(loops(taiji.yin.fill)).toBeGreaterThan(1);
	});

	it('bulges the S right in the upper rows and left in the lower ones', () => {
		const lastDark = TAIJI_GRID.map((row) => row.lastIndexOf('#'));
		expect(lastDark.slice(0, 4)).toEqual([3, 4, 5, 3]);
		expect(lastDark.slice(4)).toEqual([3, 1, 2, 3]);
	});
});
