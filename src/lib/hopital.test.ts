import { describe, expect, it } from 'vitest';
import {
	DX_STEPS,
	HOPITAL_PRESETS,
	LADDER_PRESETS,
	NUDGE_PRESETS,
	canApply,
	formAt,
	measuredRatio,
	probe,
	ratioAt,
	slopeRatio,
	stepValue,
	stepsNeeded,
	zeroOverZero,
	type RatioPreset
} from './hopital.ts';

function byId(id: string): RatioPreset {
	const found = HOPITAL_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown preset ${id}`);
	return found;
}

/** central difference of a rung, used to audit the hand-written derivative ladders */
function measuredDerivative(preset: RatioPreset, which: 'num' | 'den', level: number, x: number) {
	const h = 1e-5;
	const prev = preset[which][level - 1];
	return (prev.f(x + h) - prev.f(x - h)) / (2 * h);
}

/** the fraction one rung draws, a nudge away from the hole */
function rungRatio(preset: RatioPreset, level: number, h: number): number {
	const value = ratioAt(preset, level, preset.at + h);
	if (value === null) throw new Error(`${preset.id} level ${level} has no value at ${h}`);
	return value;
}

describe('every chapter 10 hole really is zero over zero', () => {
	it('has both ladders crossing the axis at the troublesome input', () => {
		for (const preset of HOPITAL_PRESETS) {
			const at = formAt(preset, 0);
			expect(at, preset.id).not.toBeNull();
			if (!at) continue;
			expect(Math.abs(at.num), `${preset.id} numerator`).toBeLessThan(1e-9);
			expect(Math.abs(at.den), `${preset.id} denominator`).toBeLessThan(1e-9);
			expect(zeroOverZero(preset, 0), preset.id).toBe(true);
		}
	});

	it('never writes a derivative that a finite difference denies', () => {
		for (const preset of HOPITAL_PRESETS) {
			for (const which of ['num', 'den'] as const) {
				for (let level = 1; level < preset[which].length; level++) {
					for (const x of [preset.at, preset.at + 0.25, preset.at - 0.25]) {
						const want = preset[which][level].f(x);
						if (!Number.isFinite(want)) continue;
						const got = measuredDerivative(preset, which, level, x);
						expect(Math.abs(got - want), `${preset.id} ${which} rung ${level}`).toBeLessThan(1e-3);
					}
				}
			}
		}
	});
});

describe('how many applications a hole takes', () => {
	it('counts the rungs, matching what the figures claim', () => {
		expect(stepsNeeded(byId('sinc-pi'))).toBe(1);
		expect(stepsNeeded(byId('cube-line'))).toBe(1);
		expect(stepsNeeded(byId('sinc'))).toBe(1);
		expect(stepsNeeded(byId('ln'))).toBe(1);
		expect(stepsNeeded(byId('sqrt25'))).toBe(1);
		expect(stepsNeeded(byId('one-cos'))).toBe(2);
		expect(stepsNeeded(byId('x-minus-sin'))).toBe(3);
	});

	it('refuses to hand back a number while the bottom slope is still zero', () => {
		for (const id of ['one-cos', 'x-minus-sin']) {
			const preset = byId(id);
			expect(stepValue(preset, 0), id).toBeNull();
			expect(slopeRatio(preset, 0), id).toBeNull();
			expect(zeroOverZero(preset, 1), `${id} level 1`).toBe(true);
			// one more application is allowed, and that is exactly what the figure's button does
			expect(canApply(preset, 0), id).toBe(true);
		}
	});

	it('stops on |x| ÷ x because the numerator has no tangent there', () => {
		const preset = byId('abs-over-x');
		expect(stepsNeeded(preset)).toBeNull();
		expect(canApply(preset, 0)).toBe(false);
		expect(preset.block).toContain('没有切线');
		// and the fraction really is a jump: ±1 forever, however close you get
		for (const h of DX_STEPS) {
			expect(measuredRatio(preset, h)).toBe(1);
			expect(measuredRatio(preset, -h)).toBe(-1);
		}
	});

	it('offers exactly the two preset families the figures need', () => {
		expect(NUDGE_PRESETS.map((p) => p.id)).toEqual([
			'sinc-pi',
			'cube-line',
			'sinc',
			'ln',
			'sqrt25'
		]);
		expect(LADDER_PRESETS.map((p) => p.id)).toEqual([
			'sinc-pi',
			'one-cos',
			'x-minus-sin',
			'abs-over-x'
		]);
	});
});

describe('the slope ratio is the height of the hole', () => {
	it('matches the fraction measured a nudge away, and keeps matching as dx shrinks', () => {
		for (const preset of HOPITAL_PRESETS) {
			if (preset.answer === null) continue;
			const slopes = slopeRatio(preset, 0);
			// for the multi-rung holes the first application is still 0 ÷ 0, so compare with the answer
			if (slopes !== null) expect(slopes, preset.id).toBeCloseTo(preset.answer, 9);

			let gap = Infinity;
			for (const dx of [0.1, 0.05, 0.02, 0.01, 0.005, 0.002]) {
				const measured = measuredRatio(preset, dx);
				expect(measured, preset.id).not.toBeNull();
				if (measured === null) continue;
				const next = Math.abs(measured - preset.answer);
				expect(next, `${preset.id} at dx = ${dx}`).toBeLessThan(gap);
				gap = next;
			}
			expect(gap, preset.id).toBeLessThan(0.01);
		}
	});

	it('lands on the source’s own numbers', () => {
		expect(slopeRatio(byId('sinc-pi'))).toBeCloseTo(-Math.PI / 2, 12);
		expect(slopeRatio(byId('sinc'))).toBeCloseTo(1, 12);
		// the two holes that need more than one application, at their last rung
		expect(stepValue(byId('one-cos'), 1)).toBeCloseTo(0.5, 12);
		expect(stepValue(byId('x-minus-sin'), 2)).toBeCloseTo(1 / 6, 12);
	});

	it('agrees with chapter 9’s factored hole and chapter 8’s rationalised one', () => {
		// the same hole chapter 9 studied through ε–δ now answers with a ratio of slopes
		expect(slopeRatio(byId('cube-line'))).toBeCloseTo(3, 12);
		// and this is the exercise answer chapter 8 got by multiplying by the conjugate
		expect(slopeRatio(byId('sqrt25'))).toBeCloseTo(0.1, 12);
	});

	it('walks onto the same height on every rung of a deep ladder', () => {
		// only for ladders whose hole is flatter than first order: a one-step hole like sin(πx) ÷ (x² − 1)
		// converges linearly, so its upper rung is still visibly off the limit at h = 0.005
		for (const preset of [byId('one-cos'), byId('x-minus-sin')]) {
			if (preset.answer === null) continue;
			const levels = Math.min(preset.num.length, preset.den.length);
			for (let level = 0; level < levels; level++) {
				expect(rungRatio(preset, level, 0.005), `${preset.id} level ${level}`).toBeCloseTo(
					preset.answer,
					4
				);
			}
		}
	});
});

describe('measuring one nudge on both curves', () => {
	it('splits each increment into slope times the shared dx', () => {
		for (const preset of NUDGE_PRESETS) {
			for (const dx of [0.5, 0.1, -0.02]) {
				const p = probe(preset, dx);
				expect(p.slopes, preset.id).not.toBeNull();
				if (!p.slopes) continue;
				expect(p.numLinear).toBeCloseTo(p.slopes.num * dx, 12);
				expect(p.denLinear).toBeCloseTo(p.slopes.den * dx, 12);
			}
		}
	});

	it('gets closer to that linear part every time dx is halved', () => {
		for (const preset of NUDGE_PRESETS) {
			let error = Infinity;
			for (const dx of [0.5, 0.1, 0.02, 0.005, 0.001]) {
				const p = probe(preset, dx);
				const next = Math.abs(p.numInc - p.numLinear) + Math.abs(p.denInc - p.denLinear);
				expect(next, `${preset.id} at dx = ${dx}`).toBeLessThan(error);
				error = next;
			}
			expect(error).toBeLessThan(1e-4);
		}
	});

	it('lets the shared dx cancel: both ratios end at the same number', () => {
		for (const preset of NUDGE_PRESETS) {
			let gap = Infinity;
			for (const dx of [0.1, 0.02, 0.005, 0.001]) {
				const p = probe(preset, dx);
				expect(p.ratioMeasured, preset.id).not.toBeNull();
				expect(p.ratioSlopes, preset.id).not.toBeNull();
				if (p.ratioMeasured === null || p.ratioSlopes === null) continue;
				const next = Math.abs(p.ratioMeasured - p.ratioSlopes);
				expect(next, `${preset.id} at dx = ${dx}`).toBeLessThan(gap);
				gap = next;
			}
			expect(gap).toBeLessThan(5e-3);
		}
	});
});

describe('the ratio curve each rung draws', () => {
	it('is undefined at the hole on the bottom rung, and answers there on the deepest one', () => {
		for (const preset of HOPITAL_PRESETS) {
			// level 0 is exactly the meaningless 0 ÷ 0 — no value, which is why the hole exists
			expect(ratioAt(preset, 0, preset.at), preset.id).toBeNull();
			if (preset.answer === null) continue;
			// plugging the troublesome input into the last rung is the whole rule, in one line
			const deep = Math.min(preset.num.length, preset.den.length) - 1;
			const value = ratioAt(preset, deep, preset.at);
			expect(value, preset.id).not.toBeNull();
			if (value !== null) expect(value, preset.id).toBeCloseTo(preset.answer, 9);
		}
	});

	it('keeps a value wherever the bottom does not vanish', () => {
		for (const preset of NUDGE_PRESETS) {
			expect(ratioAt(preset, 0, preset.at + preset.span)).not.toBeNull();
			expect(ratioAt(preset, 0, preset.at - preset.span)).not.toBeNull();
		}
	});
});
