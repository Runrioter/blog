import { describe, expect, it } from 'vitest';
import {
	DIFF_PRESETS,
	EPS_STEPS,
	H_STEPS,
	LIMIT_FNS,
	approachTable,
	TRUSTABLE_H,
	bestDelta,
	deltaForCubeEpsilon,
	fits,
	outputRange,
	quotient,
	sides
} from './limits';

/**
 * Chapter 8 turns "push it and see" into a limit, so the tests are about approaching without
 * arriving: the quotient's closed form must be exactly the raw difference quotient (no algebra
 * drift), one-sided behaviour must disagree where the chapter says it disagrees, and the ε–δ game
 * must be winnable exactly when the chapter claims it is — with a δ that can be checked by hand.
 */

describe('the difference quotient really is a function of the nudge', () => {
	it('matches the raw quotient for every preset at every offered step', () => {
		for (const preset of DIFF_PRESETS) {
			for (const h of [...H_STEPS, ...H_STEPS.map((v) => -v)]) {
				const raw = (preset.f(preset.at + h) - preset.f(preset.at)) / h;
				expect(quotient(preset, h)).toBe(raw);
			}
			// and it is undefined at the forbidden point, not zero and not the limit
			expect(Number.isNaN(quotient(preset, 0))).toBe(true);
		}
	});

	it('has the closed form chapter 3 promised for x³ at x = 2', () => {
		const cube = DIFF_PRESETS[0];
		for (const h of [1, 0.1, -0.02, 0.005]) {
			expect(quotient(cube, h)).toBeCloseTo(12 + 6 * h + h * h, 12);
		}
	});

	it('approaches without arriving: every listed row differs from the limit', () => {
		for (const preset of DIFF_PRESETS.filter((p) => p.exists)) {
			for (const row of approachTable(preset)) {
				expect(Math.abs(row.value - preset.limit)).toBeGreaterThan(0);
			}
		}
	});

	it('tightens monotonically for the smooth presets as |h| shrinks', () => {
		for (const id of ['exp', 'sin']) {
			const preset = DIFF_PRESETS.find((p) => p.id === id)!;
			const gaps = H_STEPS.map((h) => Math.abs(quotient(preset, h) - 1));
			for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeLessThan(gaps[i - 1]);
		}
	});

	it('prints the numbers the article quotes', () => {
		const cube = DIFF_PRESETS[0];
		expect(quotient(cube, 0.1)).toBeCloseTo(12.61, 12);
		expect(quotient(cube, -0.1)).toBeCloseTo(11.41, 12);
		expect(quotient(cube, 0.005)).toBeCloseTo(12.030025, 12);
		const exp = DIFF_PRESETS[1];
		expect(quotient(exp, 0.01)).toBeCloseTo(1.00501671, 8); // chapter 6's constant again
		expect(quotient(exp, -0.01)).toBeCloseTo(0.995017, 5);
		const sin = DIFF_PRESETS[2];
		expect(quotient(sin, 0.01)).toBeCloseTo(0.99998333, 8);
	});

	it('splits into two different heights at the corner, so there is no limit', () => {
		const abs = DIFF_PRESETS[3];
		const s = sides(abs);
		expect(s.right).toBe(1);
		expect(s.left).toBe(-1);
		expect(abs.exists).toBe(false);
		// smooth presets: at the finest step both sides already sit on the limit — note the two-sided
		// gap for x³ is still ~12h, since curvature shows up in first order of the gap, not of h
		for (const preset of DIFF_PRESETS.filter((p) => p.exists)) {
			const pair = sides(preset, 0.005);
			expect(Math.abs(pair.right - preset.limit)).toBeLessThan(0.05);
			expect(Math.abs(pair.left - preset.limit)).toBeLessThan(0.05);
		}
	});
});

