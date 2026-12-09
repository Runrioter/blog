/**
 * The arithmetic behind chapter 7 (隐函数求导在做什么).
 *
 * A relation like x² + y² = 25 is not the graph of a function, so there is no "output of a
 * function" to nudge. Chapter 7's way out: name the two sides, treat each side as a function of
 * *two* inputs, and ask how much a tiny step (dx, dy) moves each value. Everything the chapter
 * prints comes from here, and `src/lib/implicit.test.ts` pins the claims it makes:
 *
 * - The partial derivatives below agree with finite differences, so 「两边各自推一下」 is not
 *   hand-waving: dF ≈ Fx·dx + Fy·dy is the same linear estimate chapter 2 built for one input.
 * - The implicit slope −Fx/Fy equals the drawn branch's own derivative, to a millionth — but the
 *   recipe never needed the branch, which is the entire point.
 * - A step satisfying Fx·dx + Fy·dy = 0 stays on the curve only to first order: the leftover is
 *   quadratic in the step (for S = x²+y² it is exactly dx² + dy²), which is why the linear answer
 *   is the tangent line rather than the curve.
 * - The ladder: at (3, 4) with the top dropping 1 m/s, the foot leaves at exactly 4/3 m/s, while a
 *   one-second average says 1 — chapter 6's lesson that an average is not a derivative, again.
 */

/** One relation `left(x, y) = right(x, y)`, its two sides as functions of two inputs, and the
 *  branch we can actually draw (having one is luck; the recipe does not ask for it). */
export type Relation = {
	id: string;
	/** Label of the relation, e.g. `x² + y² = 25`. */
	name: string;
	leftName: string;
	rightName: string;
	left: (x: number, y: number) => number;
	right: (x: number, y: number) => number;
	/** ∂left/∂x − ∂right/∂x: how much the gap grows per unit of dx. */
	fx: (x: number, y: number) => number;
	/** ∂left/∂y − ∂right/∂y: how much the gap grows per unit of dy. */
	fy: (x: number, y: number) => number;
	/** Plain-text labels for those two sensitivities, shown next to the numbers. */
	fxName: string;
	fyName: string;
	/** The drawable branch y(x), when one exists on paper. */
	branch: (x: number) => number;
	/** Where the branch is real, so the figure never plots garbage. */
	domain: [number, number];
	/** Opening point on the curve. */
	at: { x: number; y: number };
	/** The slope in closed form, for the "the recipe agrees" line. */
	slopeName: string;
	note: string;
};

export const RELATIONS: Relation[] = [
	{
		id: 'circle',
		name: 'x² + y² = 25',
		leftName: 'x² + y²',
		rightName: '25',
		left: (x, y) => x * x + y * y,
		right: () => 25,
		fx: (x) => 2 * x,
		// note the leading underscore: partials take (x, y) in that order, always
		fy: (_x, y) => 2 * y,
		fxName: '2x',
		fyName: '2y',
		branch: (x) => Math.sqrt(25 - x * x),
		domain: [-4.99, 4.99],
		at: { x: 3, y: 4 },
		slopeName: '−x ÷ y',
		note: '课本的圆：半径 5，切线在 (3, 4) 处斜率 −3/4'
	},
	{
		id: 'sin-y-sq',
		name: 'sin(x) · y² = x',
		leftName: 'sin(x) · y²',
		rightName: 'x',
		left: (x, y) => Math.sin(x) * y * y,
		right: (x) => x,
		fx: (x, y) => Math.cos(x) * y * y - 1,
		fy: (x, y) => 2 * y * Math.sin(x),
		fxName: 'cos(x)·y² − 1',
		fyName: '2y·sin(x)',
		// only the upper arc between the zeros of sin is real; the source's other U-shaped pieces
		// need the negative root or a period where sin keeps the ratio positive
		branch: (x) => Math.sqrt(x / Math.sin(x)),
		domain: [0.35, 3.0],
		at: { x: 2, y: Math.sqrt(2 / Math.sin(2)) },
		slopeName: '(1 − y²cos x) ÷ (2y·sin x)',
		note: '第 5 章的乘法法则在这里上场：左边两条边都会动'
	},
	{
		id: 'hyperbola',
		name: 'y² − x² = 1',
		leftName: 'y² − x²',
		rightName: '1',
		left: (x, y) => y * y - x * x,
		right: () => 1,
		fx: (x) => -2 * x,
		fy: (_x, y) => 2 * y,
		fxName: '−2x',
		fyName: '2y',
		branch: (x) => Math.sqrt(1 + x * x),
		domain: [-3, 3],
		at: { x: 1, y: Math.SQRT2 },
		slopeName: 'x ÷ y',
		note: '原书练习：在 (1, √2) 处斜率正好是 1 ÷ √2'
	},
	{
		id: 'exp-y',
		name: 'e^y = x',
		leftName: 'e^y',
		rightName: 'x',
		left: (_x, y) => Math.exp(y),
		right: (x) => x,
		fx: () => -1,
		fy: (_x, y) => Math.exp(y),
		fxName: '−1',
		fyName: 'e^y',
		branch: (x) => Math.log(x),
		domain: [0.08, 8],
		at: { x: 2, y: Math.log(2) },
		slopeName: '1 ÷ e^y = 1 ÷ x',
		note: '这就是 ln 的导数怎么来的：把 y = ln x 改写成 e^y = x'
	}
];

