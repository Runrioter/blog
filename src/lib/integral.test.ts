import { describe, expect, it } from 'vitest';
import {
	COUNTS,
	INTEGRAL_PRESETS,
	SLIVER_STEPS,
	antiderivative,
	areaAt,
	bracket,
	errorRatio,
	exact,
	presetById,
	riemann,
	sliver,
	travelledDistance,
	zeroCrossings,
	type IntegralPreset
} from './integral.ts';

const byId = (id: string): IntegralPreset => presetById(id);

describe('the antiderivative each preset ships with', () => {
	it('really differentiates back to the velocity', () => {
		for (const preset of INTEGRAL_PRESETS) {
			for (const t of [preset.a, preset.mark, (preset.a + preset.b) / 2, preset.b - 0.1]) {
				const h = 1e-6;
				const measured = (preset.V(t + h) - preset.V(t - h)) / (2 * h);
				expect(Math.abs(measured - preset.v(t)), `${preset.id} at t = ${t}`).toBeLessThan(1e-4);
			}
		}
	});

	it('gives the source’s own totals', () => {
		// 4·64 − 512/3 = 256/3: the car covers 85⅓ metres
		expect(exact(byId('car'))).toBeCloseTo(256 / 3, 12);
		// 20·8 − 1.25·64 = 80
		expect(exact(byId('ramp'))).toBeCloseTo(80, 12);
		// t⁴/2 − 2t³/3 at 1.5 = 0.28125
		expect(exact(byId('backwards'))).toBeCloseTo(0.28125, 12);
	});
});

describe('rectangles walking onto the area', () => {
	it('converges for every preset and every rule', () => {
		for (const preset of INTEGRAL_PRESETS) {
			for (const rule of ['left', 'mid'] as const) {
				let gap = Infinity;
				for (const n of COUNTS) {
					const next = Math.abs(riemann(preset, n, rule) - exact(preset));
					// the cubic preset's left sum is briefly worse at n = 2 (its ends disagree), so the
					// monotone part of the story only starts once the slices are thin
					if (n >= 4)
						expect(next, `${preset.id} ${rule} n = ${n}`).toBeLessThanOrEqual(gap + 1e-12);
					gap = next;
				}
				// 128 slices is plenty for the two curved presets; the straight line only halves its error
				// the two presets whose ends disagree converge only linearly, so 128 slices still leave a
				// visible (and honest) error; the parabola is down to a few thousandths
				const linear = rule === 'left' && preset.id !== 'car';
				expect(gap, `${preset.id} ${rule} at n = 128`).toBeLessThan(linear ? 1 : 0.01);
			}
		}
	});

	it('quarters the error on the symmetric parabola, and merely halves it when the ends disagree', () => {
		// the car returns to 0 at both ends, so the leading error term vanishes and the h² term shows
		for (const n of [1, 2, 4, 8, 16]) {
			expect(errorRatio(byId('car'), n, 'left'), `car n = ${n}`).toBeCloseTo(4, 1);
			expect(errorRatio(byId('car'), n, 'mid'), `car mid n = ${n}`).toBeCloseTo(4, 1);
		}
		// a straight line's left-rule error is exactly (b − a)·(v(a) − v(b)) ÷ (2n): it halves, never quarters
		for (const n of [8, 16, 32]) {
			expect(errorRatio(byId('ramp'), n, 'left'), `ramp n = ${n}`).toBeCloseTo(2, 2);
		}
		// the cubic's ends disagree too, so its ratio creeps toward 2 from below
		expect(errorRatio(byId('backwards'), 64, 'left')).toBeCloseTo(2, 1);
	});

	it('makes the midpoint rule exact on a straight line, and twice as good on a parabola', () => {
		const ramp = byId('ramp');
		for (const n of [1, 2, 4, 8]) {
			expect(riemann(ramp, n, 'mid'), `ramp n = ${n}`).toBeCloseTo(80, 12);
		}
		// the source's own slice: v(1) = 7 over dt = 0.25 is 1.75 metres
		const car = byId('car');
		expect(car.v(1)).toBe(7);
		expect(car.v(1.25)).toBeCloseTo(8.4375, 12);
		expect(car.v(1) * 0.25).toBeCloseTo(1.75, 12);
		// left and midpoint errors are equal in size and opposite in sign for a quadratic
		for (const n of [1, 2, 4, 8]) {
			const left = riemann(car, n, 'left') - exact(car);
			const mid = riemann(car, n, 'mid') - exact(car);
			expect(left, `car n = ${n}`).toBeLessThan(0);
			expect(mid, `car n = ${n}`).toBeGreaterThan(0);
			expect(Math.abs(mid / left)).toBeCloseTo(0.5, 6);
		}
	});

	it('is symmetric for the car, so left and right sums agree', () => {
		const car = byId('car');
		for (const n of [2, 4, 8, 16]) {
			const dt = 8 / n;
			let right = 0;
			for (let i = 0; i < n; i++) right += car.v(i * dt + dt) * dt;
			expect(right).toBeCloseTo(riemann(car, n, 'left'), 12);
		}
	});
});

