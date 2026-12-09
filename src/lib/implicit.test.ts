import { describe, expect, it } from 'vitest';
import {
	NUDGE_STEPS,
	RELATIONS,
	clampedStep,
	followBranch,
	gapProbe,
	ladderRates,
	sidesProbe
} from './implicit';

/**
 * Chapter 7 replaces "nudge the output of a function" with "nudge both inputs and watch the two
 * sides of an equation". That is only honest if the partial derivatives written next to each
 * relation really are partial derivatives, so they are checked against finite differences here —
 * and so is the payoff: the recipe's slope −Fx/Fy has to agree with the drawn branch's own
 * derivative, even though the recipe never used the branch.
 */

describe('each side really is differentiated as a function of two inputs', () => {
	it('matches finite differences in both partials, everywhere the curve lives', () => {
		for (const rel of RELATIONS) {
			for (const x of [rel.at.x - 0.7, rel.at.x, rel.at.x + 0.7]) {
				if (x < rel.domain[0] || x > rel.domain[1]) continue;
				const y = rel.branch(x);
				const h = 1e-5;
				expect(rel.fx(x, y)).toBeCloseTo(
					(rel.left(x + h, y) - rel.right(x + h, y) - (rel.left(x - h, y) - rel.right(x - h, y))) /
						(2 * h),
					5
				);
				expect(rel.fy(x, y)).toBeCloseTo(
					(rel.left(x, y + h) - rel.right(x, y + h) - (rel.left(x, y - h) - rel.right(x, y - h))) /
						(2 * h),
					5
				);
			}
		}
	});

	it('ships presets that are actually on their own curve', () => {
		for (const rel of RELATIONS) {
			const p = gapProbe(rel, rel.at.x, rel.at.y, 0, 0);
			expect(Math.abs(p.gap), `${rel.name} at its opening point`).toBeLessThan(1e-9);
			expect(rel.branch(rel.at.x)).toBeCloseTo(rel.at.y, 9);
		}
	});
});

describe('the linear answer is first order and no better', () => {
	it('for S = x² + y² the leftover is exactly dx² + dy²', () => {
		const circle = RELATIONS[0];
		for (const [dx, dy] of [
			[-0.02, -0.01],
			[0.3, -0.4],
			[0.5, 0.5]
		]) {
			const p = gapProbe(circle, 3, 4, dx, dy);
			expect(p.residue).toBeCloseTo(dx * dx + dy * dy, 12);
		}
	});

	it('halving the step quarters the leftover — that is why only tangents come out', () => {
		for (const rel of RELATIONS) {
			const y = rel.branch(rel.at.x);
			const wide = gapProbe(rel, rel.at.x, y, 0.2, 0.13);
			const thin = gapProbe(rel, rel.at.x, y, 0.1, 0.065);
			expect(Math.abs(wide.residue)).toBeGreaterThan(Math.abs(thin.residue));
			expect(Math.abs(thin.residue / wide.residue)).toBeCloseTo(0.25, 1);
		}
	});

	it('prints the source example: linear −0.2 against a real −0.1995', () => {
		const p = gapProbe(RELATIONS[0], 3, 4, -0.02, -0.01);
		expect(p.linear).toBeCloseTo(-0.2, 12);
		expect(p.delta).toBeCloseTo(-0.1995, 10);
	});

	it('a step with Fx·dx + Fy·dy = 0 leaves the curve only to second order', () => {
		for (const rel of RELATIONS) {
			const y = rel.branch(rel.at.x);
			const slope = -rel.fx(rel.at.x, y) / rel.fy(rel.at.x, y);
			const drift = (dx: number) => Math.abs(gapProbe(rel, rel.at.x, y, dx, slope * dx).delta);
			expect(drift(0.1)).toBeLessThan(0.05);
			// a wrong direction drifts linearly instead, so the two are easy to tell apart
			const wrong = Math.abs(gapProbe(rel, rel.at.x, y, 0.1, slope * 0.1 + 0.1).delta);
			expect(wrong).toBeGreaterThan(drift(0.1) * 5);
		}
	});

	it('the linear dy and the true follow agree to first order and differ by O(dx²)', () => {
		for (const rel of RELATIONS) {
			const y = rel.branch(rel.at.x);
			const wide = sidesProbe(rel, rel.at.x, y, 0.2);
			const thin = sidesProbe(rel, rel.at.x, y, 0.1);
			const gapWide = Math.abs(wide.dyLinear - wide.dyExact);
			const gapThin = Math.abs(thin.dyLinear - thin.dyExact);
			expect(gapWide).toBeGreaterThan(gapThin);
			expect(gapThin / gapWide).toBeLessThan(0.6);
		}
	});
});

