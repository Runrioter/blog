import { describe, expect, it } from 'vitest';
import {
	DERIVATIVE_MATRIX,
	apply3,
	derivative,
	evaluate,
	fromTaylor,
	samples,
	shiftMatrix,
	taylorCoords,
	type Poly
} from '#lib/poly.ts';

const polys: Poly[] = [
	[0, 0, 0],
	[1, 0, 0],
	[0, 1, 0],
	[0, 0, 1],
	[3, -1, 2],
	[-2, 4, -5],
	[5, 0, -3]
];
const shifts = [-2, -1, 0, 1, 2];

const closeAll = (a: readonly number[], b: readonly number[]) =>
	a.forEach((n, i) => expect(n).toBeCloseTo(b[i]));

describe('polynomials as vectors (chapter 11)', () => {
	it('evaluates a quadratic', () => {
		expect(evaluate([1, 0, 2], 3)).toBe(19);
	});

	it('differentiation is linear: d(a·p + b·q) = a·dp + b·dq', () => {
		const p: Poly = [3, -1, 2];
		const q: Poly = [-2, 4, -5];
		const mixed: Poly = [2 * p[0] - 3 * q[0], 2 * p[1] - 3 * q[1], 2 * p[2] - 3 * q[2]];
		const expected = [
			2 * derivative(p)[0] - 3 * derivative(q)[0],
			2 * derivative(p)[1] - 3 * derivative(q)[1],
			0
		];
		closeAll(derivative(mixed), expected);
	});

	it('samples the curve for plotting', () => {
		expect(samples([0, 0, 1], -1, 1, 2)).toEqual([1, 0, 1]);
	});

	it('shifted coordinates read back into the same polynomial', () => {
		for (const p of polys) {
			for (const h of shifts) {
				closeAll(fromTaylor(taylorCoords(p, h), h), p);
			}
		}
	});

	it('the shift matrix is chapter 9 again: M · [f]_B reproduces standard coefficients', () => {
		for (const p of polys) {
			for (const h of shifts) {
				closeAll(apply3(shiftMatrix(h), taylorCoords(p, h)), p);
			}
		}
	});

	it('the derivative matrix acts on coefficient triples exactly like differentiation', () => {
		for (const p of polys) {
			closeAll(apply3(DERIVATIVE_MATRIX, p), derivative(p));
		}
	});

	it('and that matrix does not change when the basis is shifted', () => {
		for (const p of polys) {
			for (const h of shifts) {
				const transformed = apply3(DERIVATIVE_MATRIX, taylorCoords(p, h));
				closeAll(transformed, taylorCoords(derivative(p), h));
			}
		}
	});
});
