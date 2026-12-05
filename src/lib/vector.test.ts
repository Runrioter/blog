import { describe, expect, it } from 'vitest';
import { arrowHead, PLANE_SIZE } from './vector';

// grid = 5 → 2·5 + 1 = 11 units across the 520px viewBox.
const unit = PLANE_SIZE / 11;
const c = PLANE_SIZE / 2; // origin, screen coords

type Pt = [number, number];
const parse = (points: string): Pt[] =>
	points.split(' ').map((p) => p.split(',').map(Number) as Pt);

/** origin → (x, y) arrows, the common case */
const vectors: [number, number][] = [
	[1, 0],
	[0, 1],
	[1, 1],
	[-2, 3],
	[3, -2],
	[-1, -1],
	[0, -1]
];

describe('arrowHead (origin → vector)', () => {
	it('returns an empty string for the zero vector', () => {
		expect(arrowHead(0, 0, 0, 0, unit)).toBe('');
	});

	it('places the tip at the projected (x, y)', () => {
		for (const [x, y] of vectors) {
			const [tx, ty] = parse(arrowHead(0, 0, x, y, unit))[0];
			expect(tx).toBeCloseTo(c + x * unit, 6);
			expect(ty).toBeCloseTo(c - y * unit, 6);
		}
	});

	it('points along the vector — tip−baseCentre ∥ (x, −y), same sense', () => {
		// Regression guard for the recurring "arrowhead points the wrong way"
		// bug: a direction computed from screen coords instead of the math
		// vector is no longer parallel to (x, −y).
		for (const [x, y] of vectors) {
			const [tip, b1, b2] = parse(arrowHead(0, 0, x, y, unit));
			const baseCx = (b1[0] + b2[0]) / 2;
			const baseCy = (b1[1] + b2[1]) / 2;
			const vx = tip[0] - baseCx;
			const vy = tip[1] - baseCy;
			expect(vx * -y - vy * x).toBeCloseTo(0, 6); // parallel (cross = 0)
			expect(vx * x + vy * -y).toBeGreaterThan(0); // same sense (dot > 0)
		}
	});

	it('keeps the tip farthest from the origin (head opens outward)', () => {
		const dist = (p: Pt) => Math.hypot(p[0] - c, p[1] - c);
		for (const [x, y] of vectors) {
			const [tip, b1, b2] = parse(arrowHead(0, 0, x, y, unit));
			expect(dist(tip)).toBeGreaterThan(dist(b1));
			expect(dist(tip)).toBeGreaterThan(dist(b2));
		}
	});
});

describe('arrowHead (arbitrary tail → tip)', () => {
	it('points along the tail→tip delta, not toward the origin', () => {
		// The chapter-1 parallelogram case: a segment from a to a+b points
		// along b, wherever a sits.
		const a: [number, number] = [2, 1];
		const tipDelta: [number, number] = [1, 3]; // b
		const [tip, b1, b2] = parse(
			arrowHead(a[0], a[1], a[0] + tipDelta[0], a[1] + tipDelta[1], unit)
		);
		// tip is the projected (a + delta)
		expect(tip[0]).toBeCloseTo(c + (a[0] + tipDelta[0]) * unit, 6);
		expect(tip[1]).toBeCloseTo(c - (a[1] + tipDelta[1]) * unit, 6);
		// direction ∥ (dx, −dy) of the delta
		const baseCx = (b1[0] + b2[0]) / 2;
		const baseCy = (b1[1] + b2[1]) / 2;
		const vx = tip[0] - baseCx;
		const vy = tip[1] - baseCy;
		const [dx, dy] = tipDelta;
		expect(vx * -dy - vy * dx).toBeCloseTo(0, 6);
		expect(vx * dx + vy * -dy).toBeGreaterThan(0);
	});

	it('returns empty for a zero-length segment', () => {
		expect(arrowHead(1, 2, 1, 2, unit)).toBe('');
	});
});
