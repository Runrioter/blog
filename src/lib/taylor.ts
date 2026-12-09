/**
 * Shared maths for chapter 14 — Taylor series.
 *
 * A Taylor polynomial is built one derivative at a time: the constant term matches the value at `a`, the
 * linear term matches the slope, the quadratic matches the curvature, and so on. The n-th coefficient is
 * the n-th derivative at `a` divided by n!, because differentiating xⁿ n times drags a factor of n! out
 * front — that factorial is the only subtle part of the formula.
 *
 * Every preset carries its derivatives at `a` as a closed form, so the figures can tabulate
 * (f⁽ⁿ⁾(a), n!, cₙ) instead of hard-coding coefficients, and the tests can check the two things that
 * actually matter:
 *
 *   - `taylorAt` reproduces f's derivatives at `a` up to the chosen degree (checked by finite differences);
 *   - the partial sums converge inside the radius of convergence and blow up outside it — eˣ everywhere,
 *     ln x around 1 only within |x − 1| < 1.
 */

export type TaylorPreset = {
	id: string;
	/** button label, plain text — props are not a math context */
	label: string;
	f: (x: number) => number;
	/** where the polynomial hugs the function */
	a: number;
	/** the n-th derivative of f, evaluated at a */
	deriv: (n: number) => number;
	/** how the n-th derivative at a is written in the table */
	derivText: (n: number) => string;
	xMin: number;
	xMax: number;
	yMin: number;
	yMax: number;
	/** the input the readout quotes */
	probe: number;
	/** radius of convergence around a; Infinity for the functions that converge everywhere */
	radius: number;
	note: string;
};

const factorial = (n: number): number => {
	let out = 1;
	for (let i = 2; i <= n; i++) out *= i;
	return out;
};

export { factorial };

/** the coefficient of (x − a)ⁿ: f⁽ⁿ⁾(a) ÷ n! */
export function coefficient(preset: TaylorPreset, n: number): number {
	return preset.deriv(n) / factorial(n);
}

/** how many terms the figures offer */
export const DEGREES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Pₙ(x) — the Taylor polynomial of degree n, evaluated at x */
export function taylorAt(preset: TaylorPreset, x: number, degree: number): number {
	let sum = 0;
	for (let n = 0; n <= degree; n++) sum += coefficient(preset, n) * (x - preset.a) ** n;
	return sum;
}

/** S₀ … S_count: what you get by adding the terms one at a time */
export function partialSums(preset: TaylorPreset, x: number, count: number): number[] {
	const out: number[] = [];
	let sum = 0;
	for (let n = 0; n <= count; n++) {
		sum += coefficient(preset, n) * (x - preset.a) ** n;
		out.push(sum);
	}
	return out;
}

/** f(x) − Pₙ(x) */
export function errorAt(preset: TaylorPreset, x: number, degree: number): number {
	return preset.f(x) - taylorAt(preset, x, degree);
}

/** does this input sit inside the radius of convergence? */
export function convergesAt(preset: TaylorPreset, x: number): boolean {
	return Math.abs(x - preset.a) < preset.radius;
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/** xⁿ with a real superscript, so the readout stays plain text */
export function power(x: string, n: number): string {
	if (n === 0) return '';
	if (n === 1) return x;
	return (
		x +
		String(n)
			.split('')
			.map((d) => SUP[Number(d)])
			.join('')
	);
}

/** the polynomial as a readable string, with the coefficients rounded for display */
export function polyText(preset: TaylorPreset, degree: number, digits = 4): string {
	const parts: string[] = [];
	for (let n = 0; n <= degree; n++) {
		const c = coefficient(preset, n);
		if (Math.abs(c) < 1e-12) continue;
		const mag = Math.abs(c);
		const rounded = Number(mag.toFixed(digits));
		// a term that would print as "0x⁸" is worse than no term at all
		if (rounded === 0) continue;
		// a coefficient of 1 is invisible next to x, but the constant term still has to print its 1
		const shown = rounded === 1 && n > 0 ? '' : String(rounded);
		const body = `${shown}${power('x', n)}`;
		if (parts.length === 0) parts.push(c < 0 ? `−${body}` : body);
		else parts.push(`${c < 0 ? '−' : '+'} ${body}`);
	}
	return parts.length === 0 ? '0' : parts.join(' ');
}

const COS_CYCLE = [1, 0, -1, 0];
const SIN_CYCLE = [0, 1, 0, -1];

export const TAYLOR_PRESETS: TaylorPreset[] = [
	{
		id: 'cos',
		label: 'cos x（在 0 处）',
		f: Math.cos,
		a: 0,
		deriv: (n) => COS_CYCLE[n % 4],
		derivText: (n) => ['1', '0', '−1', '0'][n % 4],
		xMin: -5,
		xMax: 5,
		yMin: -2.2,
		yMax: 2.2,
		probe: 0.1,
		radius: Infinity,
		note: '原书的主角：导数按 1、0、−1、0 循环，于是系数也按这个节奏排'
	},
	{
		id: 'sin',
		label: 'sin x（在 0 处）',
		f: Math.sin,
		a: 0,
		deriv: (n) => SIN_CYCLE[n % 4],
		derivText: (n) => ['0', '1', '0', '−1'][n % 4],
		xMin: -5,
		xMax: 5,
		yMin: -2.2,
		yMax: 2.2,
		probe: 1,
		radius: Infinity,
		note: '和 cos 错开一位：只有奇数次项，所以是 x − x³÷6 + x⁵÷120'
	},
	{
		id: 'exp',
		label: 'eˣ（在 0 处）',
		f: Math.exp,
		a: 0,
		deriv: () => 1,
		derivText: () => '1',
		xMin: -2.5,
		xMax: 3,
		yMin: -1,
		yMax: 16,
		probe: 1,
		radius: Infinity,
		note: '所有阶导数都是 1，所以系数就是 1 ÷ n!——最简单的泰勒级数'
	},
	{
		id: 'ln',
		label: 'ln x（在 1 处）',
		f: Math.log,
		a: 1,
		deriv: (n) => (n === 0 ? 0 : (n % 2 === 1 ? 1 : -1) * factorial(n - 1)),
		derivText: (n) =>
			n === 0 ? '0' : n % 2 === 1 ? `${factorial(n - 1)}` : `−${factorial(n - 1)}`,
		xMin: 0.15,
		xMax: 2.6,
		yMin: -2.4,
		yMax: 1.6,
		probe: 1.5,
		radius: 1,
		note: '只在 0 到 2 之间收敛：一过 2，多项式就彻底跑飞——这就是收敛半径'
	}
];

export function taylorPresetById(id: string): TaylorPreset {
	const found = TAYLOR_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown taylor preset ${id}`);
	return found;
}

/** the inputs the convergence figure offers */
export const PROBE_STEPS = [0.25, 0.5, 1, 1.5, 1.9, 2, 2.1, 2.5, 3];
