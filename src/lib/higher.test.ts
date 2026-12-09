import { describe, expect, it } from 'vitest';
import {
	DX_STEPS,
	STACK_PRESETS,
	bend,
	fractionToInput,
	ladder,
	measuredBend,
	measuredSlope,
	rungCount,
	stackPresetById,
	twoSteps,
	type StackPreset
} from './higher.ts';

const byId = (id: string): StackPreset => stackPresetById(id);

describe('the derivative ladder each preset ships with', () => {
	it('is a real ladder: every rung differentiates into the next', () => {
		for (const preset of STACK_PRESETS) {
			for (let i = 1; i < rungCount(preset); i++) {
				for (const x of [preset.a + 0.1, preset.start, preset.b - 0.1]) {
					const h = 1e-6;
					const prev = preset.rungs[i - 1].f;
					const measured = (prev(x + h) - prev(x - h)) / (2 * h);
					expect(
						Math.abs(measured - preset.rungs[i].f(x)),
						`${preset.id} rung ${i} at ${x}`
					).toBeLessThan(1e-3);
				}
			}
		}
	});

	it('agrees with the measured first and second derivatives', () => {
		for (const preset of STACK_PRESETS) {
			for (const x of [preset.start, preset.a + 0.3, preset.b - 0.3]) {
				expect(measuredSlope(preset, x), `${preset.id} f′ at ${x}`).toBeCloseTo(
					preset.rungs[1].f(x),
					4
				);
				expect(measuredBend(preset, x), `${preset.id} f″ at ${x}`).toBeCloseTo(
					preset.rungs[2].f(x),
					3
				);
			}
		}
	});

	it('gives the source’s spaceship numbers', () => {
		const ship = byId('ship');
		// s = t⁴ − 4t³ + 6t², so v = 4t³ − 12t² + 12t, a = 12t² − 24t + 12, j = 24t − 24
		expect(ladder(ship, 0)).toEqual([0, 0, 12, -24]);
		expect(ladder(ship, 1)).toEqual([3, 4, 0, 0]);
		expect(ladder(ship, 2)).toEqual([8, 8, 12, 24]);
		// a = 12(t − 1)² never goes negative: the dip at t = 1 is a minimum, not a change of sign
		for (let t = 0; t <= 3; t += 0.05) {
			expect(ship.rungs[2].f(t)).toBeGreaterThanOrEqual(-1e-12);
		}
	});

	it('keeps the braking car at constant acceleration and zero jerk', () => {
		const brake = byId('brake');
		for (const t of [0, 1, 2, 3, 4]) {
			expect(brake.rungs[2].f(t)).toBe(-5);
			expect(brake.rungs[3].f(t)).toBe(0);
		}
	});
});

describe('what the bottom rung says about the shape', () => {
	it('reads the sign of f″ as the direction of the bend', () => {
		const cubic = byId('cubic');
		expect(bend(cubic, -1)).toBe('down');
		expect(bend(cubic, 0)).toBe('flat');
		expect(bend(cubic, 1)).toBe('up');
	});

	it('calls a zero that is only round-off flat, not a bend', () => {
		const sine = byId('sine');
		expect(bend(sine, 0)).toBe('flat');
		expect(bend(sine, Math.PI)).toBe('flat');
		expect(bend(sine, Math.PI / 2)).toBe('down');
	});

	it('matches the direction the curve actually bends', () => {
		// a positive second derivative means the slope grows: the secant after the point is steeper
		for (const preset of STACK_PRESETS) {
			for (const x of [preset.start, preset.a + 0.4, preset.b - 0.4]) {
				const where = bend(preset, x);
				if (where === 'flat') continue;
				const h = 0.05;
				const before = measuredSlope(preset, x - h);
				const after = measuredSlope(preset, x + h);
				expect(after - before > 0, `${preset.id} at ${x}`).toBe(where === 'up');
			}
		}
	});
});

