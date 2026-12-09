import { describe, expect, it } from 'vitest';
import {
	AVERAGE_PRESETS,
	SAMPLE_COUNTS,
	averagePresetById,
	averageValue,
	countForSpacing,
	flattened,
	meanTangentSlope,
	sampleAverage,
	sampleError,
	sampleInputs,
	secantSlope,
	signedArea,
	tangents,
	width,
	type AveragePreset
} from './average.ts';

const byId = (id: string): AveragePreset => averagePresetById(id);

describe('the antiderivative each preset ships with', () => {
	it('differentiates back to the function', () => {
		for (const preset of AVERAGE_PRESETS) {
			for (const x of [preset.a, (preset.a + preset.b) / 2, preset.b - 1e-3]) {
				const h = 1e-6;
				const measured = (preset.F(x + h) - preset.F(x - h)) / (2 * h);
				expect(Math.abs(measured - preset.f(x)), `${preset.id} at ${x}`).toBeLessThan(1e-4);
			}
		}
	});
});

describe('area ÷ width', () => {
	it('gives the source’s numbers', () => {
		// ∫₀^π sin = 2, so the average height is 2/π ≈ 0.64
		expect(signedArea(byId('sine'))).toBeCloseTo(2, 12);
		expect(averageValue(byId('sine'))).toBeCloseTo(2 / Math.PI, 12);
		// the source's exercise: −x² + 4x − 3 on [1, 3] averages 2/3
		expect(signedArea(byId('parabola'))).toBeCloseTo(4 / 3, 12);
		expect(averageValue(byId('parabola'))).toBeCloseTo(2 / 3, 12);
	});

	it('is exactly the constant term for the symmetric cubic', () => {
		// 0.1x³ − 0.9x² + 1.8x + 4 is symmetric about (3, 4), so every window centred there averages 4
		expect(averageValue(byId('cubic'))).toBeCloseTo(4, 12);
		for (const n of SAMPLE_COUNTS) {
			expect(sampleAverage(byId('cubic'), n), `n = ${n}`).toBeCloseTo(4, 12);
		}
	});

	it('cancels the sine part over a whole year of daylight', () => {
		// a full period of the oscillation adds nothing, so the average is the offset
		expect(averageValue(byId('daylight'))).toBeCloseTo(12, 12);
		expect(sampleAverage(byId('daylight'), 2)).toBeCloseTo(12, 12);
	});

	it('flips the area but not the average when the bounds are swapped', () => {
		const sine = byId('sine');
		expect(signedArea(sine, sine.b, sine.a)).toBeCloseTo(-2, 12);
		// an average has no direction: both the area and the width change sign, so the ratio does not
		expect(averageValue(sine, sine.b, sine.a)).toBeCloseTo(2 / Math.PI, 12);
	});
});

describe('the discrete average walks onto the continuous one', () => {
	it('shrinks its error as n grows, for every preset', () => {
		for (const preset of AVERAGE_PRESETS) {
			let gap = Infinity;
			for (const n of SAMPLE_COUNTS) {
				const next = Math.abs(sampleError(preset, n));
				expect(next, `${preset.id} n = ${n}`).toBeLessThanOrEqual(gap + 1e-12);
				gap = next;
			}
			expect(gap, `${preset.id} at n = 128`).toBeLessThan(0.01);
		}
	});

	it('quarters the error when n doubles on a smooth curve (midpoint sampling)', () => {
		// a parabola is exactly quadratic, so its midpoint error is h²/24·f″ at every n
		for (const n of [2, 4, 8, 16]) {
			const coarse = Math.abs(sampleError(byId('parabola'), n));
			const fine = Math.abs(sampleError(byId('parabola'), n * 2));
			expect(coarse / fine, `parabola n = ${n}`).toBeCloseTo(4, 2);
		}
		// the sine only settles into that rate once the slices are small
		for (const n of [8, 16, 32]) {
			const coarse = Math.abs(sampleError(byId('sine'), n));
			const fine = Math.abs(sampleError(byId('sine'), n * 2));
			expect(coarse / fine, `sine n = ${n}`).toBeCloseTo(4, 1);
		}
	});

	it('samples the middle of each slice, so n samples cover the window exactly', () => {
		const sine = byId('sine');
		const inputs = sampleInputs(sine, 4);
		expect(inputs).toHaveLength(4);
		expect(inputs[0]).toBeCloseTo(Math.PI / 8, 12);
		expect(inputs[3]).toBeCloseTo((7 * Math.PI) / 8, 12);
		// the spacing is the window divided by n, which is how the source counts its samples
		expect(countForSpacing(sine, Math.PI / 4)).toBeCloseTo(4, 12);
	});
});

describe('the same number by the other two routes', () => {
	it('the secant slope of the antiderivative equals the average value', () => {
		for (const preset of AVERAGE_PRESETS) {
			expect(secantSlope(preset), preset.id).toBeCloseTo(averageValue(preset), 12);
		}
	});

	it('the mean of the tangent slopes closes in on the average value', () => {
		for (const preset of AVERAGE_PRESETS) {
			let gap = Infinity;
			for (const n of SAMPLE_COUNTS) {
				const next = Math.abs(meanTangentSlope(preset, n) - averageValue(preset));
				expect(next, `${preset.id} n = ${n}`).toBeLessThanOrEqual(gap + 1e-12);
				gap = next;
			}
			expect(gap, `${preset.id} at n = 128`).toBeLessThan(0.01);
		}
	});

	it('draws each tangent with the slope the function gives it', () => {
		const sine = byId('sine');
		for (const t of tangents(sine, 8)) {
			expect(t.slope).toBeCloseTo(sine.f(t.x), 12);
			expect(t.y).toBeCloseTo(sine.F(t.x), 12);
		}
	});
});

describe('the sand pile', () => {
	it('flattens to a rectangle with the same area and width', () => {
		for (const preset of AVERAGE_PRESETS) {
			const flat = flattened(preset);
			expect(flat.width).toBeCloseTo(width(preset), 12);
			expect(flat.height).toBeCloseTo(averageValue(preset), 12);
			expect(flat.width * flat.height, preset.id).toBeCloseTo(signedArea(preset), 9);
		}
	});

	it('is the plain average when the function is constant', () => {
		const flat = flattened({
			...byId('sine'),
			id: 'flat',
			f: () => 3,
			F: (x) => 3 * x,
			a: 0,
			b: 5
		});
		expect(flat.height).toBeCloseTo(3, 12);
		expect(flat.area).toBeCloseTo(15, 12);
	});
});
