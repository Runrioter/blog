import { describe, expect, it } from 'vitest';
import {
	AREA_PRESETS,
	RIGHT_ENDS,
	approximation,
	areaPresetById,
	leftover,
	leftoverRate,
	rectangle,
	tangentAt,
	trapezoid,
	triangle,
	trueArea,
	upToA,
	type AreaPreset
} from './area-triangle.ts';

const byId = (id: string): AreaPreset => areaPresetById(id);

describe('the pieces each preset ships with', () => {
	it('has an antiderivative and two derivatives that a finite difference agrees with', () => {
		for (const preset of AREA_PRESETS) {
			const h = 1e-6;
			for (const t of [preset.a, preset.a + 0.4, preset.hi - 0.2]) {
				if (t <= 0) continue;
				expect(
					Math.abs((preset.F(t + h) - preset.F(t - h)) / (2 * h) - preset.f(t)),
					`${preset.id} F′ at ${t}`
				).toBeLessThan(1e-4);
				expect(
					Math.abs((preset.f(t + h) - preset.f(t - h)) / (2 * h) - preset.d1(t)),
					`${preset.id} f′ at ${t}`
				).toBeLessThan(1e-4);
				expect(
					Math.abs((preset.d1(t + h) - preset.d1(t - h)) / (2 * h) - preset.d2(t)),
					`${preset.id} f″ at ${t}`
				).toBeLessThan(1e-4);
			}
		}
	});
});

describe('rectangle plus triangle is the trapezoid under the tangent', () => {
	it('adds up exactly, for every preset and every right end', () => {
		for (const preset of AREA_PRESETS) {
			for (const step of RIGHT_ENDS) {
				const x = preset.a + step;
				if (x > preset.hi) continue;
				expect(trapezoid(preset, x), `${preset.id} at ${x}`).toBeCloseTo(
					rectangle(preset, x) + triangle(preset, x),
					12
				);
				// and that sum is the area of the trapezoid bounded by the tangent line
				const areaUnderTangent = ((preset.f(preset.a) + tangentAt(preset, x)) / 2) * (x - preset.a);
				expect(trapezoid(preset, x), `${preset.id} trapezoid at ${x}`).toBeCloseTo(
					areaUnderTangent,
					12
				);
			}
		}
	});

	it('makes the triangle exactly half base times height', () => {
		for (const preset of AREA_PRESETS) {
			const x = preset.a + 0.5;
			const base = x - preset.a;
			const height = preset.d1(preset.a) * base;
			expect(triangle(preset, x), preset.id).toBeCloseTo(0.5 * base * height, 12);
		}
	});
});

describe('the three terms reproduce the area function at a', () => {
	it('matches A, A′ and A″ at the left end', () => {
		for (const preset of AREA_PRESETS) {
			const h = 1e-4;
			// A(a) is the constant term by construction
			expect(approximation(preset, preset.a), preset.id).toBeCloseTo(upToA(preset), 12);
			// A′ = f, so the approximation's slope at a is f(a)
			const slope =
				(approximation(preset, preset.a + h) - approximation(preset, preset.a - h)) / (2 * h);
			expect(slope, `${preset.id} slope`).toBeCloseTo(preset.f(preset.a), 3);
			// A″ = f′, so its curvature at a is f′(a)
			const bend =
				(approximation(preset, preset.a + h) -
					2 * approximation(preset, preset.a) +
					approximation(preset, preset.a - h)) /
				(h * h);
			expect(bend, `${preset.id} curvature`).toBeCloseTo(preset.d1(preset.a), 2);
		}
	});

	it('is exact at the left end, where the rectangle and triangle have no width', () => {
		for (const preset of AREA_PRESETS) {
			expect(leftover(preset, preset.a), preset.id).toBeCloseTo(0, 12);
		}
	});
});

describe('the leftover is the sliver between the curve and its tangent', () => {
	it('shrinks like (x − a)³, with f″(a) ÷ 6 in front', () => {
		for (const preset of AREA_PRESETS) {
			const rate = leftoverRate(preset);
			if (Math.abs(rate) < 1e-9) continue; // sin at 0: the cubic term is zero too
			let previous = Infinity;
			for (const step of [0.5, 0.25, 0.125, 0.0625]) {
				const gap = Math.abs(leftover(preset, preset.a + step) / step ** 3 - rate);
				expect(gap, `${preset.id} at step ${step}`).toBeLessThan(previous + 1e-12);
				previous = gap;
			}
			expect(previous, `${preset.id} at the smallest step`).toBeLessThan(0.05);
		}
	});

	it('is exactly (x − a)³ ÷ 3 for the parabola, where the cubic term is the last one', () => {
		const square = byId('square');
		for (const step of [0.5, 1, 1.5]) {
			expect(leftover(square, square.a + step)).toBeCloseTo(step ** 3 / 3, 12);
		}
	});

	it('has the sign the curvature asks for', () => {
		// convex (f″ > 0): the tangent sits below the curve, so the trapezoid undershoots
		const square = byId('square');
		expect(square.d2(square.a)).toBeGreaterThan(0);
		expect(leftover(square, square.a + 1)).toBeGreaterThan(0);
		// concave (f″ < 0): the tangent sits above, so the trapezoid overshoots
		const sqrt = byId('sqrt');
		expect(sqrt.d2(sqrt.a)).toBeLessThan(0);
		expect(leftover(sqrt, sqrt.a + 1)).toBeLessThan(0);
	});

	it('grows with the right end, for every preset', () => {
		for (const preset of AREA_PRESETS) {
			let previous = 0;
			for (const step of [0.25, 0.5, 1, 1.5]) {
				const x = preset.a + step;
				if (x > preset.hi) continue;
				const gap = Math.abs(leftover(preset, x));
				expect(gap, `${preset.id} at ${x}`).toBeGreaterThan(previous);
				previous = gap;
			}
		}
	});
});

describe('the source’s own numbers', () => {
	it('gives the parabola a leftover of exactly one third at x = 2', () => {
		const square = byId('square');
		// A(2) = 8/3, and 1/3 + 1 + 1 = 7/3
		expect(trueArea(square, 2)).toBeCloseTo(8 / 3, 12);
		expect(approximation(square, 2)).toBeCloseTo(7 / 3, 12);
		expect(leftover(square, 2)).toBeCloseTo(1 / 3, 12);
	});

	it('turns sin into the famous 1 − cos x ≈ x² ÷ 2', () => {
		const sin = byId('sin');
		// f(0) = 0, so the rectangle vanishes and only the triangle is left
		expect(rectangle(sin, 1)).toBe(0);
		expect(triangle(sin, 1)).toBeCloseTo(0.5, 12);
		expect(approximation(sin, 1)).toBeCloseTo(0.5, 12);
		expect(trueArea(sin, 1)).toBeCloseTo(1 - Math.cos(1), 12);
	});

	it('gives eᵗ the 1 + x + x² ÷ 2 we already knew', () => {
		const exp = byId('exp');
		expect(approximation(exp, 1)).toBeCloseTo(1 + 1 + 0.5, 12);
		expect(trueArea(exp, 1)).toBeCloseTo(Math.E, 12);
	});
});