describe('the two steps behind d²f ÷ dx²', () => {
	it('splits the motion into two changes and their difference', () => {
		const cubic = byId('cubic');
		const s = twoSteps(cubic, 1, 0.25);
		// f = x³ − 3x at 1, 1.25, 1.5
		expect(s.df1).toBeCloseTo(0.203125, 12);
		expect(s.df2).toBeCloseTo(0.671875, 12);
		expect(s.ddf).toBeCloseTo(0.46875, 12);
		expect(s.ratio).toBeCloseTo(7.5, 12);
		expect(s.exact).toBe(6);
		expect(s.error).toBeCloseTo(1.5, 12);
	});

	it('quarters d(df) when dx halves, because it is proportional to dx²', () => {
		// d(df) = f″·dx² + f‴·dx³ + …, so halving dx quarters the leading term and the ratio creeps up on
		// 4 from above; it is the *limit* that is exactly 4, not every rung of the ladder
		for (const preset of STACK_PRESETS) {
			// where f″ itself is zero the quadratic term is gone and the next one takes over (see below)
			if (Math.abs(preset.rungs[2].f(preset.start)) < 1e-9) continue;
			let previous = Infinity;
			for (let i = 1; i < DX_STEPS.length; i++) {
				const coarse = twoSteps(preset, preset.start, DX_STEPS[i - 1]);
				const fine = twoSteps(preset, preset.start, DX_STEPS[i]);
				if (Math.abs(coarse.ddf) < 1e-9) continue; // a straight line has nothing to quarter
				const gap = Math.abs(coarse.ddf / fine.ddf - 4);
				expect(gap, `${preset.id} at dx = ${DX_STEPS[i]}`).toBeLessThanOrEqual(previous + 1e-12);
				previous = gap;
			}
			expect(previous, `${preset.id} at the smallest dx`).toBeLessThan(0.25);
		}

		// the ship at t = 1 is the exception that proves the rule: acceleration and jerk are both zero
		// there, so d(df) falls like dx⁴ and halving dx divides it by sixteen instead of four
		const ship = byId('ship');
		const coarse = twoSteps(ship, 1, 0.25);
		const fine = twoSteps(ship, 1, 0.125);
		expect(coarse.ddf / fine.ddf).toBeCloseTo(16, 6);
	});

	it('walks d(df) ÷ dx² onto f″, with an error that only halves', () => {
		for (const preset of STACK_PRESETS) {
			let error = Infinity;
			for (const dx of DX_STEPS) {
				const s = twoSteps(preset, preset.start, dx);
				expect(Math.abs(s.error), `${preset.id} at dx = ${dx}`).toBeLessThanOrEqual(error + 1e-12);
				error = Math.abs(s.error);
			}
			// the leftover is f‴·dx, so it is only small once dx is: 6 × 0.03125 = 0.1875 for the cubic
			expect(error, `${preset.id} at the smallest dx`).toBeLessThan(0.2);
		}
		// halving dx halves the error: the leading correction is f‴·dx
		const cubic = byId('cubic');
		for (const dx of [0.25, 0.125, 0.0625]) {
			const coarse = Math.abs(twoSteps(cubic, 1, dx).error);
			const fine = Math.abs(twoSteps(cubic, 1, dx / 2).error);
			expect(coarse / fine).toBeCloseTo(2, 2);
		}
	});

	it('is exact for a parabola, and off by exactly f‴·dx for a cubic', () => {
		const brake = byId('brake');
		// s = 20t − 2.5t² is a parabola, so the second difference is exactly f″
		for (const dx of DX_STEPS) {
			expect(twoSteps(brake, 2, dx).ratio).toBeCloseTo(-5, 9);
		}
		// a cubic keeps a leftover of exactly f‴·dx, which is why the limit is needed at all
		const cubic = byId('cubic');
		const third = cubic.rungs[3].f(1);
		for (const dx of DX_STEPS) {
			expect(twoSteps(cubic, 1, dx).error / dx).toBeCloseTo(third, 9);
		}
	});
});

describe('marker positions', () => {
	it('maps a slider fraction into the preset window', () => {
		const cubic = byId('cubic');
		expect(fractionToInput(cubic, 0)).toBeCloseTo(cubic.a, 12);
		expect(fractionToInput(cubic, 1)).toBeCloseTo(cubic.b, 12);
		expect(fractionToInput(cubic, 0.5)).toBeCloseTo(0, 12);
	});
});
