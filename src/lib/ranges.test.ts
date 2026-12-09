import { describe, expect, it } from 'vitest';
import { deltaForCubeEpsilon } from './limits.ts';
import {
	DELTA_STEPS,
	EPS_RULER,
	RANGE_PRESETS,
	fitsBand,
	maxDeltaForBand,
	maxDeltaForWidth,
	spread,
	widthRatio
} from './ranges.ts';

const byName = (id: string) => RANGE_PRESETS.find((p) => p.id === id)!;
/** windows we can trust: the spread is a difference of close numbers, so stay off the noise floor */
const USABLE = DELTA_STEPS.filter((d) => d >= 1e-5);

describe('the spread of outputs inside a window', () => {
	it('matches the closed form for every preset', () => {
		for (const preset of RANGE_PRESETS) {
			for (const delta of USABLE.filter((d) => d <= preset.deltaMax)) {
				expect(spread(preset, delta).width, `${preset.id} at δ = ${delta}`).toBeCloseTo(
					preset.widthClosedForm!(delta),
					8
				);
			}
		}
	});

	it('is exactly 12δ for the hole quotient — no approximation involved', () => {
		const hole = byName('hole');
		for (const delta of [0.5, 0.1, 0.02, 0.005, 0.001]) {
			// W = 12δ is an identity; a difference of nearly equal numbers keeps about ten digits
			expect(spread(hole, delta).width).toBeCloseTo(12 * delta, 9);
		}
	});

	it('spreads asymmetrically, which is where chapter 8’s closed form came from', () => {
		const hole = byName('hole');
		for (const delta of [0.5, 0.1, 0.02, 0.005]) {
			const s = spread(hole, delta);
			// g(±δ) = 12 ± 6δ + δ²: both edges lean the same way, so the right one is always binding
			expect(s.above).toBeCloseTo(6 * delta + delta ** 2, 12);
			expect(s.below).toBeCloseTo(6 * delta - delta ** 2, 12);
			expect(s.above).toBeGreaterThan(s.below);
		}
		// δ = √(9+ε) − 3 is precisely "right edge touches the band", and a hair wider leaks
		for (const epsilon of EPS_RULER) {
			const edge = deltaForCubeEpsilon(epsilon);
			// the closed form is exactly the boundary: a hair inside wins, a hair outside leaks
			expect(fitsBand(hole, edge * 0.998, epsilon)).toBe(true);
			expect(fitsBand(hole, edge * 1.02, epsilon)).toBe(false);
		}
	});

	it('refuses to shrink for the jump, however tiny the window gets', () => {
		const jump = byName('jump');
		for (const delta of [1, 0.1, 0.01, 0.001, 1e-5]) {
			expect(spread(jump, delta).width).toBeCloseTo(1, 12);
		}
	});

	it('grows the other way for 1 ÷ x + x: narrower window, wider spread', () => {
		const reciprocal = byName('reciprocal');
		for (const delta of [0.5, 0.1, 0.01, 0.001]) {
			const s = spread(reciprocal, delta);
			// even the two endpoints already open by this much — and there is no top inside
			expect(s.width).toBeCloseTo(2 / delta + 2 * delta, 8);
			expect(s.unbounded).toBe(true);
		}
		expect(spread(byName('hole'), 0.1).unbounded).toBe(false);
	});

	it('closes for the factored quotient, whose limit is one third', () => {
		const factored = byName('factored');
		expect(factored.f(1.000001)).toBeCloseTo(1 / 3, 6);
		// W(δ) → (2 ÷ 3)δ, so this hole is fillable just like chapter 8's
		expect(spread(factored, 0.001).width / 0.001).toBeCloseTo(2 / 3, 3);
	});
});

