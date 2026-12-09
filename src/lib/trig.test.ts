import { describe, expect, it } from 'vitest';
import { DEG_TO_RAD, NUDGE_STEPS, TURN, anglePresets, probeWave, toRadians } from './trig';

/**
 * Chapter 4 puts measured slopes next to the unit-circle picture, so the limits the
 * prose claims have to be true of the printed numbers: Δsin ÷ dθ walks onto cos θ,
 * Δcos ÷ dθ walks onto −sin θ, and re-ruling the input in degrees scales every slope
 * by π/180 — which is the arithmetic behind "这些公式默认你在用弧度".
 */

describe('the nudge on the unit circle', () => {
	it('walks onto cos θ and −sin θ as the nudge shrinks', () => {
		for (const preset of anglePresets) {
			const sin = Math.sin(preset.theta);
			const cos = Math.cos(preset.theta);
			let lastSinError = Infinity;
			let lastCosError = Infinity;
			// the slider runs coarse → fine, so the error must fall every step
			for (const dTheta of NUDGE_STEPS) {
				const probe = probeWave(preset.theta, dTheta);
				const sinError = Math.abs(probe.sinRatio - cos);
				const cosError = Math.abs(probe.cosRatio + sin);
				expect(sinError).toBeLessThan(lastSinError);
				expect(cosError).toBeLessThan(lastCosError);
				lastSinError = sinError;
				lastCosError = cosError;
			}
			// and by the time dθ is small it is a working answer, not a vibe
			expect(probeWave(preset.theta, 0.01).sinRatio).toBeCloseTo(cos, 2);
			expect(probeWave(preset.theta, 0.01).cosRatio).toBeCloseTo(-sin, 2);
		}
	});

	it('is the numbers the article quotes, at π/6', () => {
		const probe = probeWave(Math.PI / 6, 0.01);
		expect(probe.sin).toBeCloseTo(0.5, 12);
		expect(probe.cos).toBeCloseTo(0.866025, 6);
		expect(probe.dSin).toBeCloseTo(0.008635, 6);
		expect(probe.sinRatio).toBeCloseTo(0.863511, 6);
		// the two waves trade: cosine's slope is minus sine, same nudge
		expect(probe.cosRatio).toBeCloseTo(-0.504322, 6);
		expect(probe.sinLimit).toBeCloseTo(Math.sqrt(3) / 2, 12);
		expect(probe.cosLimit).toBeCloseTo(-0.5, 12);
		// finer nudge, closer to the limit (and this is what the demo shows on screen)
		expect(probeWave(Math.PI / 6, 0.001).sinRatio).toBeCloseTo(0.865775, 6);
	});

	it('gives a flat slope at the top of the wave', () => {
		const peak = probeWave(Math.PI / 2, 0.01);
		expect(peak.sin).toBeCloseTo(1, 12);
		expect(peak.sinLimit).toBeCloseTo(0, 12);
		expect(peak.sinRatio).toBeCloseTo(-0.005, 6);
		// and cosine is falling as fast as it can there
		expect(peak.cosRatio).toBeCloseTo(-0.999983, 6);
		expect(peak.cosLimit).toBeCloseTo(-1, 12);
	});

	it('keeps the second quadrant honest: sine still climbs nowhere near cos', () => {
		const probe = probeWave((2 * Math.PI) / 3, 0.01);
		expect(probe.sin).toBeCloseTo(Math.sqrt(3) / 2, 6);
		expect(probe.cos).toBeCloseTo(-0.5, 6);
		expect(probe.sinRatio).toBeCloseTo(-0.504322, 6);
		expect(probe.cosRatio).toBeCloseTo(-0.863511, 6);
	});
});

describe('radians are what makes the formulas clean', () => {
	it('turns are 2π long in radians and 360 long in degrees', () => {
		expect(TURN.rad).toBeCloseTo(2 * Math.PI, 12);
		expect(TURN.deg).toBe(360);
		expect(toRadians(180, 'deg')).toBeCloseTo(Math.PI, 12);
		expect(toRadians(1, 'rad')).toBe(1);
		// a "unit step" of dθ is only a unit of arc length in radians
		expect(TURN.deg).not.toBeCloseTo(TURN.rad, 6);
	});

	it('shrinks every measured slope by π/180 when θ is counted in degrees', () => {
		const perRadian = probeWave(Math.PI / 6, 0.01, 'rad');
		const perDegree = probeWave(Math.PI / 6, 1, 'deg');
		expect(DEG_TO_RAD).toBeCloseTo(0.0174533, 7);
		expect(perDegree.sinLimit).toBeCloseTo((DEG_TO_RAD * Math.sqrt(3)) / 2, 10);
		expect(perRadian.sinLimit / perDegree.sinLimit).toBeCloseTo(180 / Math.PI, 6);
		// the measured degree slope is ~57× smaller than the same shape in radians
		expect(perDegree.sinRatio).toBeLessThan(0.02);
		expect(perDegree.sinRatio).toBeCloseTo(0.015038, 6);
		expect(perDegree.cosRatio).toBeCloseTo(-0.008858, 6);
	});
});
