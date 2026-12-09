/**
 * Shared maths for chapter 10 — L'Hôpital's rule.
 *
 * The whole trick of the chapter is one reframing: at a hole both the numerator and the denominator
 * are zero, so each of them is (to first order) nothing but its slope times the same nudge dx. Divide
 * one by the other and that shared factor cancels — what is left is a ratio of two slopes, which is a
 * number you can compute. Everything below exists to let the figures *measure* that claim instead of
 * asserting it:
 *
 *   - a preset carries both ladders (`num`, `den`): rung 0 is the function itself, rung k its k-th
 *     derivative, each with the label used in the ledger;
 *   - `formAt` / `zeroOverZero` say which rungs are still 0 ÷ 0, i.e. where one more application is
 *     even allowed;
 *   - `stepValue` is what "differentiate top and bottom, then plug in" hands back, and
 *     `stepsNeeded` counts how many applications the hole actually takes;
 *   - `probe` measures both increments for a real nudge so the figures can show the measured ratio
 *     walking onto the slope ratio as dx shrinks (chapter 8's difference quotient, one level up).
 *
 * The preset limit values are never trusted blindly: `hopital.test.ts` re-derives each of them by
 * measuring the ratio itself near the hole, and checks every rung against a central difference.
 */

/** One rung of a derivative ladder: the function at that order, plus how it is written in prose. */
export type Fn = {
	f: (x: number) => number;
	text: string;
};

export type RatioPreset = {
	id: string;
	/** e.g. `sin(πx) ÷ (x² − 1)` — used as the button label and in the ledger */
	ratio: string;
	/** rung 0 is the function itself, rung k its k-th derivative */
	num: Fn[];
	den: Fn[];
	/** the troublesome input a */
	at: number;
	/** how the input is written (the √ preset talks about h, not x) */
	atText: string;
	variable: string;
	/** half-width of the window the figures draw around a */
	span: number;
	/** the ratio curves are clamped to ±yMax so one steep rung cannot flatten the others */
	yMax: number;
	/** what the ratio leans to at the hole (exact value, verified by measurement in the tests) */
	answer: number | null;
	/** why the ladder stops here, for presets where a derivative does not exist at all */
	block?: string;
	note: string;
};

const PI = Math.PI;

/** how close to 0 counts as "still zero" when reading a rung off at the troublesome input */
export const ZERO = 1e-9;

/** nudge magnitudes for figure 1; halving is one arrow press, and the floor stops before round-off */
export const DX_STEPS = [0.5, 0.25, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];