describe('the veto that does not need a guessed limit', () => {
	it('finds no window for the jump once ε drops below half its step', () => {
		const jump = byName('jump');
		expect(maxDeltaForWidth(jump, 0.4)).toBe(0);
		// a lazy demand (ε = 1 → budget 2) is still satisfiable: the veto is about arbitrarily small ε
		expect(maxDeltaForWidth(jump, 1)).toBeGreaterThan(0);
	});

	it('rejects 1 ÷ x + x for every tolerance on the ruler', () => {
		const reciprocal = byName('reciprocal');
		for (const epsilon of EPS_RULER) {
			expect(maxDeltaForWidth(reciprocal, epsilon)).toBe(0);
		}
	});

	it('finds the widest winning window, matching the closed forms', () => {
		const hole = byName('hole');
		for (const epsilon of EPS_RULER) {
			// W = 12δ, so "spread no wider than 2ε" inverts to exactly ε ÷ 6
			expect(maxDeltaForWidth(hole, epsilon), `ε = ${epsilon}`).toBeCloseTo(epsilon / 6, 5);
		}
		// the answer is a boundary: a hair past it leaks
		expect(spread(hole, maxDeltaForWidth(hole, 0.1) * 1.02).width).toBeGreaterThan(0.2);
		// 1 ÷ x + x has no winning window at all; the factored one needs about 3ε
		expect(maxDeltaForWidth(byName('reciprocal'), 0.5)).toBe(0);
		expect(maxDeltaForWidth(byName('factored'), 0.02)).toBeGreaterThan(0.02);
	});

	it('recovers chapter 8’s closed form when the band is the yardstick', () => {
		const hole = byName('hole');
		for (const epsilon of EPS_RULER) {
			// √(9+ε) − 3, i.e. "let the binding edge just touch the band" — not the looser ε ÷ 6
			expect(maxDeltaForBand(hole, epsilon), `ε = ${epsilon}`).toBeCloseTo(
				deltaForCubeEpsilon(epsilon),
				5
			);
			expect(fitsBand(hole, maxDeltaForBand(hole, epsilon) * 0.999, epsilon)).toBe(true);
		}
		// the strict answer is always the smaller one, and the gap is that ε²/36 term in prose
		for (const epsilon of EPS_RULER) {
			expect(maxDeltaForBand(hole, epsilon)).toBeLessThan(maxDeltaForWidth(hole, epsilon));
		}
	});

	it('always finds a window for the two fillable holes', () => {
		for (const id of ['hole', 'factored']) {
			for (const epsilon of EPS_RULER) {
				expect(maxDeltaForWidth(byName(id), epsilon), `${id} at ε = ${epsilon}`).toBeGreaterThan(0);
			}
		}
	});

	it('reports the shape of a winning strategy: halve δ, halve the spread — or not', () => {
		// linear in δ ⇒ ratio 2; frozen ⇒ ratio 1; blowing up ⇒ ratio below 1 (shrinking made it worse)
		expect(widthRatio(byName('hole'), 0.1)).toBeGreaterThan(1.9);
		expect(widthRatio(byName('factored'), 0.1)).toBeGreaterThan(1.9);
		expect(widthRatio(byName('jump'), 0.1)).toBeCloseTo(1, 6);
		expect(widthRatio(byName('reciprocal'), 0.1)).toBeLessThan(1);
	});

	it('refuses to believe heights sampled on top of the hole', () => {
		const hole = byName('hole');
		// δ = √10 − 3 once put a sample ~1e-17 from the hole, where ((2+x)³ − 8) ÷ x is 0 by rounding;
		// that fabricated a minimum of 0 and made a winning window look like a leak
		for (const delta of DELTA_STEPS) {
			const s = spread(hole, delta);
			expect(s.min, `δ = ${delta}`).toBeGreaterThan(12 - 6 * delta - delta ** 2 - 1e-9);
			expect(s.width).toBeGreaterThan(0);
		}
	});

	it('never lets a value defined at the limiting input count', () => {
		// x² with a single spot lit up far away: same windows, exactly the same spreads
		const patched = {
			...byName('hole'),
			f: (x: number) => (x === 0 ? 497 : byName('hole').f(x))
		};
		for (const delta of USABLE.slice(0, 5)) {
			expect(spread(patched, delta)).toEqual(spread(byName('hole'), delta));
		}
	});
});