describe('the area function and its slope', () => {
	it('starts at zero and grows to the whole integral', () => {
		for (const preset of INTEGRAL_PRESETS) {
			expect(areaAt(preset, preset.a)).toBeCloseTo(0, 12);
			expect(areaAt(preset, preset.b)).toBeCloseTo(exact(preset), 12);
		}
	});

	it('has a slope equal to the height of the graph, measured with a real dT', () => {
		const car = byId('car');
		for (const T of [1, 2, 4, 6]) {
			let gap = Infinity;
			for (const dT of SLIVER_STEPS) {
				const s = sliver(car, T, dT);
				const next = Math.abs(s.measuredSlope - s.height);
				expect(next, `T = ${T}, dT = ${dT}`).toBeLessThan(gap);
				gap = next;
			}
			expect(gap, `T = ${T}`).toBeLessThan(0.05);
		}
	});

	it('predicts the sliver with v(T)·dT, off by exactly half of v′·dT²', () => {
		const car = byId('car');
		for (const T of [1, 4, 6]) {
			// expanding the quadratic: grown = v(T)·dT + v′(T)·dT² ÷ 2 + v″·dT³ ÷ 6, with v′ = 8 − 2T
			const slope = 8 - 2 * T;
			for (const dT of [0.5, 0.1, 0.01]) {
				const s = sliver(car, T, dT);
				expect(s.grown - s.predicted, `T = ${T}, dT = ${dT}`).toBeCloseTo(
					(slope * dT * dT) / 2 - dT ** 3 / 3,
					12
				);
				// and the rectangle is right to first order, which is all the theorem needs: the relative
				// error is O(dT), so it vanishes as the nudge does
				const relative = Math.abs(s.grown / s.predicted - 1);
				expect(relative, `T = ${T}, dT = ${dT}`).toBeLessThan(
					(0.5 * Math.abs(slope) * dT + (dT * dT) / 3) / Math.abs(s.height) + 1e-12
				);
				// at T = 1 the height is only 7, so a 0.01 nudge still leaves about 0.4% — the point is the trend
				if (dT <= 0.01) expect(relative).toBeLessThan(0.01);
			}
		}
	});
});

describe('the +C cancels out of a definite integral', () => {
	it('leaves F(b) − F(a) untouched for any constant', () => {
		for (const preset of INTEGRAL_PRESETS) {
			for (const C of [-500, -37, 0, 12.5, 1e6]) {
				expect(bracket(preset, C), `${preset.id} C = ${C}`).toBeCloseTo(exact(preset), 9);
			}
		}
	});

	it('shifts the antiderivative itself, which is why the constant has to be pinned by something else', () => {
		const car = byId('car');
		expect(antiderivative(car, 7, 0) - antiderivative(car, 7, 40)).toBeCloseTo(-40, 12);
		// the source's worked example: the area from 1 to 7 is 78
		expect(bracket(car, 0, 1, 7)).toBeCloseTo(78, 12);
	});
});

describe('signed area versus distance actually travelled', () => {
	it('counts the part below the axis as negative', () => {
		const back = byId('backwards');
		expect(exact(back, 0, 1)).toBeCloseTo(-1 / 6, 12);
		expect(exact(back, 1, 1.5)).toBeCloseTo(0.28125 + 1 / 6, 12);
		// net displacement is smaller than the distance driven, because the car reversed first
		expect(exact(back)).toBeGreaterThan(0);
		expect(travelledDistance(back)).toBeGreaterThan(Math.abs(exact(back)));
		expect(travelledDistance(back)).toBeCloseTo(1 / 6 + (0.28125 + 1 / 6), 3);
	});

	it('finds the input where the car is back where it started', () => {
		const back = byId('backwards');
		const crossings = zeroCrossings(back);
		expect(crossings.length).toBeGreaterThan(0);
		// the source's quiz: 2t³ − 2t² integrates to zero at t = 4/3
		expect(areaAt(back, 4 / 3)).toBeCloseTo(0, 12);
	});

	it('agrees with the net area when the graph never dips below the axis', () => {
		const car = byId('car');
		expect(travelledDistance(car)).toBeCloseTo(exact(car), 2);
		expect(zeroCrossings(car).filter((t) => t > 0.001 && t < 7.999)).toEqual([]);
	});
});