describe('implicit differentiation reproduces the derivative it never computed', () => {
	it('gives −Fx/Fy equal to the branch slope for every relation', () => {
		for (const rel of RELATIONS) {
			for (const x of [rel.domain[0] + 0.4, rel.at.x, rel.domain[1] - 0.4]) {
				const s = sidesProbe(rel, x, rel.branch(x), 0.01);
				expect(Math.abs(s.slope - s.branchSlope), `${rel.name} at x = ${x}`).toBeLessThan(1e-5);
			}
		}
	});

	it('lands on the closed forms the article quotes', () => {
		const circle = sidesProbe(RELATIONS[0], 3, 4, 0.01);
		expect(circle.slope).toBeCloseTo(-0.75, 12);
		const hyper = RELATIONS[2];
		expect(sidesProbe(hyper, 1, Math.SQRT2, 0.01).slope).toBeCloseTo(Math.SQRT1_2, 9);
		const ln = RELATIONS[3];
		expect(sidesProbe(ln, 2, Math.log(2), 0.01).slope).toBeCloseTo(0.5, 12);
		const sinY = RELATIONS[1];
		const y = Math.sqrt(2 / Math.sin(2));
		expect(sidesProbe(sinY, 2, y, 0.01).slope).toBeCloseTo(0.710137, 5);
	});

	it('solving for the follow-off-the-curve dy matches that slope', () => {
		for (const rel of RELATIONS) {
			const y = rel.branch(rel.at.x);
			const s = sidesProbe(rel, rel.at.x, y, 0.01);
			expect(s.dyLinear / s.dx).toBeCloseTo(s.slope, 9);
			expect(Number.isNaN(s.dyExact)).toBe(false);
		}
	});
});

describe('a step may not walk off the end of the curve', () => {
	it('shrinks a step that would leave the domain, and says so through the probe', () => {
		const circle = RELATIONS[0];
		// at x = 4.9 there is barely any room to the right…
		expect(clampedStep(circle, 4.9, 1)).toBeLessThan(0.2);
		// …and the probe reports the step it actually took, not the one that was asked for
		const s = sidesProbe(circle, 4.9, RELATIONS[0].branch(4.9), 1);
		expect(s.dx).toBeCloseTo(clampedStep(circle, 4.9, 1), 12);
		expect(Number.isFinite(s.dyExact)).toBe(true);
		// a step in the open middle is left alone
		expect(clampedStep(circle, 0, 0.5)).toBe(0.5);
	});

	it('never hands the figure a NaN dy anywhere along any curve', () => {
		for (const rel of RELATIONS) {
			for (let i = 0; i <= 20; i++) {
				const x = rel.domain[0] + ((rel.domain[1] - rel.domain[0]) * i) / 20;
				for (const dx of NUDGE_STEPS) {
					const s = sidesProbe(rel, x, rel.branch(x), dx);
					expect(Number.isFinite(s.dyExact), `${rel.name} at ${x.toFixed(2)} dx ${dx}`).toBe(true);
					expect(Number.isFinite(s.slope)).toBe(true);
				}
			}
		}
	});
});

describe('the ladder problem', () => {
	it('gives the foot exactly 4/3 m/s at the opening instant', () => {
		const rates = ladderRates(3, 4, -1);
		expect(rates.dxDt).toBeCloseTo(4 / 3, 12);
	});

	it('but a whole-second average says 1 — averages are not derivatives', () => {
		const rates = ladderRates(3, 4, -1);
		expect(rates.averageOver(1)).toBeCloseTo(1, 12);
		expect(rates.averageOver(0.01)).toBeCloseTo(1.328724, 5);
		expect(rates.averageOver(0.01)).toBeGreaterThan(rates.averageOver(0.1));
		expect(rates.averageOver(0.001)).toBeLessThan(rates.dxDt + 1e-4);
	});

	it('stays on the same equation the circle uses', () => {
		const follow = followBranch(RELATIONS[0], 3, 4, -0.5);
		expect(2.5 * 2.5 + (4 + follow) * (4 + follow)).toBeCloseTo(25, 9);
		expect(follow).toBeGreaterThan(0); // sliding the foot inward lifts the top
	});
});
