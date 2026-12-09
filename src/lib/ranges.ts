/**
 * Chapter 9 — the (ε, δ) definition, measured as one number: how wide the outputs spread.
 *
 * Chapter 8 played the ε–δ game against a limit someone already guessed. This chapter needs the half
 * of the argument that does *not* need a candidate: look at every input inside |x − a| ≤ δ (the point
 * x = a itself excluded, which is the whole content of "0 < |x − a|"), collect the heights the graph
 * actually reaches, and measure how wide that pile is. Call it W(δ). Then
 *
 *   • a limit can exist only if W(δ) collapses to 0 — no L involved, so this alone can veto one;
 *   • for the hole quotient W(δ) = 12δ exactly (and asymmetrically: the right edge sits 6δ + δ² above
 *     12 while the left sits only 6δ − δ² below it, which is exactly why chapter 8's closed form came
 *     out as √(9 + ε) − 3 rather than ε/6);
 *   • for the jump W(δ) ≡ 1 forever, and for 1/x + x it grows like 2/δ — two different refusals.
 *
 * Everything here is measured by sampling, with the endpoints of the window included (each of these
 * functions is monotone near a, or blows up there, so an endpoint is where the spread lives) and the
 * limiting input skipped. `widthClosedForm` is carried alongside for the tests: it pins that what we
 * measure really is the algebra we claim in prose.
 */

import { TRUSTABLE_H } from './limits.ts';

export type RangePreset = {
	id: string;
	/** label used in buttons and statements, plain unicode (props are not markdown) */
	name: string;
	/** how the figure describes what this preset proves */
	note: string;
	/** the function of its own input; may be undefined at exactly one point */
	f: (x: number) => number;
	/** the input we are approaching */
	at: number;
	/** the height the outputs lean toward, or null when nothing does */
	limit: number | null;
	/** how the article describes the spread's behaviour, e.g. '∝ δ' */
	behaves: string;
	/** W(δ) in closed form, when we have one — used by tests and to label the curve honestly */
	widthClosedForm?: (delta: number) => number;
	/** biggest window the figure offers (kept far above the floating-point floor) */
	deltaMax: number;
	/** True when the graph has no largest height inside any window (a pole at the limiting input).
	 *  Then only the two endpoints are measured, which is a certified *lower bound* on the spread —
	 *  enough to veto a limit, and honest about a range that has no top. */
	edgesOnly?: boolean;
};

/** The hole quotient chapter 8 derived from f(x) = x³ at x = 2 — treated here as just some function. */
const hole: RangePreset = {
	id: 'hole',
	name: '((2+x)³ − 8) ÷ x',
	note: '第 8 章的差商：洞在 x = 0，两边一起朝 12 挤',
	f: (x) => ((2 + x) ** 3 - 8) / x,
	at: 0,
	limit: 12,
	behaves: 'W(δ) = 12δ —— 正好线性，缩多小都行',
	widthClosedForm: (delta) => 12 * delta,
	deltaMax: 0.5
};

/** The source's counter-example: a jump, so the spread never closes. */
const jump: RangePreset = {
	id: 'jump',
	name: '1.5 + 0.5·(x ÷ |x|)',
	note: '原书的反例：窗口里的输出永远横跨整整齐齐的 1',
	f: (x) => 1.5 + (0.5 * x) / Math.abs(x),
	at: 0,
	limit: null,
	behaves: 'W(δ) ≡ 1 —— 完全不随窗口缩小',
	widthClosedForm: () => 1,
	deltaMax: 0.5
};

/** The source's first exercise: 1/x + x, whose outputs are unbounded in every window. */
const reciprocal: RangePreset = {
	id: 'reciprocal',
	name: '1 ÷ x + x',
	note: '练习题：连两个端点都张开 2 ÷ δ，里面更没有顶（无界）',
	f: (x) => 1 / x + x,
	at: 0,
	limit: null,
	behaves: '光端点就张开 2 ÷ δ + 2δ，真实范围无顶',
	widthClosedForm: (delta) => 2 / delta + 2 * delta,
	deltaMax: 0.5,
	edgesOnly: true
};

/** The source's second exercise: cancel the shared factor and the hole is fillable — limit 1/3. */
const factored: RangePreset = {
	id: 'factored',
	name: '(x − 1) ÷ (x³ − 1)',
	note: '练习题：约掉 (x − 1) 之后洞能补上，极限是 1 ÷ 3',
	f: (x) => (x - 1) / (x ** 3 - 1),
	at: 1,
	limit: 1 / 3,
	behaves: 'W(δ) ≈ (2 ÷ 3)δ —— 同样乖乖线性',
	widthClosedForm: (delta) =>
		(6 * delta) / (3 - 3 * delta + delta ** 2) / (3 + 3 * delta + delta ** 2),
	deltaMax: 0.45
};

export const RANGE_PRESETS: RangePreset[] = [hole, jump, reciprocal, factored];

/** Windows to draw, biggest first. Nothing below 1e-6: the spread is a difference of nearly equal
 *  numbers, and past that point we would be plotting double-precision noise, not the function. */
export const DELTA_STEPS = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005];

export const FLOOR = 1e-6;

