/**
 * The arithmetic behind chapter 8 (极限与导数的形式定义).
 *
 * Chapter 2 asked "push the input by dx and see what the output does"; chapter 8 admits the part it
 * swept under the rug: the derivative is not any single ratio, it is whatever that ratio *approaches*
 * as the nudge shrinks. The trick that makes this concrete — and the one this module implements — is
 * to treat the difference quotient as a function of the nudge itself:
 *
 *     g(h) = ((2 + h)³ − 8) / h = 12 + 6h + h²
 *
 * which is exactly what chapter 3's binomial split hands back. As a function of h it is a perfectly
 * ordinary parabola with one input missing (h = 0 gives 0/0), so "the limit" is a visible thing: the
 * height the graph leans toward at the hole. Everything the two figures print comes from here, and
 * `src/lib/limits.test.ts` pins what the chapter claims:
 *
 * - The quotient's closed form matches the raw difference quotient bit for bit, and its value at
 *   tiny h is never *equal* to the limit — approaching is not arriving.
 * - Where the two sides lean toward different heights (|h| ÷ h) there is no limit; that is chapter 2's
 *   corner showing up as a missing limit rather than as a missing tangent.
 * - The ε–δ game can be won on purpose: for 12 + 6h + h² the largest δ that keeps every output inside
 *   ε of 12 is −3 + √(9 + ε), so ε = 0.006 means δ ≈ 0.001 — the source's own quiz answer.
 * - A jump and sin(1/h) cannot be won, and the module says why in a measurable way: on every input
 *   window the output range stays wide (≥ 1 for the jump, ≥ 1.9 while it oscillates), while the damped
 *   h·sin(1/h) is winnable at limit 0 — oscillation alone does not kill a limit.
 */

/** A function plus the input where we take a limit, and what the difference quotient tends to. */
export type DiffPreset = {
	id: string;
	/** Plain-text label of f, e.g. `x³`, shown next to the quotient. */
	fnName: string;
	/** The function being differentiated. */
	f: (x: number) => number;
	/** Where we stand. */
	at: number;
	/** The limit of the quotient, i.e. f′(at). */
	limit: number;
	/** Plain-text name of that limit ("3x²" at x = 2, and so on). */
	limitName: string;
	/** Whether both sides agree; false is a chapter-2 corner in disguise. */
	exists: boolean;
	note: string;
};

export const DIFF_PRESETS: DiffPreset[] = [
	{
		id: 'cube',
		fnName: 'x³',
		f: (x) => x * x * x,
		at: 2,
		limit: 12,
		limitName: '3x² = 12',
		exists: true,
		note: '第 3 章那个二项式展开吐出来的就是这个比值'
	},
	{
		id: 'exp',
		fnName: 'e^x',
		f: Math.exp,
		at: 0,
		limit: 1,
		limitName: 'ln e = 1',
		exists: true,
		note: '第 6 章的量法：放大到极限，坡度就是 1'
	},
	{
		id: 'sin',
		fnName: 'sin x',
		f: Math.sin,
		at: 0,
		limit: 1,
		limitName: 'cos 0 = 1',
		exists: true,
		note: '第 4 章单位圆那条结论，用极限再写一遍'
	},
	{
		id: 'abs',
		fnName: '|x|',
		f: Math.abs,
		at: 0,
		limit: Number.NaN,
		limitName: '左边 −1、右边 +1',
		exists: false,
		note: '第 2 章那个尖角：两边逼近不同的高度，所以极限不存在'
	}
];

/** The difference quotient as a function of the nudge h — undefined at exactly h = 0. */
export function quotient(preset: DiffPreset, h: number): number {
	if (h === 0) return Number.NaN;
	return (preset.f(preset.at + h) - preset.f(preset.at)) / h;
}

/** The nudge sizes the figures step through, biggest first, both signs. */
export const H_STEPS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005];

/** Rows for the "h shrinks, the ratio settles" table: |h| descending, sign alongside. */
export function approachTable(preset: DiffPreset): { h: number; value: number }[] {
	const rows: { h: number; value: number }[] = [];
	for (const h of H_STEPS) rows.push({ h, value: quotient(preset, h) });
	for (const h of H_STEPS) rows.push({ h: -h, value: quotient(preset, -h) });
	return rows.sort((a, b) => Math.abs(b.h) - Math.abs(a.h));
}

/** The two one-sided answers, sampled at the finest nudge the figures offer. */
export function sides(preset: DiffPreset, h = H_STEPS[H_STEPS.length - 1]) {
	return { right: quotient(preset, h), left: quotient(preset, -h), h };
}

/** A candidate limit as a function of the nudge, for the ε–δ game. `limit` is null when none exists. */
export type LimitFn = {
	id: string;
	name: string;
	f: (h: number) => number;
	/** The height being approached, or null when the game cannot be won. */
	limit: number | null;
	limitName: string;
	/** True when every window can be made to fit — the honest spoiler for each preset. */
	winnable: boolean;
	note: string;
};

