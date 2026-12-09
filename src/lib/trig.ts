/**
 * The arithmetic behind chapter 4 (三角函数的导数).
 *
 * Chapter 4's claim is geometric — the little nudge triangle on the unit circle is
 * similar to the big triangle that defines sin and cos — but both demos print
 * numbers, so those numbers come from here and `src/lib/trig.test.ts` checks them:
 * the finite nudge converges on cos θ, one step around a unit circle is 2π long, and
 * measuring θ in **degrees** shrinks every slope by π/180. That last identity is why
 * the chapter can say "导数公式在弧度制下才干净" as arithmetic rather than as taste.
 */

/** θ units: radians are the only choice where d(sin)/dθ = cos comes out clean. */
export type AngleUnit = 'rad' | 'deg';

/** Full turn, per unit — the number that makes radians the natural ruler. */
export const TURN: Record<AngleUnit, number> = { rad: 2 * Math.PI, deg: 360 };

/** π/180: how much a slope measured per degree is worth per radian. */
export const DEG_TO_RAD = Math.PI / 180;

/** dθ choices, coarse → fine (radians); a slider index so arrows reach both ends. */
export const NUDGE_STEPS = [0.5, 0.25, 0.1, 0.05, 0.01, 0.005];

/** A named angle on the unit circle, given in radians. */
export type AnglePreset = {
	id: string;
	/** Label shown on the button, e.g. 「π/6」. */
	name: string;
	theta: number;
	/** Degrees, spelled out so readers can place the angle on a clock face. */
	degrees: number;
};

export const anglePresets: AnglePreset[] = [
	{ id: '0', name: '0', theta: 0, degrees: 0 },
	{ id: 'pi/6', name: 'π/6', theta: Math.PI / 6, degrees: 30 },
	{ id: 'pi/4', name: 'π/4', theta: Math.PI / 4, degrees: 45 },
	{ id: 'pi/3', name: 'π/3', theta: Math.PI / 3, degrees: 60 },
	{ id: 'pi/2', name: 'π/2', theta: Math.PI / 2, degrees: 90 },
	{ id: '2pi/3', name: '2π/3', theta: (2 * Math.PI) / 3, degrees: 120 },
	{ id: 'pi', name: 'π', theta: Math.PI, degrees: 180 }
];

export const toRadians = (value: number, unit: AngleUnit): number =>
	unit === 'rad' ? value : value * DEG_TO_RAD;

/** One function of the chapter, with everything the two demos need to print. */
export type WaveProbe = {
	/** The angle, always stored in radians. */
	theta: number;
	sin: number;
	cos: number;
	/** Chosen dθ, in the probe's own unit (radians or degrees). */
	dTheta: number;
	/** sin(θ + dθ) − sin θ, signed. */
	dSin: number;
	/** cos(θ + dθ) − cos θ, signed. */
	dCos: number;
	/** Δsin ÷ Δθ in the probe's unit — what a speedometer-style measurement reports. */
	sinRatio: number;
	/** Δcos ÷ Δθ in the probe's unit. */
	cosRatio: number;
	/** What those ratios converge on: cos θ, or (π/180)·cos θ per degree. */
	sinLimit: number;
	cosLimit: number;
};

/**
 * Nudge θ by dθ and report both waves. The limits carry the unit's factor: a degree
 * is π/180 of a radian, so dividing by "one degree" inflates every ratio's denominator
 * — which is precisely why the measured slope per degree comes out (π/180)·cos θ and
 * the clean formulas quietly assume radians.
 */
export function probeWave(theta: number, dTheta: number, unit: AngleUnit = 'rad'): WaveProbe {
	const step = toRadians(dTheta, unit);
	const sin = Math.sin(theta);
	const cos = Math.cos(theta);
	const after = Math.sin(theta + step);
	const afterCos = Math.cos(theta + step);
	// dividing by dTheta in the caller's unit is what "per degree" vs "per radian" means
	const factor = unit === 'rad' ? 1 : DEG_TO_RAD;
	return {
		theta,
		sin,
		cos,
		dTheta,
		dSin: after - sin,
		dCos: afterCos - cos,
		sinRatio: (after - sin) / dTheta,
		cosRatio: (afterCos - cos) / dTheta,
		sinLimit: cos * factor,
		cosLimit: -sin * factor
	};
}
