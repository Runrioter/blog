import { describe, expect, it } from 'vitest';
import {
	binomial,
	nudgeJunk,
	nudgeTerms,
	nudgeTotal,
	powerRule,
	reciprocalNudge
} from './power-rule';

/**
 * Chapter 3 prints numbers next to its two demos ("Δ ÷ dx = 4.0100 → 趋近值 4"),
 * so the split that produces them is pinned here: the binomial summands have to add
 * up to the true change, the first-order summand has to be n·x^(n−1)·dx, and the
 * junk left behind has to shrink away as dx does.
 */

describe('the binomial split of (x + dx)^n − x^n', () => {
	it('adds up to the true change for every degree the demo offers', () => {
		for (const n of [1, 2, 3, 4, 5, 6]) {
			for (const x of [0.5, 1, 2, 2.7]) {
				for (const dx of [0.5, 0.01, 0.001]) {
					expect(nudgeTotal(n, x, dx)).toBeCloseTo((x + dx) ** n - x ** n, 10);
				}
			}
		}
	});

	it('leads with the term that survives ÷ dx', () => {
		for (const n of [1, 2, 3, 5]) {
			const [first] = nudgeTerms(n, 2.3, 0.01);
			expect(first.k).toBe(1);
			expect(first.coef).toBe(n);
			expect(first.value).toBeCloseTo(powerRule(n, 2.3).value * 0.01, 12);
		}
	});

	it('leaves junk that dies under ÷ dx', () => {
		// x² at x = 2: Δ = 2x·dx + dx², the corner square
		expect(nudgeTotal(2, 2, 0.01)).toBeCloseTo(0.0401, 12);
		expect(nudgeJunk(2, 2, 0.01)).toBeCloseTo(0.0001, 12);
		expect(nudgeTotal(2, 2, 0.01) / 0.01).toBeCloseTo(4.01, 10);
		expect(powerRule(2, 2).value).toBe(4);
		// x³ at x = 2: the same 12.0601 chapter 2 measured on the tangent
		expect(nudgeTotal(3, 2, 0.01) / 0.01).toBeCloseTo(12.0601, 8);
		expect(powerRule(3, 2).value).toBe(12);
		// the junk share falls with dx: 0.25% → 0.025%
		expect(nudgeJunk(2, 2, 0.01) / nudgeTotal(2, 2, 0.01)).toBeCloseTo(0.0025, 4);
		expect(nudgeJunk(2, 2, 0.001) / nudgeTotal(2, 2, 0.001)).toBeCloseTo(0.00025, 6);
	});

	it('names each summand the way the figure labels it', () => {
		expect(nudgeTerms(3, 2, 0.01).map((t) => t.text)).toEqual(['3x²·dx', '3x·dx²', 'dx³']);
		expect(nudgeTerms(2, 2, 0.01).map((t) => t.text)).toEqual(['2x·dx', 'dx²']);
	});

	it('reads the power rule off Pascal rows and plain text', () => {
		expect([0, 1, 2, 3, 4].map((k) => binomial(5, k))).toEqual([1, 5, 10, 10, 5]);
		expect(powerRule(1, 3).text).toBe('1');
		expect(powerRule(2, 3).text).toBe('2x');
		expect(powerRule(4, 3).text).toBe('4x³');
	});
});

describe('the area-1 rectangle behind 1/x', () => {
	it('trades the gained column for the shaved row with nothing left over', () => {
		for (const x of [0.5, 1, 2, 3]) {
			for (const dx of [0.25, 0.01, 0.001]) {
				const nudge = reciprocalNudge(x, dx);
				// both pieces are exactly dx / (x + dx) — the picture *is* the equation
				expect(nudge.loss).toBeCloseTo(nudge.gain, 12);
				expect(nudge.gain).toBeCloseTo(dx / (x + dx), 12);
			}
		}
	});

	it('measures −1/(x(x+dx)) and converges on −1/x²', () => {
		const nudge = reciprocalNudge(2, 0.01);
		expect(nudge.gain).toBeCloseTo(0.00497512, 8);
		expect(nudge.loss).toBeCloseTo(0.00497512, 8);
		expect(nudge.drop).toBeLessThan(0);
		expect(nudge.ratio).toBeCloseTo(-1 / (2 * 2.01), 12);
		expect(nudge.ratio).toBeCloseTo(-0.24876, 5);
		expect(reciprocalNudge(2, 0.001).ratio).toBeCloseTo(-0.24988, 5);
		expect(nudge.limit).toBeCloseTo(-0.25, 12);
	});
});