export const LIMIT_FNS: LimitFn[] = [
	{
		id: 'hole',
		name: '((2+h)³ − 8) ÷ h',
		f: (h) => (h === 0 ? Number.NaN : ((2 + h) ** 3 - 8) / h),
		limit: 12,
		limitName: '12',
		winnable: true,
		note: '洞在 h = 0：抛物线上少了个点，两边都朝 12 靠'
	},
	{
		id: 'jump',
		name: '1.5 + 0.5·(h ÷ |h|)',
		f: (h) => 1.5 + (0.5 * h) / Math.abs(h),
		limit: null,
		limitName: '左边 1、右边 2',
		winnable: false,
		note: '原书的反例：任何窗口里输出都横跨 1，永远收不窄'
	},
	{
		id: 'wild',
		name: 'sin(1 ÷ h)',
		f: (h) => Math.sin(1 / h),
		limit: null,
		limitName: '永远在 ±1 之间抖',
		winnable: false,
		note: '洞再小也照样甩满一整幅，所以没有哪个高度能算「逼近值」'
	},
	{
		id: 'damped',
		name: 'h · sin(1 ÷ h)',
		f: (h) => h * Math.sin(1 / h),
		limit: 0,
		limitName: '0（被 h 夹住）',
		winnable: true,
		note: '一样抖，但振幅被 h 压死：这个洞是可以补上的'
	}
];

/**
 * The smallest nudge a difference quotient can be trusted at. Below roughly 1e-7, evaluating
 * ((2 + h)³ − 8) ÷ h in double precision subtracts two numbers that agree to fifteen digits and
 * divides the residue by h — the answer starts reporting the floating point format instead of the
 * function (the classic √u step). Both figures stop sampling here rather than plot round-off.
 */
export const TRUSTABLE_H = 1e-7;

/** How wide the outputs get when the input stays inside |h| ≤ delta (the forbidden point excluded). */
export function outputRange(
	fn: LimitFn,
	delta: number,
	samples = 800
): { min: number; max: number } {
	let min = Number.POSITIVE_INFINITY;
	let max = Number.NEGATIVE_INFINITY;
	const eat = (h: number) => {
		if (h === 0 || Math.abs(h) > delta) return;
		const v = fn.f(h);
		if (!Number.isFinite(v)) return;
		if (v < min) min = v;
		if (v > max) max = v;
	};
	// a linear sweep for the ordinary shapes, plus a geometric ladder because sin(1/h) oscillates
	// faster than any linear grid can follow; both stop at TRUSTABLE_H
	const from = Math.min(delta, TRUSTABLE_H);
	for (let i = 0; i <= samples; i++) {
		const h = from + ((delta - from) * i) / samples;
		eat(h);
		eat(-h);
	}
	if (delta > TRUSTABLE_H) {
		for (let k = 1; k <= 40; k++) {
			const g = Math.max(delta * 2 ** -k, TRUSTABLE_H);
			eat(g);
			eat(-g);
		}
	}
	return { min, max };
}

/**
 * Can the house win this round? Every output produced by |h| ≤ δ has to land within ε of L — that is
 * the whole definition, written as a check instead of a slogan.
 */
export function fits(fn: LimitFn, delta: number, epsilon: number): boolean {
	if (fn.limit === null) return false;
	const { min, max } = outputRange(fn, delta);
	return Math.abs(min - fn.limit) <= epsilon && Math.abs(max - fn.limit) <= epsilon;
}

/**
 * The largest δ that still wins, found by bisection on the sampled check. Returns 0 when no window is
 * small enough to matter (the jump and the undamped oscillation), which is exactly what losing means.
 */
export function bestDelta(fn: LimitFn, epsilon: number): number {
	if (fn.limit === null) return 0;
	// grow the window while it still wins — the cat-and-mouse game played backwards, starting at the
	// smallest nudge a quotient can be evaluated honestly
	let hi = TRUSTABLE_H;
	if (!fits(fn, hi, epsilon)) return 0; // not even a whisper of a window fits: that is losing
	while (fits(fn, hi * 2, epsilon) && hi < 40) hi *= 2;
	let lo = hi;
	hi *= 2;
	for (let i = 0; i < 50; i++) {
		const mid = (lo + hi) / 2;
		if (fits(fn, mid, epsilon)) lo = mid;
		else hi = mid;
	}
	return lo;
}

/** Closed form for the ε–δ quiz: |12 + 6h + h² − 12| ≤ ε ⟺ |h| ≤ √(9+ε) − 3. */
export function deltaForCubeEpsilon(epsilon: number): number {
	return Math.sqrt(9 + epsilon) - 3;
}

/** The tolerances the figures offer, loose to brutal. */
/** Tolerances the figure offers, greediest first — 0.007 is in here because the article's worked
 *  example (and its quiz) uses it: √(9 + 0.007) − 3 ≈ 0.00117, so |h| < 0.001 wins with room to spare. */
export const EPS_STEPS = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.007, 0.006, 0.002];