/** Chapter 8's floor, reused as the skip radius around the limiting input (see `spread`). */
const NOISE = TRUSTABLE_H;

/**
 * What one window does: the lowest and highest height the graph really reaches with
 * 0 < |x − a| ≤ δ, plus how far each edge sits from the alleged limit.
 *
 * `a` itself is skipped, so defining (or redefining) f at that single input cannot move any of these
 * numbers — that is the entire meaning of "0 < |x − a|" in the textbook definition.
 */
export function spread(preset: RangePreset, delta: number) {
	const lo = preset.at - delta;
	const hi = preset.at + delta;
	let min = Number.POSITIVE_INFINITY;
	let max = Number.NEGATIVE_INFINITY;
	// A pole inside the window has no largest height at all, so sampling the interior would only report
	// whatever resolution we happened to pick. For those presets we quote the two endpoints instead:
	// a genuine lower bound on the spread, which is all a veto needs.
	if (!preset.edgesOnly) {
		// otherwise sweep, since the extremes of a non-monotone graph can hide between two endpoints
		// strictly inside only — the arithmetic below can round past `hi` on the last step, and a
		// window may never report heights from outside itself (the endpoints are handled next)
		for (let i = 1; i < 400; i++) {
			const x = lo + ((hi - lo) * i) / 400;
			// Skip the neighbourhood of the hole, not just the hole itself: a sample a few ulps off
			// `at` evaluates ((2+x)³ − 8) ÷ x as 0 ÷ 1e-17 = 0 — round-off dressed up as a height, which
			// once dragged this window's minimum from 11.05 down to a fictitious 0.
			if (Math.abs(x - preset.at) < NOISE) continue;
			const v = preset.f(x);
			if (!Number.isFinite(v)) continue;
			if (v < min) min = v;
			if (v > max) max = v;
		}
	}
	for (const x of [lo, hi]) {
		if (Math.abs(x - preset.at) < NOISE) continue;
		const v = preset.f(x);
		if (!Number.isFinite(v)) continue;
		if (v < min) min = v;
		if (v > max) max = v;
	}
	return {
		lo,
		hi,
		min,
		max,
		/** the graph reaches beyond both edges in every window (no largest height exists) */
		unbounded: preset.edgesOnly === true,
		width: max - min,
		/** how far the lower edge sits below the alleged limit (positive means it is under) */
		below: preset.limit === null ? Number.NaN : preset.limit - min,
		/** …and the upper edge above it; these two differ unless the graph is straight */
		above: preset.limit === null ? Number.NaN : max - preset.limit
	};
}

/** Does this window fit a demanded band of half-width ε around the alleged limit? */
export function fitsBand(preset: RangePreset, delta: number, epsilon: number): boolean {
	if (preset.limit === null) return false;
	const s = spread(preset, delta);
	return Math.max(Math.abs(s.below), Math.abs(s.above)) <= epsilon;
}

/**
 * The veto that needs no guess: the widest window whose outputs still spread no more than 2ε.
 * Returns 0 when even the smallest window we can measure is too wide — which by itself proves that
 * no limit exists, because a limit would force every edge into one band of width 2ε.
 */
export function maxDeltaForWidth(preset: RangePreset, epsilon: number): number {
	const budget = 2 * epsilon;
	const widest = preset.deltaMax;
	// bisection: halving a window never widens the spread, so "fits" is monotone in δ
	const fitsWidth = (delta: number) => spread(preset, delta).width <= budget;
	if (fitsWidth(widest)) return widest;
	if (!fitsWidth(FLOOR)) return 0;
	let lo = FLOOR;
	let hi = widest;
	for (let i = 0; i < 60; i++) {
		const mid = (lo + hi) / 2;
		if (fitsWidth(mid)) lo = mid;
		else hi = mid;
	}
	return lo;
}

/**
 * The strict version of the same question: the widest window whose outputs all land inside a band of
 * half-width ε around the alleged limit. Because a symmetric window produces an asymmetric interval, this
 * is *not* the width criterion solved above — for chapter 8's quotient it is √(9 + ε) − 3 rather than
 * ε ÷ 6, and the difference (ε²/36) is exactly what chapter 8's figure caught leaking.
 */
export function maxDeltaForBand(preset: RangePreset, epsilon: number): number {
	if (preset.limit === null) return 0;
	const widest = preset.deltaMax;
	if (fitsBand(preset, widest, epsilon)) return widest;
	if (!fitsBand(preset, FLOOR, epsilon)) return 0;
	let lo = FLOOR;
	let hi = widest;
	for (let i = 0; i < 60; i++) {
		const mid = (lo + hi) / 2;
		if (fitsBand(preset, mid, epsilon)) lo = mid;
		else hi = mid;
	}
	return lo;
}

/** How much narrower the window must get to halve the spread — the shape of a winning strategy. */
export function widthRatio(preset: RangePreset, delta: number): number {
	const big = spread(preset, delta).width;
	const small = spread(preset, delta / 2).width;
	return small === 0 ? Number.POSITIVE_INFINITY : big / small;
}

/** ε ruler positions the figures offer, greediest last. */
export const EPS_RULER = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
