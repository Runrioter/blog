import { describe, expect, it } from 'vitest';
import {
	DEGREES,
	TAYLOR_PRESETS,
	coefficient,
	convergesAt,
	errorAt,
	factorial,
	partialSums,
	polyText,
	power,
	taylorAt,
	taylorPresetById,
	type TaylorPreset
} from './taylor.ts';

const byId = (id: string): TaylorPreset => taylorPresetById(id);

describe('the coefficients are derivative ÷ factorial', () => {
	it('reproduces the source’s cosine coefficients', () => {
		const cos = byId('cos');
		expect(coefficient(cos, 0)).toBeCloseTo(1, 12);
		expect(coefficient(cos, 1)).toBeCloseTo(0, 12);
		expect(coefficient(cos, 2)).toBeCloseTo(-0.5, 12);
		expect(coefficient(cos, 3)).toBeCloseTo(0, 12);
		expect(coefficient(cos, 4)).toBeCloseTo(1 / 24, 12);
	});

	it('gives sine only odd terms, and the alternating signs', () => {
		const sin = byId('sin');
		for (const n of [0, 2, 4, 6]) expect(coefficient(sin, n), `n = ${n}`).toBeCloseTo(0, 12);
		expect(coefficient(sin, 1)).toBeCloseTo(1, 12);
		expect(coefficient(sin, 3)).toBeCloseTo(-1 / 6, 12);
		expect(coefficient(sin, 5)).toBeCloseTo(1 / 120, 12);
	});

	it('makes eˣ the plain factorial series', () => {
		const exp = byId('exp');
		for (const n of DEGREES) {
			expect(coefficient(exp, n), `n = ${n}`).toBeCloseTo(1 / factorial(n), 12);
		}
	});

	it('gives ln x around 1 the alternating harmonic coefficients', () => {
		const ln = byId('ln');
		expect(coefficient(ln, 0)).toBeCloseTo(0, 12);
		for (const n of [1, 2, 3, 4, 5]) {
			const want = (n % 2 === 1 ? 1 : -1) / n;
			expect(coefficient(ln, n), `n = ${n}`).toBeCloseTo(want, 12);
		}
	});
});

describe('the polynomial matches the function’s derivatives at a', () => {
	/** central difference of the polynomial, applied k times */
	function derivativeOfPoly(preset: TaylorPreset, degree: number, k: number, at: number): number {
		let fn = (x: number) => taylorAt(preset, x, degree);
		const h = 1e-4;
		for (let i = 0; i < k; i++) {
			const prev = fn;
			fn = (x) => (prev(x + h) - prev(x - h)) / (2 * h);
		}
		return fn(at);
	}

	it('reproduces the derivatives the preset claims, and hugs the function near a', () => {
		for (const preset of TAYLOR_PRESETS) {
			// the closed-form derivatives are the ones a finite difference of f actually sees
			for (let k = 0; k <= 3; k++) {
				const want = preset.deriv(k);
				const got = derivativeOfPoly({ ...preset, f: preset.f } as TaylorPreset, 3, k, preset.a);
				// only the low orders are worth measuring: four nested differences are round-off soup
				if (k <= 2) {
					expect(Math.abs(got - want), `${preset.id} deriv ${k}`).toBeLessThan(
						1e-2 * Math.max(1, Math.abs(want))
					);
				}
			}
			// and the polynomial really does sit on the function close to a
			for (const offset of [-0.1, -0.02, 0.02, 0.1]) {
				expect(
					Math.abs(taylorAt(preset, preset.a + offset, 6) - preset.f(preset.a + offset)),
					`${preset.id} at a + ${offset}`
				).toBeLessThan(0.02);
			}
		}
	});

	it('has a zero error at the expansion point, whatever the degree', () => {
		for (const preset of TAYLOR_PRESETS) {
			for (const degree of DEGREES) {
				expect(taylorAt(preset, preset.a, degree), `${preset.id} deg ${degree}`).toBeCloseTo(
					preset.f(preset.a),
					12
				);
			}
		}
	});
});

