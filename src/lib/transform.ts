/**
 * Shared maths for chapter 16 — derivatives as local stretching.
 *
 * The graphical view says "the derivative is the slope". This chapter's view says "the derivative is how
 * much the function stretches or squishes a tiny neighbourhood of the input", and that version survives
 * into multivariable calculus and beyond, where there is no single graph to look at.
 *
 * Two things are measured here:
 *
 *   - `stretch` compares the spacing of a small cluster of inputs with the spacing of their images. As the
 *     cluster shrinks, that ratio settles on f′(x) — including its sign, because a negative derivative
 *     flips the cluster over.
 *   - `iterate` applies a function over and over. For f(x) = 1 + 1/x the fixed points are φ and −1/φ, and
 *     which one you actually reach is decided by |f′| at the fixed point: below 1 the neighbourhood is
 *     contracted onto it, above 1 it is pushed away. That is the whole explanation of why the infinite
 *     fraction is φ and not φ's little brother.
 */

export type TransformPreset = {
	id: string;
	/** button label, plain text — props are not a math context */
	label: string;
	f: (x: number) => number;
	/** the derivative, as a closed form */
	df: (x: number) => number;
	xMin: number;
	xMax: number;
	start: number;
	note: string;
};

export const TRANSFORM_PRESETS: TransformPreset[] = [
	{
		id: 'square',
		label: 'f = x²',
		f: (x) => x * x,
		df: (x) => 2 * x,
		xMin: -2,
		xMax: 2,
		start: 1,
		note: '原书的例子：在 1 处拉伸 2 倍，在 3 处 6 倍，在 0 处整个塌掉'
	},
	{
		id: 'sine',
		label: 'f = sin x',
		f: Math.sin,
		df: Math.cos,
		xMin: -2.2,
		xMax: 2.2,
		start: 0,
		note: '在 0 处拉伸 1 倍（几乎不动），在 π/2 处塌成一点，再往右变成反向拉伸'
	},
	{
		id: 'reciprocal',
		label: 'f = 1 + 1 ÷ x',
		f: (x) => 1 + 1 / x,
		df: (x) => -1 / (x * x),
		xMin: 0.6,
		xMax: 3,
		start: 1.618,
		note: '本章的主角：在 φ 附近压缩到 0.38 倍，而且方向翻转'
	},
	{
		id: 'exp',
		label: 'f = eˣ',
		f: Math.exp,
		df: Math.exp,
		xMin: -1,
		xMax: 1.3,
		start: 0,
		note: '拉伸倍数恰好等于函数值本身：在 0 处 1 倍，在 1 处 2.718 倍'
	}
];

export function transformPresetById(id: string): TransformPreset {
	const found = TRANSFORM_PRESETS.find((p) => p.id === id);
	if (!found) throw new Error(`unknown transform preset ${id}`);
	return found;
}

/** how wide the little cluster is on either side of the input */
export const DELTAS = [0.4, 0.2, 0.1, 0.05, 0.02];

/** the inputs the cluster samples: x₀ − 2δ … x₀ + 2δ */
export function clusterInputs(x: number, delta: number): number[] {
	return [-2, -1, 0, 1, 2].map((k) => x + k * delta);
}

/** where those inputs land */
export function clusterOutputs(preset: TransformPreset, x: number, delta: number): number[] {
	return clusterInputs(x, delta).map((t) => preset.f(t));
}

/**
 * The measured stretch factor: how far apart the outer images are, divided by how far apart the outer
 * inputs were. This is a symmetric difference, so it converges to f′(x) rather than to a one-sided slope.
 */
export function stretch(preset: TransformPreset, x: number, delta: number): number {
	return (preset.f(x + delta) - preset.f(x - delta)) / (2 * delta);
}

/** what the local behaviour looks like, in words */
export type Behaviour = 'stretch' | 'squish' | 'flip' | 'collapse';

export function behaviour(factor: number, tolerance = 0.02): Behaviour {
	if (Math.abs(factor) < tolerance) return 'collapse';
	if (factor < 0) return 'flip';
	return factor > 1 ? 'stretch' : 'squish';
}

/* --- the infinite fraction ---------------------------------------------------------------- */

export const PHI = (1 + Math.sqrt(5)) / 2;
/** φ's "little brother": the other fixed point of 1 + 1 ÷ x */
export const NEG_PHI = -1 / PHI;

/** the function behind the continued fraction 1 + 1 ÷ (1 + 1 ÷ (1 + …)) */
export function fixedFn(x: number): number {
	return 1 + 1 / x;
}

/** its derivative: −1 ÷ x² */
export function fixedDf(x: number): number {
	return -1 / (x * x);
}

/** |f′| at a fixed point decides whether it pulls its neighbourhood in or pushes it away */
export function stability(derivative: number): 'stable' | 'unstable' {
	return Math.abs(derivative) < 1 ? 'stable' : 'unstable';
}

/** apply the function n times; a pole shows up as Infinity, which the figures must not try to draw */
export function iterate(x0: number, steps: number): number[] {
	const out = [x0];
	let x = x0;
	for (let i = 0; i < steps; i++) {
		x = fixedFn(x);
		out.push(x);
	}
	return out;
}

/** the starting values the figure offers — including one that lands exactly on the pole at 0 */
export const STARTS = [3, 2, 1, 0.5, 0.2, -0.3, -0.5, -0.62, -0.6, -0.7, -1.5];

/** how many iterates the figure draws */
export const ITERATIONS = 8;