export const HOPITAL_PRESETS: RatioPreset[] = [
	{
		id: 'sinc-pi',
		ratio: 'sin(πx) ÷ (x² − 1)',
		num: [
			{ f: (x) => Math.sin(PI * x), text: 'sin(πx)' },
			{ f: (x) => PI * Math.cos(PI * x), text: 'π · cos(πx)' }
		],
		den: [
			{ f: (x) => x * x - 1, text: 'x² − 1' },
			{ f: (x) => 2 * x, text: '2x' }
		],
		at: 1,
		atText: '1',
		variable: 'x',
		span: 0.5,
		yMax: 3,
		answer: -PI / 2,
		note: '原书开场那一题：图看着连续，x = 1 上其实是个洞'
	},
	{
		id: 'cube-line',
		ratio: '(x³ − 1) ÷ (x − 1)',
		num: [
			{ f: (x) => x ** 3 - 1, text: 'x³ − 1' },
			{ f: (x) => 3 * x * x, text: '3x²' }
		],
		den: [
			{ f: (x) => x - 1, text: 'x − 1' },
			{ f: () => 1, text: '1' }
		],
		at: 1,
		atText: '1',
		variable: 'x',
		span: 0.9,
		yMax: 5,
		answer: 3,
		note: '第 9 章那个因式分解的洞，这次用斜率算'
	},
	{
		id: 'sinc',
		ratio: 'sin x ÷ x',
		num: [
			{ f: Math.sin, text: 'sin x' },
			{ f: Math.cos, text: 'cos x' }
		],
		den: [
			{ f: (x) => x, text: 'x' },
			{ f: () => 1, text: '1' }
		],
		at: 0,
		atText: '0',
		variable: 'x',
		span: 1.1,
		yMax: 1.2,
		answer: 1,
		note: '第 4 章用单位圆挣来的那条导数，这里正好花掉'
	},
	{
		id: 'ln',
		ratio: 'ln x ÷ (x − 1)',
		num: [
			{ f: Math.log, text: 'ln x' },
			{ f: (x) => 1 / x, text: '1 ÷ x' }
		],
		den: [
			{ f: (x) => x - 1, text: 'x − 1' },
			{ f: () => 1, text: '1' }
		],
		at: 1,
		atText: '1',
		variable: 'x',
		span: 0.6,
		yMax: 1.6,
		answer: 1,
		note: '第 7 章从隐函数里捞出来的 (ln)′ = 1 ÷ x'
	},
	{
		id: 'sqrt25',
		ratio: '(√(25 + h) − 5) ÷ h',
		num: [
			{ f: (h) => Math.sqrt(25 + h) - 5, text: '√(25 + h) − 5' },
			{ f: (h) => 1 / (2 * Math.sqrt(25 + h)), text: '1 ÷ (2√(25 + h))' }
		],
		den: [
			{ f: (h) => h, text: 'h' },
			{ f: () => 1, text: '1' }
		],
		at: 0,
		atText: '0',
		variable: 'h',
		span: 0.6,
		yMax: 0.25,
		answer: 0.1,
		note: '第 8 章练习 3 那一题——当时靠有理化，现在靠斜率'
	},
	{
		id: 'one-cos',
		ratio: '(1 − cos x) ÷ x²',
		num: [
			{ f: (x) => 1 - Math.cos(x), text: '1 − cos x' },
			{ f: Math.sin, text: 'sin x' },
			{ f: Math.cos, text: 'cos x' }
		],
		den: [
			{ f: (x) => x * x, text: 'x²' },
			{ f: (x) => 2 * x, text: '2x' },
			{ f: () => 2, text: '2' }
		],
		at: 0,
		atText: '0',
		variable: 'x',
		span: 0.8,
		yMax: 1.2,
		answer: 0.5,
		note: '一次不够：第一次仍然是 0 ÷ 0'
	},
	{
		id: 'x-minus-sin',
		ratio: '(x − sin x) ÷ x³',
		num: [
			{ f: (x) => x - Math.sin(x), text: 'x − sin x' },
			{ f: (x) => 1 - Math.cos(x), text: '1 − cos x' },
			{ f: Math.sin, text: 'sin x' },
			{ f: Math.cos, text: 'cos x' }
		],
		den: [
			{ f: (x) => x ** 3, text: 'x³' },
			{ f: (x) => 3 * x * x, text: '3x²' },
			{ f: (x) => 6 * x, text: '6x' },
			{ f: () => 6, text: '6' }
		],
		at: 0,
		atText: '0',
		variable: 'x',
		span: 0.8,
		yMax: 1.4,
		answer: 1 / 6,
		note: '三层楼：连着上三次才看见数'
	},
	{
		id: 'abs-over-x',
		ratio: '|x| ÷ x',
		num: [{ f: Math.abs, text: '|x|' }],
		den: [
			{ f: (x) => x, text: 'x' },
			{ f: () => 1, text: '1' }
		],
		at: 0,
		atText: '0',
		variable: 'x',
		span: 0.6,
		yMax: 2,
		answer: null,
		block: '|x| 在 0 处没有切线——第 2 章那个拐角，两边斜率不一样',
		note: '规则的前提在这里破了：分子根本没有导数'
	}
];

