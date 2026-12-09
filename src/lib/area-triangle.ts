/**
 * Shared maths for chapter 15 — the geometric view of the second-order term.
 *
 * Chapter 14 built the quadratic by matching derivatives. This chapter builds the same quadratic out of
 * shapes, starting from the area function
 *
 *     A(x) = ∫₀ˣ f(t) dt
 *
 * Three pieces add up to the approximation at x:
 *
 *   - A(a), the area already accumulated up to the fixed left end — the constant term;
 *   - a rectangle of height f(a) and width (x − a) — the linear term, because A′ = f;
 *   - a triangle of base (x − a) and height f′(a)(x − a) — the quadratic term, because A″ = f′.
 *
 * The rectangle and the triangle together are exactly the trapezoid under the *tangent line* of f at a,
 * and the leftover is the sliver between the curve and that tangent. The tests pin all three claims:
 * `trapezoid` equals rectangle + triangle, the approximation matches A's value, slope and curvature at a,
 * and the leftover shrinks like (x − a)³ — its leading coefficient being f″(a) ÷ 6.
 */

export type AreaPreset = {
	id: string;
	/** button label, plain text — props are not a math context */
	label: string;
	/** the graph whose area we are measuring */
	f: (t: number) => number;
	/** an antiderivative of f, with F(0) = 0 so A(x) = F(x) */
	F: (t: number) => number;
	/** f′ — the slope of the graph at the left end */
	d1: (t: number) => number;
	/** f″ — how fast that slope is changing, i.e. A‴ */
	d2: (t: number) => number;
	/** the fixed left end */
	a: number;
	lo: number;
	hi: number;
	/** where the movable right end starts */
	start: number;
	yMax: number;
	note: string;
};

const HALF_PI = Math.PI / 2;

export const AREA_PRESETS: AreaPreset[] = [
	{
		id: 'sqrt',
		label: 'f = √t，a = 1',
		f: Math.sqrt,
		F: (t) => (2 / 3) * t ** 1.5,
		d1: (t) => 1 / (2 * Math.sqrt(t)),
		d2: (t) => -1 / (4 * t ** 1.5),
		a: 1,
		lo: 0.2,
		hi: 3,
		start: 2,
		yMax: 1.85,
		note: '曲线向下弯：切线跑到曲线上面，所以梯形高估了面积'
	},
	{
		id: 'square',
		label: 'f = t²，a = 1',
		f: (t) => t * t,
		F: (t) => t ** 3 / 3,
		d1: (t) => 2 * t,
		d2: () => 2,
		a: 1,
		lo: 0,
		hi: 2.6,
		start: 2,
		yMax: 7,
		note: '曲线向上弯：切线在曲线下面，梯形低估了面积；误差正好是 (x − a)³ ÷ 3'
	},
	{
		id: 'exp',
		label: 'f = eᵗ，a = 0',
		f: Math.exp,
		F: Math.exp,
		d1: Math.exp,
		d2: Math.exp,
		a: 0,
		lo: -0.6,
		hi: 1.6,
		start: 1,
		yMax: 5.2,
		note: '面积函数也是 eᵗ：三项近似就是 1 + x + x² ÷ 2'
	},
	{
		id: 'sin',
		label: 'f = sin t，a = 0',
		f: Math.sin,
		F: (t) => 1 - Math.cos(t),
		d1: Math.cos,
		d2: (t) => -Math.sin(t),
		a: 0,
		lo: 0,
		hi: Math.PI,
		start: HALF_PI,
		yMax: 1.25,
		note: '这里 f(a) = 0，矩形整个消失，只剩三角形——1 − cos x ≈ x² ÷ 2'
	}
];

export function areaPresetById(id: string): AreaPreset {
	const found = AREA_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown area preset ${id}`);
	return found;
}

/** the constant term: the area already accumulated up to the fixed left end */
export function upToA(preset: AreaPreset): number {
	return preset.F(preset.a);
}

/** the linear term: a rectangle of height f(a) and width (x − a) */
export function rectangle(preset: AreaPreset, x: number): number {
	return preset.f(preset.a) * (x - preset.a);
}

/** the quadratic term: half the base times the height of that little triangle */
export function triangle(preset: AreaPreset, x: number): number {
	return 0.5 * preset.d1(preset.a) * (x - preset.a) ** 2;
}

/** rectangle + triangle — which is the area under the tangent line from a to x */
export function trapezoid(preset: AreaPreset, x: number): number {
	return rectangle(preset, x) + triangle(preset, x);
}

/** the three-term approximation of A(x) */
export function approximation(preset: AreaPreset, x: number): number {
	return upToA(preset) + trapezoid(preset, x);
}

/** the real area, A(x) = ∫₀ˣ f */
export function trueArea(preset: AreaPreset, x: number): number {
	return preset.F(x);
}

/** what the triangle failed to capture */
export function leftover(preset: AreaPreset, x: number): number {
	return trueArea(preset, x) - approximation(preset, x);
}

/** the tangent line to the graph at a — the top of the rectangle-plus-triangle staircase */
export function tangentAt(preset: AreaPreset, t: number): number {
	return preset.f(preset.a) + preset.d1(preset.a) * (t - preset.a);
}

/** the slope of the leftover's leading term: f″(a) ÷ 6, i.e. A‴(a) ÷ 3! */
export function leftoverRate(preset: AreaPreset): number {
	return preset.d2(preset.a) / 6;
}

/** the inputs the figures offer for the movable right end */
export const RIGHT_ENDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
