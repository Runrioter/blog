/**
 * Shared maths for chapter 13 — higher order derivatives.
 *
 * A derivative ladder is just the same operation applied repeatedly, so every preset here carries f, f′,
 * f″ and f‴ as closed forms. Two figures lean on that:
 *
 *   - `DerivativeStack` draws three rungs at once. Each panel's *slope* is the next panel's *height*,
 *     which is the whole content of "the derivative of the derivative": at any input, the number in the
 *     middle is how fast the top is changing, and the number at the bottom is how fast that is changing.
 *   - `TwoSteps` explains the notation d²f ÷ dx². Take two steps of size dx; the changes are df₁ and df₂;
 *     their difference d(df) is proportional to dx², and d(df) ÷ dx² approaches f″ as dx → 0. The tests
 *     pin both facts: d(df) quarters when dx halves, while the ratio's error only halves (it is O(dx)).
 *
 * The motion presets carry physical names (position, velocity, acceleration, jerk) so the same figure can
 * be read either as a graph or as a vehicle.
 */

export type Rung = {
	f: (x: number) => number;
	text: string;
};

export type StackPreset = {
	id: string;
	/** button label, plain text — props are not a math context */
	label: string;
	/** f, f′, f″, f‴ — index 0 is the function itself */
	rungs: Rung[];
	/** how each of the first three rungs is named in the figure */
	names: [string, string, string];
	/** unit of each rung, e.g. 米 / 米每秒 / 米每秒² */
	units: [string, string, string];
	/** 'graph' reads f″ as curvature; 'motion' reads it as acceleration */
	kind: 'graph' | 'motion';
	a: number;
	b: number;
	/** where the marker starts */
	start: number;
	note: string;
};

export const STACK_PRESETS: StackPreset[] = [
	{
		id: 'cubic',
		label: 'f = x³ − 3x',
		rungs: [
			{ f: (x) => x ** 3 - 3 * x, text: 'x³ − 3x' },
			{ f: (x) => 3 * x * x - 3, text: '3x² − 3' },
			{ f: (x) => 6 * x, text: '6x' },
			{ f: () => 6, text: '6' }
		],
		names: ['f', 'f′', 'f″'],
		units: ['', '', ''],
		kind: 'graph',
		a: -2,
		b: 2,
		start: 1,
		note: '最干净的例子：f″ 在 0 处变号，曲线从向下弯翻成向上弯'
	},
	{
		id: 'sine',
		label: 'f = sin x',
		rungs: [
			{ f: Math.sin, text: 'sin x' },
			{ f: Math.cos, text: 'cos x' },
			{ f: (x) => -Math.sin(x), text: '−sin x' },
			{ f: (x) => -Math.cos(x), text: '−cos x' }
		],
		names: ['f', 'f′', 'f″'],
		units: ['', '', ''],
		kind: 'graph',
		a: 0,
		b: 2 * Math.PI,
		start: Math.PI / 2,
		note: 'f″ = −f：正弦的二阶导数就是它自己的相反数（第 4 章那条导数再走一步）'
	},
	{
		id: 'ship',
		label: '飞船 s = t⁴ − 4t³ + 6t²',
		rungs: [
			{ f: (t) => t ** 4 - 4 * t ** 3 + 6 * t * t, text: 't⁴ − 4t³ + 6t²' },
			{ f: (t) => 4 * t ** 3 - 12 * t * t + 12 * t, text: '4t³ − 12t² + 12t' },
			{ f: (t) => 12 * t * t - 24 * t + 12, text: '12t² − 24t + 12' },
			{ f: (t) => 24 * t - 24, text: '24t − 24' }
		],
		names: ['位置 s', '速度 v', '加速度 a'],
		units: ['米', '米每秒', '米每秒²'],
		kind: 'motion',
		a: 0,
		b: 4,
		start: 1,
		note: '原书那道题：加速度在 t = 1 处正好降到 0，随后又升起来'
	},
	{
		id: 'brake',
		label: '刹车 s = 20t − 2.5t²',
		rungs: [
			{ f: (t) => 20 * t - 2.5 * t * t, text: '20t − 2.5t²' },
			{ f: (t) => 20 - 5 * t, text: '20 − 5t' },
			{ f: () => -5, text: '−5' },
			{ f: () => 0, text: '0' }
		],
		names: ['位置 s', '速度 v', '加速度 a'],
		units: ['米', '米每秒', '米每秒²'],
		kind: 'motion',
		a: 0,
		b: 4,
		start: 2,
		note: '匀速减速：加速度是一条水平线，加加速度（jerk）恒为 0'
	}
];

export function stackPresetById(id: string): StackPreset {
	const found = STACK_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown stack preset ${id}`);
	return found;
}

/** the four numbers at one input: f, f′, f″, f‴ */
export function ladder(preset: StackPreset, x: number): number[] {
	return preset.rungs.map((rung) => rung.f(x));
}

/** how many rungs a preset carries (always four here, but the figures should not assume it) */
export function rungCount(preset: StackPreset): number {
	return preset.rungs.length;
}

/**
 * What the bottom rung says about the shape: a positive f″ means the slope is growing, which is what
 * "curving upward" looks like. The tolerance keeps a value that is zero up to round-off from being
 * reported as a bend.
 */
export type Bend = 'up' | 'down' | 'flat';

export function bend(preset: StackPreset, x: number, tolerance = 1e-9): Bend {
	const second = preset.rungs[2].f(x);
	if (Math.abs(second) <= tolerance) return 'flat';
	return second > 0 ? 'up' : 'down';
}

/** measured first derivative — a central difference, for auditing the closed forms */
export function measuredSlope(preset: StackPreset, x: number, h = 1e-5): number {
	const f = preset.rungs[0].f;
	return (f(x + h) - f(x - h)) / (2 * h);
}

/** measured second derivative — the symmetric difference, exact for cubics */
export function measuredBend(preset: StackPreset, x: number, h = 1e-4): number {
	const f = preset.rungs[0].f;
	return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
}

export type Steps = {
	dx: number;
	/** change caused by the first step */
	df1: number;
	/** change caused by the second step */
	df2: number;
	/** the change in how it changes: df2 − df1 */
	ddf: number;
	/** d(df) ÷ dx² — the number the notation writes as d²f ÷ dx² */
	ratio: number;
	/** f″ at the same input, for comparison */
	exact: number;
	error: number;
};

/**
 * Two steps of size dx from x, as the notation picture draws them. `ddf` shrinks like dx² while
 * `ratio` walks onto f″ — but only at first order, because the leading error term is f‴·dx.
 */
export function twoSteps(preset: StackPreset, x: number, dx: number): Steps {
	const f = preset.rungs[0].f;
	const df1 = f(x + dx) - f(x);
	const df2 = f(x + 2 * dx) - f(x + dx);
	const ddf = df2 - df1;
	const ratio = ddf / (dx * dx);
	const exact = preset.rungs[2].f(x);
	return { dx, df1, df2, ddf, ratio, exact, error: ratio - exact };
}

/** the d²f ÷ dx² ladder the notation figure tabulates */
export const DX_STEPS = [0.5, 0.25, 0.125, 0.0625, 0.03125];

/** the marker positions the stack figure offers, as a fraction of its window */
export function fractionToInput(preset: StackPreset, fraction: number): number {
	return preset.a + (preset.b - preset.a) * fraction;
}
