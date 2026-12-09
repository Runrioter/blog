import { describe, expect, it } from 'vitest';
import {
	BASES,
	E,
	LN2,
	NUDGE_STEPS,
	constantCurve,
	constantRows,
	growTime,
	growthProbe
} from './euler';

/**
 * Chapter 6 has no picture to lean on — the source admits it — so its claims are numeric, and
 * the demos print those numbers. Pinned here: the factorisation that pulls t out of the
 * difference quotient (exact, at any dt), the constant's flight onto ln a, the log arithmetic
 * behind 「8 的常数是 2 的三倍」, and the fact that exactly one base lands on 1.
 */

describe('Δ(a^t) factors exactly', () => {
	it('splits into 当前高度 × (a^dt − 1) for every base, moment and step', () => {
		for (const base of BASES) {
			for (const t of [-2, -0.3, 0, 1, 3]) {
				for (const dt of [0.5, 0.05, 0.005]) {
					const p = growthProbe(base.a, t, dt);
					expect(p.factored).toBeCloseTo(p.delta, 12);
					expect(p.constant).toBeCloseTo(p.delta / (dt * p.height), 12);
				}
			}
		}
	});

	it('measures the same constant at every moment — t really does pull out', () => {
		const rows = constantRows(2, 0.01, [-2, -0.5, 0, 1, 3]);
		const first = rows[0].constant;
		// identical to the last safe digit: the only wobble left is float rounding at 1e-14
		for (const row of rows) expect(row.constant).toBeCloseTo(first, 12);
		// and it is the number the source prints for base 2, before the limit
		expect(first).toBeCloseTo(0.695555, 6);
	});

	it('keeps its word about proportionality: slope = height × constant', () => {
		const p = growthProbe(2, 1, 0.01);
		expect(p.ratio).toBeCloseTo(p.height * p.constant, 14);
		expect(p.ratio).toBeCloseTo(1.39111, 5);
	});
});

describe('the growth constant converges on ln a', () => {
	it('walks onto ln a as dt shrinks, for every base in the demo', () => {
		for (const base of BASES) {
			let last = Infinity;
			for (const dt of NUDGE_STEPS) {
				const error = Math.abs(growthProbe(base.a, 0, dt).constant - Math.log(base.a));
				expect(error, `a = ${base.a}, dt = ${dt}`).toBeLessThan(last);
				last = error;
			}
			// the residual error is itself relative: ≈ dt · ln(a) / 2, so judge it in percent
			expect(last).toBeLessThan(Math.abs(Math.log(base.a)) * 0.01);
		}
	});

	it('lands on the constants the source prints', () => {
		const at = (a: number) => growthProbe(a, 0, 0.0001).constant;
		// dt = 1e-4 still carries a first-order residue, so three digits is what matches
		expect(at(2)).toBeCloseTo(Math.log(2), 3);
		expect(at(3)).toBeCloseTo(Math.log(3), 3);
		expect(at(8)).toBeCloseTo(Math.log(8), 3);
		expect(at(10)).toBeCloseTo(Math.log(10), 3);
		// the printed values, to the precision the lesson gives them
		expect(Math.log(2).toFixed(4)).toBe('0.6931');
		expect(Math.log(3).toFixed(4)).toBe('1.0986');
		expect(Math.log(8).toFixed(3)).toBe('2.079');
		expect(Math.log(10).toFixed(4)).toBe('2.3026');
	});
});

describe('the pattern in those constants is logarithmic', () => {
	it('triples when the base is cubed: ln 8 = 3 · ln 2', () => {
		expect(Math.log(8)).toBeCloseTo(3 * Math.log(2), 14);
		// at a readable dt the pattern shows through a first-order blur that grows like (ln a)²,
		// which is exactly why the demos keep both the measurement and its limit on screen
		const blur = Math.abs(
			growthProbe(8, 0, 0.005).constant - 3 * growthProbe(2, 0, 0.005).constant
		);
		expect(blur).toBeLessThan(0.02);
	});

	it('doubles when the base is squared', () => {
		for (const a of [1.5, 2, 2.5]) {
			expect(Math.log(a * a)).toBeCloseTo(2 * Math.log(a), 14);
			const measured = growthProbe(a * a, 0, 0.001).constant;
			expect(Math.abs(measured - 2 * growthProbe(a, 0, 0.001).constant)).toBeLessThan(0.002);
		}
	});

	it('is below 1 at base 2 and above 1 at base 3, so e sits between them', () => {
		expect(Math.log(2)).toBeLessThan(1);
		expect(Math.log(3)).toBeGreaterThan(1);
	});
});

describe('exactly one base is its own derivative', () => {
	it('has constant 1 at e, and only there', () => {
		expect(growthProbe(E, 0, NUDGE_STEPS.at(-1) as number).limit).toBeCloseTo(1, 15);
		let lo = 2;
		let hi = 3;
		for (let i = 0; i < 80; i++) {
			const mid = (lo + hi) / 2;
			if (Math.log(mid) < 1) lo = mid;
			else hi = mid;
		}
		expect((lo + hi) / 2).toBeCloseTo(E, 12);
	});

	it('rewrites any base as a horizontal rescaling of e^t', () => {
		for (const base of BASES) {
			for (const t of [-1.5, 0, 0.7, 3]) {
				const scaled = Math.pow(E, Math.log(base.a) * t);
				expect(Math.pow(base.a, t) / scaled).toBeCloseTo(1, 12);
			}
		}
	});

	it('answers the 「多久长到 2」 question with its own constant', () => {
		expect(growTime(E, 2)).toBeCloseTo(LN2, 15);
		expect(growTime(2, 2)).toBeCloseTo(1, 15);
		expect(growTime(4, 2)).toBeCloseTo(0.5, 15);
	});

	it('draws the constant curve through the measured bases', () => {
		const curve = constantCurve(1.05, 6, 400);
		for (const base of BASES.filter((b) => b.a <= 6)) {
			const near = curve.reduce((best, p) =>
				Math.abs(p.a - base.a) < Math.abs(best.a - base.a) ? p : best
			);
			expect(near.value).toBeCloseTo(Math.log(base.a), 2);
		}
	});
});
