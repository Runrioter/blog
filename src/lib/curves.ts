/**
 * The curves the calculus chapters demonstrate.
 *
 * Both chapter-2 demos (SecantZoom, SlopeCurve) draw the same three functions and
 * print numbers taken from them, so the table lives here once — with the analytic
 * derivative next to each f, which is what `src/lib/curves.test.ts` checks against
 * a forward difference. The article can then quote a readout as fact.
 */

export type CalcCurve = {
	id: string;
	/** Preset button label and inline name in prose (plain text: props are JS). */
	button: string;
	name: string;
	/** Axis letter: the car story counts time, the geometric presets count x. */
	variable: 't' | 'x';
	f: (v: number) => number;
	/** Exact derivative, or `null` where the curve has a corner and none exists. */
	df: ((v: number) => number) | null;
	/** Plain-text form of the derivative, printed beside the exact slope. */
	dfName: string;
	xmin: number;
	xmax: number;
	ymin: number;
	ymax: number;
	/** x of a corner, if this curve has one. */
	corner?: number;
	/** Smallest |h| worth measuring with (a corner needs h ≫ the rounding). */
	resolution?: number;
};

/** How "sharp" the smoothed corner is: √(x² + ROUNDED_EPS) − 0.2. */
export const ROUNDED_EPS = 0.04;

export const calcCurves: CalcCurve[] = [
	{
		id: 'cube',
		button: 's(t) = t³',
		name: 't³',
		variable: 't',
		f: (v) => v ** 3,
		df: (v) => 3 * v * v,
		dfName: 's′(t) = 3t²',
		xmin: -2.4,
		xmax: 2.4,
		ymin: -14.5,
		ymax: 14.5
	},
	{
		id: 'corner',
		button: '尖角 |x|',
		name: '|x|',
		variable: 'x',
		f: (v) => Math.abs(v),
		df: null,
		dfName: '尖点处没有导数',
		xmin: -2.4,
		xmax: 2.4,
		ymin: -1,
		ymax: 2.6,
		corner: 0
	},
	{
		id: 'rounded',
		button: '磨圆的尖角',
		name: `√(x² + ${ROUNDED_EPS}) − 0.2`,
		variable: 'x',
		f: (v) => Math.sqrt(v * v + ROUNDED_EPS) - 0.2,
		df: (v) => v / Math.sqrt(v * v + ROUNDED_EPS),
		dfName: 's′(x) = x ÷ √(x² + 0.04)',
		xmin: -2.4,
		xmax: 2.4,
		ymin: -1,
		ymax: 2.6,
		resolution: 0.05
	}
];

/**
 * What a speedometer — or a computer plotting a slope graph — actually computes:
 * one real, finite nudge `h`, then rise over run. Left undefined at a corner,
 * where the answer depends on which way `h` points.
 */
export function forwardRatio(f: (v: number) => number, v: number, h: number): number {
	return (f(v + h) - f(v)) / h;
}

/** One-sided difference quotients; disagreeing forever is what a corner means. */
export function oneSided(
	f: (v: number) => number,
	v: number,
	h: number
): { left: number; right: number } {
	return { left: (f(v) - f(v - h)) / h, right: (f(v + h) - f(v)) / h };
}