const pick = (id: string): RatioPreset => {
	const found = HOPITAL_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown preset ${id}`);
	return found;
};

/** figure 1 uses the presets whose hole one application already settles */
export const NUDGE_PRESETS: RatioPreset[] = HOPITAL_PRESETS.filter(
	(p) => !p.block && stepsNeeded(p) === 1
);

/** figure 2 walks the ladder: two holes that need several rungs, plus the blocked case */
export const LADDER_PRESETS: RatioPreset[] = [
	'sinc-pi',
	'one-cos',
	'x-minus-sin',
	'abs-over-x'
].map(pick);

export function rung(list: Fn[], level: number): Fn | null {
	return list[level] ?? null;
}

/** both rungs of one level, evaluated at the troublesome input; null when either ladder has run out */
export function formAt(preset: RatioPreset, level: number): { num: number; den: number } | null {
	const n = rung(preset.num, level);
	const d = rung(preset.den, level);
	if (!n || !d) return null;
	return { num: n.f(preset.at), den: d.f(preset.at) };
}

/** is this level still the meaningless 0 ÷ 0? */
export function zeroOverZero(preset: RatioPreset, level: number): boolean {
	const at = formAt(preset, level);
	return at !== null && Math.abs(at.num) < ZERO && Math.abs(at.den) < ZERO;
}

/**
 * What "differentiate top and bottom, then plug the troublesome input in" returns from this level.
 * Null means the step is not available: either a ladder ran out, or the bottom slope is itself 0, in
 * which case the fraction is still 0 ÷ 0 and says nothing.
 */
export function stepValue(preset: RatioPreset, level: number): number | null {
	const next = formAt(preset, level + 1);
	if (!next || Math.abs(next.den) < ZERO) return null;
	return next.num / next.den;
}

/** how many applications the hole takes, or null when the ladder never produces a number */
export function stepsNeeded(preset: RatioPreset): number | null {
	for (let level = 0; level < preset.num.length - 1; level++) {
		if (!zeroOverZero(preset, level)) return null; // not a 0 ÷ 0 hole to begin with
		const value = stepValue(preset, level);
		if (value !== null) return level + 1;
	}
	return null;
}

/** the ratio of the two slope numbers at a given level — the thing L'Hôpital replaces the ratio with */
export function slopeRatio(preset: RatioPreset, level = 0): number | null {
	const next = formAt(preset, level + 1);
	if (!next || Math.abs(next.den) < ZERO) return null;
	return next.num / next.den;
}

/** the real fraction, measured one nudge away from the hole (never at it) */
export function measuredRatio(preset: RatioPreset, h: number): number | null {
	const x = preset.at + h;
	const den = preset.den[0].f(x);
	if (Math.abs(den) < 1e-15) return null;
	return preset.num[0].f(x) / den;
}

export type Probe = {
	/** the nudge, signed */
	dx: number;
	/** how much the numerator actually moved away from its value at a */
	numInc: number;
	denInc: number;
	/** the same increments predicted by the slopes, i.e. slope × dx — the shared factor made visible */
	numLinear: number;
	denLinear: number;
	slopes: { num: number; den: number } | null;
	ratioMeasured: number | null;
	ratioSlopes: number | null;
};

/** measure both increments for one nudge, next to what their tangents predict */
export function probe(preset: RatioPreset, dx: number): Probe {
	const x = preset.at + dx;
	const num0 = preset.num[0].f(preset.at);
	const den0 = preset.den[0].f(preset.at);
	const at = formAt(preset, 1);
	return {
		dx,
		numInc: preset.num[0].f(x) - num0,
		denInc: preset.den[0].f(x) - den0,
		numLinear: at ? at.num * dx : NaN,
		denLinear: at ? at.den * dx : NaN,
		slopes: at,
		ratioMeasured: measuredRatio(preset, dx),
		ratioSlopes: slopeRatio(preset, 0)
	};
}

/** value of the level's own fraction at x; null where the bottom is (numerically) zero away from a */
export function ratioAt(preset: RatioPreset, level: number, x: number): number | null {
	const n = rung(preset.num, level);
	const d = rung(preset.den, level);
	if (!n || !d) return null;
	const den = d.f(x);
	if (Math.abs(den) < 1e-12) return null;
	return n.f(x) / den;
}

/** the same fraction one rung up — what the next application of the rule would study */
export function canApply(preset: RatioPreset, level: number): boolean {
	return zeroOverZero(preset, level) && rung(preset.num, level + 1) !== null;
}
