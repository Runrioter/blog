import { describe, expect, it } from 'vitest';
import { calcCurves, forwardRatio, oneSided } from './curves';

/**
 * The calculus chapter quotes the demos' readouts as fact ("割线斜率 = 12.0601"),
 * and two components draw from this same table. These tests hold the two halves
 * together: every closed-form derivative has to agree with the finite nudge a
 * speedometer would take, and the corner has to stay a corner.
 */

const cube = calcCurves.find((c) => c.id === 'cube');
const corner = calcCurves.find((c) => c.id === 'corner');
const rounded = calcCurves.find((c) => c.id === 'rounded');

describe('calc curves keep their closed-form derivatives', () => {
	it.each(calcCurves.filter((c) => c.df).map((c) => [c.id, c] as const))(
		'%s matches a finite nudge',
		(_id, curve) => {
			const df = curve.df;
			expect(df).toBeTruthy();
			if (!df) return;
			for (const v of [-1.7, -0.5, 0, 0.9, 1.4]) {
				// a forward difference carries an f″/2·h error, so h sets the agreement
				expect(forwardRatio(curve.f, v, 1e-7)).toBeCloseTo(df(v), 5);
			}
		}
	);

	it('is the algebra of chapter 2: t³ at t = 2, expanded by hand', () => {
		expect(cube).toBeTruthy();
		if (!cube?.df) return;
		// (2+dt)³ − 2³ over dt = 3·2² + 3·2·dt + dt², so a finite dt leaves a residue
		expect(forwardRatio(cube.f, 2, 0.01)).toBeCloseTo(3 * 4 + 3 * 2 * 0.01 + 0.01 ** 2, 10);
		expect(forwardRatio(cube.f, 2, 0.01)).toBeCloseTo(12.0601, 8);
		expect(cube.df(2)).toBe(12);
		// the numbers the article quotes for the speedometer reading
		expect(forwardRatio(cube.f, 1, 0.001)).toBeCloseTo(3.003001, 8);
		expect(cube.df(1)).toBe(3);
		expect(cube.df(0)).toBe(0);
	});

	it('keeps |x| a corner: the two sides never agree', () => {
		expect(corner?.df).toBeNull();
		if (!corner) return;
		for (const h of [0.1, 0.01, 0.001, 0.000001]) {
			const sides = oneSided(corner.f, 0, h);
			expect(sides.left).toBeCloseTo(-1, 10);
			expect(sides.right).toBeCloseTo(1, 10);
		}
	});

	it('smooths the corner without deleting it: slopes swing from −1 to +1', () => {
		expect(rounded?.df).toBeTruthy();
		if (!rounded?.df) return;
		expect(rounded.df(0)).toBe(0);
		expect(rounded.df(2.4)).toBeGreaterThan(0.99);
		expect(rounded.df(-2.4)).toBeLessThan(-0.99);
		// steep but continuous: the slope sweeps 0 → 0.5 within 0.12 of the origin
		expect(rounded.df(0.05)).toBeCloseTo(0.2425, 4);
		expect(rounded.df(0.11547)).toBeCloseTo(0.5, 5);
	});
});