describe('the epsilon-delta game', () => {
	it('lets the house win on the hole, with a δ you can verify by hand', () => {
		const hole = LIMIT_FNS[0];
		for (const eps of EPS_STEPS) {
			const delta = bestDelta(hole, eps);
			expect(delta, `eps ${eps}`).toBeGreaterThan(0);
			expect(fits(honeGuard(hole), delta, eps)).toBe(true);
			// the closed form |h| ≤ √(9+ε) − 3 is the largest window that fits
			expect(delta).toBeCloseTo(deltaForCubeEpsilon(eps), 4);
		}
		// the source's own quiz: ε = 0.006 needs δ ≈ 0.001, not 0.01 or 0.1
		expect(deltaForCubeEpsilon(0.006)).toBeCloseTo(0.001, 3);
		expect(fits(hole, 0.01, 0.006)).toBe(false);

		// the article's quiz is stricter than the source's: it asks which window *wins*, so the
		// listed answer has to be inside the closed form, not merely close to its edge
		expect(deltaForCubeEpsilon(0.007)).toBeCloseTo(0.0011664, 6);
		expect(fits(hole, 0.001, 0.007)).toBe(true);
		expect(fits(hole, 0.002, 0.007)).toBe(false);
		expect(fits(hole, 0.01, 0.007)).toBe(false);
	});

	it('shrinks δ in step with ε — the game only gets harder, never free', () => {
		const hole = LIMIT_FNS[0];
		const deltas = EPS_STEPS.map((eps) => bestDelta(hole, eps));
		for (let i = 1; i < deltas.length; i++) expect(deltas[i]).toBeLessThan(deltas[i - 1]);
	});

	it('cannot be won on the jump: some output range never gets thinner', () => {
		const jump = LIMIT_FNS[1];
		for (const delta of [0.5, 0.05, 0.005, 0.0005]) {
			const { min, max } = outputRange(jump, delta);
			expect(max - min).toBeGreaterThanOrEqual(1);
		}
		expect(bestDelta(jump, 0.4)).toBe(0);
		// a generous ε is still winnable — losing only starts once ε gets greedy-small
		expect(fits({ ...jump, limit: 1.5 }, 0.002, 0.6)).toBe(true);
	});

	it('cannot be won on sin(1/h) either, however small the window', () => {
		const wild = LIMIT_FNS[2];
		for (const delta of [0.1, 0.01, 0.001]) {
			const { min, max } = outputRange(wild, delta);
			expect(max - min).toBeGreaterThan(1.9);
		}
		expect(bestDelta(wild, 0.5)).toBe(0);
	});

	it('is winnable on h·sin(1/h): shaking is not the same as having no limit', () => {
		const damped = LIMIT_FNS[3];
		for (const eps of EPS_STEPS) {
			const delta = bestDelta(damped, eps);
			expect(delta, `eps ${eps}`).toBeGreaterThan(0);
			expect(delta).toBeLessThanOrEqual(eps * 1.5); // the envelope is |h| itself
			expect(fits(damped, delta, eps)).toBe(true);
		}
	});

	it('keeps every window it recommends inside what double precision can actually resolve', () => {
		// below about 1e-10, ((2+h)³ − 8) ÷ h is dominated by the subtraction of two near-equal
		// numbers; a figure that zoomed that far would be plotting round-off, not a limit
		for (const fn of LIMIT_FNS.filter((f) => f.winnable)) {
			for (const eps of EPS_STEPS) {
				const delta = bestDelta(fn, eps);
				expect(delta, `${fn.name} at eps ${eps}`).toBeGreaterThanOrEqual(TRUSTABLE_H);
				expect(fits(fn, delta, eps)).toBe(true);
				// and one decade larger must fail: the answer is a real boundary, not a search artefact
				expect(fits(fn, delta * 10, eps)).toBe(false);
			}
		}
	});

	it('stops shrinking before round-off takes over, and the figures stop with it', () => {
		const hole = LIMIT_FNS[0];
		const err = (h: number) => Math.abs(hole.f(h) - 12);
		// truncation regime: the gap tracks the curvature of x³, which here is just 6h
		expect(err(1e-4)).toBeGreaterThan(err(1e-5));
		expect(err(1e-5)).toBeGreaterThan(err(1e-6));
		// noise regime: making h smaller stops helping, then actively backfires — the function did
		// not change, only what double precision can still see of it
		expect(err(1e-9)).toBeGreaterThan(err(1e-8));
		expect(err(1e-12)).toBeGreaterThan(err(1e-9) * 100);
		// so both figures stop sampling at TRUSTABLE_H, and their narrowest window stays clean
		const tight = outputRange(hole, TRUSTABLE_H * 2);
		expect(tight.max - tight.min).toBeLessThan(1e-3);
	});

	it('reports limit null exactly for the presets it cannot win', () => {
		for (const fn of LIMIT_FNS) expect(fn.limit === null).toBe(!fn.winnable);
	});
});

/** `fits` needs a height to aim at; this keeps the type honest while probing a hole. */
function honeGuard(fn: (typeof LIMIT_FNS)[number]) {
	return fn.limit === null ? fn : { ...fn };
}