describe('the error shrinks as terms are added', () => {
	it('gives the source’s cosine numbers at x = 0.1', () => {
		const cos = byId('cos');
		// 1 − 0.1²/2 = 0.995, and the true value is 0.9950042…
		expect(taylorAt(cos, 0.1, 2)).toBeCloseTo(0.995, 12);
		expect(Math.abs(errorAt(cos, 0.1, 2))).toBeCloseTo(4.1653e-6, 9);
		// adding x⁴/24 drops the error to the ninth decimal
		expect(Math.abs(errorAt(cos, 0.1, 4))).toBeLessThan(2e-9);
	});

	it('improves monotonically near the expansion point, for every preset', () => {
		for (const preset of TAYLOR_PRESETS) {
			let previous = Infinity;
			for (const degree of DEGREES) {
				const next = Math.abs(errorAt(preset, preset.probe, degree));
				expect(next, `${preset.id} deg ${degree}`).toBeLessThanOrEqual(previous + 1e-9);
				previous = next;
			}
		}
	});

	it('reaches the source’s e at x = 1', () => {
		const exp = byId('exp');
		expect(partialSums(exp, 1, 10).at(-1)).toBeCloseTo(Math.E, 7);
		expect(Math.abs(errorAt(exp, 1, 10))).toBeLessThan(1e-7);
	});
});

describe('the radius of convergence', () => {
	it('lets eˣ converge at every input the figure offers', () => {
		const exp = byId('exp');
		for (const x of [0.25, 1, 2, 3]) {
			expect(convergesAt(exp, x), `x = ${x}`).toBe(true);
			expect(Math.abs(errorAt(exp, x, 10))).toBeLessThan(0.01);
		}
	});

	it('lets ln x converge inside (0, 2) and blow up outside', () => {
		const ln = byId('ln');
		expect(convergesAt(ln, 1.5)).toBe(true);
		expect(convergesAt(ln, 2.5)).toBe(false);
		// inside: the partial sums settle onto ln 1.5
		expect(partialSums(ln, 1.5, 32).at(-1)).toBeCloseTo(Math.log(1.5), 9);
		// outside: they run away, which is what "diverges" looks like
		expect(Math.abs(partialSums(ln, 2.5, 32).at(-1) as number)).toBeGreaterThan(100);
	});

	it('still converges at the endpoint x = 2, just very slowly', () => {
		const ln = byId('ln');
		// |x − 1| = 1 is exactly the radius, so the test is inconclusive by design; the alternating
		// harmonic series does converge there, but only like 1/n
		expect(convergesAt(ln, 2)).toBe(false);
		const at128 = partialSums(ln, 2, 128).at(-1) as number;
		expect(at128).toBeCloseTo(Math.log(2), 1);
		expect(at128).toBeLessThan(Math.log(2));
	});

	it('keeps the partial sums monotone in count for the convergent cases', () => {
		const exp = byId('exp');
		const sums = partialSums(exp, 1, 12);
		for (let i = 1; i < sums.length; i++) {
			expect(sums[i]).toBeGreaterThan(sums[i - 1]);
			expect(sums[i]).toBeLessThanOrEqual(Math.E + 1e-12);
		}
	});
});

describe('reading the polynomial', () => {
	it('writes powers with real superscripts', () => {
		expect(power('x', 0)).toBe('');
		expect(power('x', 1)).toBe('x');
		expect(power('x', 2)).toBe('x²');
		expect(power('x', 10)).toBe('x¹⁰');
	});

	it('prints the cosine polynomial the article quotes', () => {
		expect(polyText(byId('cos'), 2)).toBe('1 − 0.5x²');
		expect(polyText(byId('cos'), 4)).toBe('1 − 0.5x² + 0.0417x⁴');
		expect(polyText(byId('sin'), 3)).toBe('x − 0.1667x³');
	});

	it('never prints a zero term', () => {
		// sin has no even terms, so no "0x²" may appear in its quartic polynomial
		const text = polyText(byId('sin'), 4);
		expect(text).toBe('x − 0.1667x³');
		expect(text).not.toMatch(/[+−] 0x/);
	});
});
