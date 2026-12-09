/**
 * Shared maths for chapter 11 — integration and the fundamental theorem.
 *
 * The chapter's one example is the car from the source: a speedometer reading v(t) = t(8 − t) over
 * eight seconds, and the question "how far did we go?" Everything here exists so the figures can
 * *measure* the two halves of the answer instead of asserting them:
 *
 *   - `riemann` adds up thin rectangles, and `exact` is the same number obtained from an
 *     antiderivative — the figures show the first walking onto the second as n grows;
 *   - `areaAt` is the area function A(T) = ∫ₐᵀ v, and `sliver` measures its slope with a real dT, so
 *     the reader can watch A′(T) land on v(T) (chapter 1's claim, now with the car's numbers);
 *   - `antiderivative` adds an arbitrary C, and `bracket` shows F(b) − F(a) refusing to care about it.
 *
 * A preset carries both v and a closed-form V with V′ = v, which is what makes "exact" honest: the
 * tests check V against a finite difference of the antiderivative of v, and check every Riemann sum
 * against `exact` rather than against a hard-coded decimal.
 */

export type IntegralPreset = {
	id: string;
	/** button label, plain text (props are not a math context) */
	label: string;
	/** the integrand, i.e. the velocity */
	v: (t: number) => number;
	/** an antiderivative of v — V′ = v */
	V: (t: number) => number;
	/** how V is written in prose */
	vText: string;
	/** how the antiderivative is written in prose */
	VText: string;
	a: number;
	b: number;
	/** y range for the picture */
	yMax: number;
	/** a value of t worth pointing at when the figure opens */
	mark: number;
	note: string;
};

export const INTEGRAL_PRESETS: IntegralPreset[] = [
	{
		id: 'car',
		label: 'v = t(8 − t)',
		v: (t) => t * (8 - t),
		V: (t) => 4 * t * t - t ** 3 / 3,
		vText: 't(8 − t)',
		VText: '4t² − t³ ÷ 3',
		a: 0,
		b: 8,
		yMax: 17,
		mark: 4,
		note: '原书那辆车：8 秒内加速又停下，速度表读数就是这条抛物线'
	},
	{
		id: 'ramp',
		label: 'v = 20 − 2.5t',
		v: (t) => 20 - 2.5 * t,
		V: (t) => 20 * t - 1.25 * t * t,
		vText: '20 − 2.5t',
		VText: '20t − 1.25t²',
		a: 0,
		b: 8,
		yMax: 22,
		mark: 3,
		note: '匀速减速：直线段，中点法一次就准——矩形误差的来源看得最清楚'
	},
	{
		id: 'backwards',
		label: 'v = 2t³ − 2t²',
		v: (t) => 2 * t ** 3 - 2 * t * t,
		V: (t) => t ** 4 / 2 - (2 * t ** 3) / 3,
		vText: '2t³ − 2t²',
		VText: 't⁴ ÷ 2 − 2t³ ÷ 3',
		a: 0,
		b: 1.5,
		yMax: 1.2,
		mark: 1,
		note: '先倒车再前进：横轴以下那段面积是负的，这正是「带符号面积」'
	}
];

export function presetById(id: string): IntegralPreset {
	const found = INTEGRAL_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown integral preset ${id}`);
	return found;
}

/** how many rectangles the figure offers — doubling n is one press */
export const COUNTS = [1, 2, 4, 8, 16, 32, 64, 128];

/** dT values for the sliver probe: the last few are still far above round-off */
export const SLIVER_STEPS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];

export type Rule = 'left' | 'mid';

/**
 * The rectangle sum. `left` samples the height at the left edge of each slice (what the source does),
 * `mid` at the middle — the same idea with a better constant, which is the point of showing both.
 */
export function riemann(
	preset: IntegralPreset,
	n: number,
	rule: Rule = 'left',
	from = preset.a,
	to = preset.b
): number {
	const dt = (to - from) / n;
	let total = 0;
	for (let i = 0; i < n; i++) {
		const edge = from + i * dt;
		total += preset.v(rule === 'left' ? edge : edge + dt / 2) * dt;
	}
	return total;
}

/** the number the rectangles are chasing: V(b) − V(a) */
export function exact(preset: IntegralPreset, from = preset.a, to = preset.b): number {
	return preset.V(to) - preset.V(from);
}

/** signed area from a to T — the area function, with a variable right end */
export function areaAt(preset: IntegralPreset, T: number): number {
	return preset.V(T) - preset.V(preset.a);
}

export type Sliver = {
	/** width of the nudge */
	dT: number;
	/** what the area actually grew by */
	grown: number;
	/** the rectangle that stands in for it, height v(T) */
	predicted: number;
	/** grown ÷ dT — the measured slope of the area function */
	measuredSlope: number;
	/** v(T) — the height of the graph, i.e. what the slope should be */
	height: number;
};

/** nudge the right end of the area by dT and measure what happens */
export function sliver(preset: IntegralPreset, T: number, dT: number): Sliver {
	const grown = areaAt(preset, T + dT) - areaAt(preset, T);
	const height = preset.v(T);
	return {
		dT,
		grown,
		predicted: height * dT,
		measuredSlope: grown / dT,
		height
	};
}

/** F(t) + C — one member of the infinite antiderivative family */
export function antiderivative(preset: IntegralPreset, t: number, C: number): number {
	return preset.V(t) + C;
}

/** F(b) − F(a), computed through the shifted member: the C has to cancel */
export function bracket(preset: IntegralPreset, C: number, from = preset.a, to = preset.b): number {
	return antiderivative(preset, to, C) - antiderivative(preset, from, C);
}

/** where a preset's graph crosses the axis inside the window — the sign of the area flips there */
export function zeroCrossings(preset: IntegralPreset): number[] {
	const out: number[] = [];
	const steps = 800;
	for (let i = 0; i < steps; i++) {
		const t0 = preset.a + ((preset.b - preset.a) * i) / steps;
		const t1 = preset.a + ((preset.b - preset.a) * (i + 1)) / steps;
		const v0 = preset.v(t0);
		const v1 = preset.v(t1);
		if (v0 === 0) out.push(t0);
		else if (v0 * v1 < 0) out.push(t0 + ((t1 - t0) * Math.abs(v0)) / (Math.abs(v0) + Math.abs(v1)));
	}
	return out;
}

/**
 * Distance actually travelled, as opposed to net displacement: integrate |v|. The two agree only when
 * the graph stays on one side of the axis, which is exactly the "signed area" caveat.
 */
export function travelledDistance(preset: IntegralPreset, steps = 4000): number {
	const dt = (preset.b - preset.a) / steps;
	let total = 0;
	for (let i = 0; i < steps; i++) {
		const t = preset.a + (i + 0.5) * dt;
		total += Math.abs(preset.v(t)) * dt;
	}
	return total;
}

/** how much smaller the error gets when n doubles — 4 for the left rule on a smooth curve */
export function errorRatio(preset: IntegralPreset, n: number, rule: Rule = 'left'): number {
	const want = exact(preset);
	const coarse = Math.abs(riemann(preset, n, rule) - want);
	const fine = Math.abs(riemann(preset, n * 2, rule) - want);
	if (fine === 0) return NaN;
	return coarse / fine;
}
