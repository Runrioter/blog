import { describe, expect, it } from 'vitest';
import {
	DELTAS,
	ITERATIONS,
	NEG_PHI,
	PHI,
	STARTS,
	TRANSFORM_PRESETS,
	behaviour,
	clusterInputs,
	clusterOutputs,
	fixedDf,
	fixedFn,
	iterate,
	stability,
	stretch,
	transformPresetById,
	type TransformPreset
} from './transform.ts';

const byId = (id: string): TransformPreset => transformPresetById(id);

describe('the derivative as a stretch factor', () => {
	it('settles on f′ as the cluster shrinks, for every preset', () => {
		for (const preset of TRANSFORM_PRESETS) {
			for (const x of [preset.start, (preset.xMin + preset.xMax) / 2]) {
				let gap = Infinity;
				for (const delta of DELTAS) {
					const next = Math.abs(stretch(preset, x, delta) - preset.df(x));
					expect(next, `${preset.id} at ${x}, δ = ${delta}`).toBeLessThanOrEqual(gap + 1e-9);
					gap = next;
				}
				expect(gap, `${preset.id} at ${x}`).toBeLessThan(0.02);
			}
		}
	});

	it('reproduces the source’s x² numbers', () => {
		const square = byId('square');
		// stretch 2× at 1, 6× at 3, ½× at ¼, collapse at 0, and a flip at −2
		expect(stretch(square, 1, 1e-5)).toBeCloseTo(2, 4);
		expect(stretch(square, 3, 1e-5)).toBeCloseTo(6, 4);
		expect(stretch(square, 0.25, 1e-5)).toBeCloseTo(0.5, 4);
		expect(stretch(square, 0, 1e-5)).toBeCloseTo(0, 6);
		expect(stretch(square, -2, 1e-5)).toBeCloseTo(-4, 4);
	});

	it('keeps the sign, because a negative derivative flips the cluster over', () => {
		const square = byId('square');
		// inputs to the left of 0 land to the right of the image and vice versa
		const inputs = clusterInputs(-2, 0.1);
		const outputs = clusterOutputs(square, -2, 0.1);
		expect(inputs[0]).toBeLessThan(inputs[4]);
		expect(outputs[0]).toBeGreaterThan(outputs[4]);
		expect(stretch(square, -2, 0.1)).toBeLessThan(0);
	});

	it('names what the local picture looks like', () => {
		expect(behaviour(2)).toBe('stretch');
		expect(behaviour(0.5)).toBe('squish');
		expect(behaviour(-0.38)).toBe('flip');
		expect(behaviour(0)).toBe('collapse');
		expect(behaviour(0.01)).toBe('collapse');
	});
});

describe('the infinite fraction and its two fixed points', () => {
	it('has φ and −1/φ as fixed points of 1 + 1 ÷ x', () => {
		expect(fixedFn(PHI)).toBeCloseTo(PHI, 12);
		expect(fixedFn(NEG_PHI)).toBeCloseTo(NEG_PHI, 12);
		// and they are the only two: x = 1 + 1/x is x² − x − 1 = 0
		expect(PHI + NEG_PHI).toBeCloseTo(1, 12);
		expect(PHI * NEG_PHI).toBeCloseTo(-1, 12);
	});

	it('has |f′| < 1 at φ and |f′| > 1 at its little brother', () => {
		expect(fixedDf(PHI)).toBeCloseTo(-1 / PHI ** 2, 12);
		expect(Math.abs(fixedDf(PHI))).toBeLessThan(1);
		expect(stability(fixedDf(PHI))).toBe('stable');
		// −1 ÷ (1/φ)² = −φ² ≈ −2.618
		expect(fixedDf(NEG_PHI)).toBeCloseTo(-(PHI ** 2), 12);
		expect(Math.abs(fixedDf(NEG_PHI))).toBeGreaterThan(1);
		expect(stability(fixedDf(NEG_PHI))).toBe('unstable');
	});

	it('pulls every starting value onto φ', () => {
		for (const start of STARTS) {
			const sequence = iterate(start, 60);
			const last = sequence[sequence.length - 1];
			if (!Number.isFinite(last)) continue; // the start that lands on the pole
			expect(Math.abs(last - PHI), `start ${start}`).toBeLessThan(1e-6);
		}
	});

	it('pushes a point near the unstable fixed point away from it', () => {
		for (const eps of [1e-2, 1e-3, 1e-4]) {
			const sequence = iterate(NEG_PHI + eps, 4);
			const distance = Math.abs(sequence[1] - NEG_PHI);
			expect(distance, `eps ${eps}`).toBeGreaterThan(eps);
		}
	});

	it('stays put at φ, and only almost put at the unstable one', () => {
		// the stable fixed point absorbs round-off: twenty iterations do not move it
		for (const value of iterate(PHI, 20)) expect(value).toBeCloseTo(PHI, 12);
		// the unstable one amplifies round-off by |f′| ≈ 2.618 per step, so even the last bit of a double
		// grows — which is exactly why it is unstable
		const sequence = iterate(NEG_PHI, 20);
		const first = Math.abs(sequence[1] - NEG_PHI);
		const last = Math.abs(sequence[20] - NEG_PHI);
		expect(last).toBeGreaterThan(first);
	});

	it('reports the pole instead of pretending', () => {
		// starting at −0.5 gives f = −1, then 0, and 1 ÷ 0 is not a number
		const sequence = iterate(-0.5, ITERATIONS);
		expect(sequence.some((v) => !Number.isFinite(v))).toBe(true);
	});
});