/** Everything the first figure reads out. `linear` is an estimate; `delta` is what really happened. */
export type GapProbe = {
	x: number;
	y: number;
	dx: number;
	dy: number;
	/** F(x, y) — zero while you are on the curve. */
	gap: number;
	/** Exact change of the gap over the step: F(x + dx, y + dy) − F(x, y). */
	delta: number;
	/** The linear answer Fx·dx + Fy·dy: 第 2 章那条「一阶项」，现在有两个输入。 */
	linear: number;
	/** Exact minus linear — the part the tangent line cannot account for. */
	residue: number;
	fx: number;
	fy: number;
};

/** Nudge both inputs at once and compare the real change of the gap with the linear estimate. */
export function gapProbe(rel: Relation, x: number, y: number, dx: number, dy: number): GapProbe {
	const f = (px: number, py: number) => rel.left(px, py) - rel.right(px, py);
	const gap = f(x, y);
	const fx = rel.fx(x, y);
	const fy = rel.fy(x, y);
	const delta = f(x + dx, y + dy) - gap;
	const linear = fx * dx + fy * dy;
	return { x, y, dx, dy, gap, delta, linear, residue: delta - linear, fx, fy };
}

/** Everything the second figure reads out: one side nudged, the other forced to keep up. */
export function sidesProbe(rel: Relation, x: number, y: number, wantDx: number) {
	const dx = clampedStep(rel, x, wantDx);
	const left = rel.left(x, y);
	const right = rel.right(x, y);
	// the linear answer for dy that keeps the two sides equal: fx·dx + fy·dy = 0
	const dyLinear = rel.fy(x, y) === 0 ? 0 : (-rel.fx(x, y) / rel.fy(x, y)) * dx;
	const afterY = y + dyLinear;
	return {
		x,
		y,
		dx,
		left,
		right,
		fx: rel.fx(x, y),
		fy: rel.fy(x, y),
		dyLinear,
		slope: rel.fy(x, y) === 0 ? Number.NaN : -rel.fx(x, y) / rel.fy(x, y),
		/** how each side moved under that dy, which the linear rule makes identical */
		leftChange: rel.left(x + dx, afterY) - left,
		rightChange: rel.right(x + dx, afterY) - right,
		/** what a step along the curve really needs (bisection on F, so no algebra cheating) */
		dyExact: followBranch(rel, x, y, dx),
		/** the drawable branch's own derivative, for the "two roads agree" line */
		branchSlope: branchSlope(rel, x)
	};
}

/**
 * A nudge may not walk past the end of the curve: x + dx has to stay where a real y exists, or
 * "follow the curve" has no answer at all. Sliders and readouts both go through here so they can
 * never disagree about which step was actually taken.
 */
export function clampedStep(rel: Relation, x: number, dx: number): number {
	const lo = rel.domain[0] + 0.02 - x;
	const hi = rel.domain[1] - 0.02 - x;
	return Math.min(Math.max(dx, lo), hi);
}

/**
 * Walk dx along the curve and solve for the y that lands back on it (bisection on the gap), so
 * comparisons against the linear answer are measured rather than asserted.
 */
/**
 * Walk dx along the curve and solve for the dy that lands back on it, **numerically** (Newton on
 * the gap as a function of dy, started from the linear answer). Nothing here peeks at the closed
 * form, so comparisons against the linear answer are measurements rather than assertions.
 */
export function followBranch(rel: Relation, x: number, y: number, dx: number): number {
	const step = clampedStep(rel, x, dx);
	const g = (u: number) => rel.left(x + step, y + u) - rel.right(x + step, y + u);
	if (!Number.isFinite(g(0))) return Number.NaN;
	// the linear answer is a good starting point: it is already correct to first order
	let u = rel.fy(x, y) === 0 ? 0 : (-rel.fx(x, y) / rel.fy(x, y)) * step;
	for (let i = 0; i < 80; i++) {
		const gu = g(u);
		if (!Number.isFinite(gu)) return Number.NaN;
		if (Math.abs(gu) < 1e-13) break;
		const h = Math.max(Math.abs(u), 1) * 1e-7;
		const slope = (g(u + h) - g(u - h)) / (2 * h);
		if (!Number.isFinite(slope) || slope === 0) break;
		const next = u - gu / slope;
		if (!Number.isFinite(next)) break;
		u = next;
	}
	return Math.abs(g(u)) < 1e-7 ? u : Number.NaN;
}

/** Derivative of the drawable branch by central difference (only for the agreement check). */
export function branchSlope(rel: Relation, x: number): number {
	const h = 1e-5;
	return (rel.branch(x + h) - rel.branch(x - h)) / (2 * h);
}

/** The ladder: y slides down at `dyDt`, so how fast does x leave the wall? */
export function ladderRates(x: number, y: number, dyDt: number) {
	return {
		/** from 2x·(dx/dt) + 2y·(dy/dt) = 0 */
		dxDt: -(y / x) * dyDt,
		/** the whole-second average is a different number — chapter 6's warning, reused */
		averageOver(seconds: number) {
			const y1 = y + dyDt * seconds;
			const x1 = Math.sqrt(Math.max(25 - y1 * y1, 0));
			return (x1 - x) / seconds;
		}
	};
}

/** The step sizes the demos offer: coarse → fine, so arrow keys reach both ends. */
export const NUDGE_STEPS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
