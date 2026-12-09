/**
 * Shared maths for chapter 12 — the average value of a continuous variable.
 *
 * The chapter's claim is that "area ÷ width" and "the slope of the antiderivative between two
 * endpoints" are the same number, and that this is a second way to see why integrals and derivatives
 * are inverses. Both figures measure that number along a different route, so the module keeps the
 * routes apart on purpose:
 *
 *   - `sampleAverage` is the discrete route: n evenly spaced samples, add the heights, divide by n.
 *     It is the honest finite analogue of the average — and, read the other way, it is the mean of the
 *     tangent slopes of F at those same inputs.
 *   - `averageValue` is the continuous route: the signed area divided by the width.
 *   - `secantSlope` is the third route: F(b) − F(a) over b − a, i.e. rise over run on the
 *     antiderivative's graph. It equals `averageValue` by the fundamental theorem, which is the point.
 *
 * `flattened` is the sand pile: the rectangle with the same area and the same width, whose height is
 * therefore the average. Every preset carries a closed-form F so no figure has to hard-code a decimal.
 */

export type AveragePreset = {
	id: string;
	/** button label, plain text — component props are not a math context */
	label: string;
	f: (x: number) => number;
	/** an antiderivative of f: F′ = f */
	F: (x: number) => number;
	fText: string;
	FText: string;
	a: number;
	b: number;
	/** how the horizontal axis is named in prose */
	xName: string;
	yMax: number;
	yMin: number;
	/** what one unit of the vertical axis means */
	unit: string;
	note: string;
};

const PI = Math.PI;
const YEAR = 365;
const DAYLIGHT_PHASE = 80;

export const AVERAGE_PRESETS: AveragePreset[] = [
	{
		id: 'sine',
		label: 'sin x，0 到 π',
		f: Math.sin,
		F: (x) => -Math.cos(x),
		fText: 'sin x',
		FText: '−cos x',
		a: 0,
		b: PI,
		xName: 'x',
		yMax: 1.15,
		yMin: -0.15,
		unit: '高度',
		note: '原书的主角：半个周期，平均高度是 2 ÷ π'
	},
	{
		id: 'parabola',
		label: '−x² + 4x − 3，1 到 3',
		f: (x) => -x * x + 4 * x - 3,
		F: (x) => -(x ** 3) / 3 + 2 * x * x - 3 * x,
		fText: '−x² + 4x − 3',
		FText: '−x³ ÷ 3 + 2x² − 3x',
		a: 1,
		b: 3,
		xName: 'x',
		yMax: 1.2,
		yMin: -0.2,
		unit: '高度',
		note: '原书那道练习：顶点在 2，平均高度是 2 ÷ 3'
	},
	{
		id: 'cubic',
		label: '0.1x³ − 0.9x² + 1.8x + 4，0 到 6',
		f: (x) => 0.1 * x ** 3 - 0.9 * x * x + 1.8 * x + 4,
		F: (x) => 0.025 * x ** 4 - 0.3 * x ** 3 + 0.9 * x * x + 4 * x,
		fText: '0.1x³ − 0.9x² + 1.8x + 4',
		FText: '0.025x⁴ − 0.3x³ + 0.9x² + 4x',
		a: 0,
		b: 6,
		xName: 'x',
		yMax: 5.6,
		yMin: 3.2,
		unit: '高度',
		note: '原书开篇那条曲线：它关于 (3, 4) 中心对称，所以平均高度正好是 4'
	},
	{
		id: 'daylight',
		label: '日照 12 + 4sin(2π(t − 80) ÷ 365)',
		f: (t) => 12 + 4 * Math.sin((2 * PI * (t - DAYLIGHT_PHASE)) / YEAR),
		F: (t) => 12 * t - 4 * (YEAR / (2 * PI)) * Math.cos((2 * PI * (t - DAYLIGHT_PHASE)) / YEAR),
		fText: '12 + 4sin(2π(t − 80) ÷ 365)',
		FText: '12t − 4·(365 ÷ 2π)·cos(2π(t − 80) ÷ 365)',
		a: 0,
		b: YEAR,
		xName: 't',
		yMax: 17.5,
		yMin: 6.5,
		unit: '小时',
		note: '一整年：正弦部分自己抵消掉，平均值就是那个 12'
	}
];

export function averagePresetById(id: string): AveragePreset {
	const found = AVERAGE_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown average preset ${id}`);
	return found;
}

/** how many samples the figures offer — doubling n is one press */
export const SAMPLE_COUNTS = [1, 2, 4, 8, 16, 32, 64, 128];

export function width(preset: AveragePreset, from = preset.a, to = preset.b): number {
	return to - from;
}

/** the signed area from a to b — negative where the graph sits below the axis */
export function signedArea(preset: AveragePreset, from = preset.a, to = preset.b): number {
	return preset.F(to) - preset.F(from);
}

/** area ÷ width: the number the sand pile flattens to */
export function averageValue(preset: AveragePreset, from = preset.a, to = preset.b): number {
	return signedArea(preset, from, to) / width(preset, from, to);
}

/** the inputs the discrete average samples: the middle of each of n equal slices */
export function sampleInputs(preset: AveragePreset, n: number): number[] {
	const dx = width(preset) / n;
	const out: number[] = [];
	for (let i = 0; i < n; i++) out.push(preset.a + (i + 0.5) * dx);
	return out;
}

/**
 * Add up the heights at n evenly spaced inputs and divide by n — the average as everybody first meets
 * it. Figure B reads the very same number as "the mean slope of F's tangent lines at those inputs",
 * because f is F′: one computation, two meanings, which is the chapter.
 */
export function sampleAverage(preset: AveragePreset, n: number): number {
	const inputs = sampleInputs(preset, n);
	return inputs.reduce((sum, x) => sum + preset.f(x), 0) / n;
}

/** rise over run on the antiderivative's graph: the third route to the same number */
export function secantSlope(preset: AveragePreset, from = preset.a, to = preset.b): number {
	return (preset.F(to) - preset.F(from)) / (to - from);
}

export type Flattened = {
	width: number;
	height: number;
	area: number;
};

/** the sand pile shaken flat: same area, same width, height = average */
export function flattened(preset: AveragePreset): Flattened {
	return {
		width: width(preset),
		height: averageValue(preset),
		area: signedArea(preset)
	};
}

export type Tangent = {
	x: number;
	/** F at that input */
	y: number;
	/** the slope of F there, i.e. f(x) */
	slope: number;
};

/** n tangents to the antiderivative, each drawn with the slope f gives it */
export function tangents(preset: AveragePreset, n: number): Tangent[] {
	return sampleInputs(preset, n).map((x) => ({ x, y: preset.F(x), slope: preset.f(x) }));
}

/** mean of those slopes — identical to `sampleAverage`, and that is not a coincidence */
export function meanTangentSlope(preset: AveragePreset, n: number): number {
	const list = tangents(preset, n);
	return list.reduce((sum, t) => sum + t.slope, 0) / list.length;
}

/** the number of samples a spacing dx would give: (b − a) ÷ dx, as the source writes it */
export function countForSpacing(preset: AveragePreset, dx: number): number {
	return width(preset) / dx;
}

/** how far the discrete average still is from the continuous one */
export function sampleError(preset: AveragePreset, n: number): number {
	return sampleAverage(preset, n) - averageValue(preset);
}
