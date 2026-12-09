/**
 * The arithmetic behind chapter 5 (乘法法则与链式法则).
 *
 * Chapter 5's claims are geometric — a rectangle whose two sides both move, and a
 * nudge handed down three number lines — but both demos print numbers, so those
 * numbers come from here, and `src/lib/compound.test.ts` checks them:
 *
 * - Δ(g·h) splits **exactly** into 左 d 右 + 右 d 左 + corner. No approximation, so the
 *   "junk" corner is a real area on screen whose share of the total dies linearly in dx.
 * - Δout ÷ dx equals (Δmid ÷ dx) · (Δout ÷ Δmid) exactly — the chain rule's cancellation
 *   of dh is an identity about nudges, not a notational trick.
 * - Two cross-chapter identities hold to the last digit: x·x² measured by the product rule
 *   reproduces chapter 3's cube numbers, and sin x · sin x measured at π/4 reproduces the
 *   measurement chapter 4 could only make, not derive.
 */

/** One function of the chapter, paired with its derivative — labels included, because
 *  the demos have to say which side is which. */
export type Fn = {
	id: string;
	/** Typeset-ish label for the function itself, e.g. `x²`. */
	name: string;
	/** Plain-text label of its derivative, e.g. `2x`. */
	dName: string;
	f: (x: number) => number;
	d: (x: number) => number;
};

export const FUNCS = {
	sin: { id: 'sin', name: 'sin x', dName: 'cos x', f: Math.sin, d: Math.cos },
	sq: { id: 'sq', name: 'x²', dName: '2x', f: (x) => x * x, d: (x) => 2 * x },
	id: { id: 'id', name: 'x', dName: '1', f: (x) => x, d: () => 1 },
	cube: { id: 'cube', name: 'x³', dName: '3x²', f: (x) => x * x * x, d: (x) => 3 * x * x },
	/** Stands in for "a constant": the nudge is always zero, which is why the corner vanishes. */
	two: { id: 'two', name: '2', dName: '0', f: () => 2, d: () => 0 }
} satisfies Record<string, Fn>;

/** dx choices, coarse → fine; a slider index so arrow keys reach both ends. */
export const NUDGE_STEPS = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005];

/** A product to differentiate, with the x worth starting at. */
export type PairPreset = {
	id: string;
	/** Button label, e.g. 「sin x · x²」. */
	name: string;
	left: Fn;
	right: Fn;
	/** Where to park x so both sides are visibly moving. */
	x: number;
	/** What the product equals, spelled for the readout — the "two roads" moment. */
	as: string;
};

export const productPairs: PairPreset[] = [
	{ id: 'sin-sq', name: 'sin x · x²', left: FUNCS.sin, right: FUNCS.sq, x: 1, as: 'x² sin x' },
	{ id: 'x-sq', name: 'x · x²', left: FUNCS.id, right: FUNCS.sq, x: 2, as: 'x³（第 3 章的立方）' },
	{
		id: 'sin-sin',
		name: 'sin x · sin x',
		left: FUNCS.sin,
		right: FUNCS.sin,
		x: Math.PI / 4,
		as: 'sin²x（第 4 章练习 5）'
	},
	{
		id: 'two-sin',
		name: '2 · sin x',
		left: FUNCS.two,
		right: FUNCS.sin,
		x: 1,
		as: '常数倍：只有一条边会动'
	}
];

/** Everything the product-rule figure reads out. All three pieces are exact. */
export type ProductProbe = {
	x: number;
	dx: number;
	leftValue: number;
	rightValue: number;
	/** g(x + dx) − g(x), signed — how far the left side actually moved. */
	leftChange: number;
	/** h(x + dx) − h(x), signed. */
	rightChange: number;
	/** 左 d 右：the un-moved left function × the change of the right one (bottom strip). */
	leftDRight: number;
	/** 右 d 左：the un-moved right function × the change of the left one (right strip). */
	rightDLeft: number;
	/** The corner, Δg · Δh — already second order in dx. */
	corner: number;
	/** Exact Δ(g·h); equals the three pieces above added together, by identity. */
	total: number;
	/** Δ ÷ dx, the measurement. */
	ratio: number;
	/** What the measurement converges on: g·h′ + h·g′. */
	limit: number;
	/** Corner ÷ total, as a percentage — the share chapter 3 taught us to throw away. */
	junkShare: number;
};

/**
 * Nudge x by dx and cut the gained area into the two strips plus the corner.
 *
 * `leftDRight + rightDLeft + corner === total` is an algebraic identity, so nothing here
 * depends on dx being small; dx only decides how much of the total the corner accounts for.
 */
export function productProbe(left: Fn, right: Fn, x: number, dx: number): ProductProbe {
	const leftValue = left.f(x);
	const rightValue = right.f(x);
	const leftChange = left.f(x + dx) - leftValue;
	const rightChange = right.f(x + dx) - rightValue;
	const total = left.f(x + dx) * right.f(x + dx) - leftValue * rightValue;
	const corner = leftChange * rightChange;
	return {
		x,
		dx,
		leftValue,
		rightValue,
		leftChange,
		rightChange,
		leftDRight: leftValue * rightChange,
		rightDLeft: rightValue * leftChange,
		corner,
		total,
		ratio: total / dx,
		limit: left.f(x) * right.d(x) + right.f(x) * left.d(x),
		junkShare: total === 0 ? 0 : (corner / total) * 100
	};
}

/** A composition to differentiate: `outer(inner(x))`, read on three number lines. */
export type ChainPair = {
	id: string;
	name: string;
	inner: Fn;
	outer: Fn;
	/** Where to park x when the reader picks this composition — each one has an input worth seeing. */
	x: number;
	/** Why this pair is worth looking at. */
	note: string;
};

export const chainPairs: ChainPair[] = [
	{
		id: 'sin-of-sq',
		name: 'sin(x²)',
		inner: FUNCS.sq,
		outer: FUNCS.sin,
		x: 1,
		note: '外层是 sin：它的导数仍然吃没被改过的 x²'
	},
	{
		id: 'sq-of-sin',
		name: '(sin x)²',
		inner: FUNCS.sin,
		outer: FUNCS.sq,
		// π/4 on purpose: this is the measurement chapter 4's exercise had to leave unexplained
		x: Math.PI / 4,
		note: '同样的两个函数，换了顺序就是另一个答案'
	}
];

/** Everything the chain figure reads out; the two ratios multiply to the total exactly. */
export type ChainProbe = {
	x: number;
	dx: number;
	/** Line 2 and line 3 values before the nudge. */
	midValue: number;
	outValue: number;
	/** Δ of the middle line = inner(x + dx) − inner(x). */
	midChange: number;
	/** Δ of the bottom line = outer(inner(x + dx)) − outer(inner(x)). */
	outChange: number;
	/** Sensitivity of the middle line to x. */
	midRatio: number;
	/** Sensitivity of the bottom line to its own input (the middle value), not to x. */
	outerRatio: number;
	/** Sensitivity of the whole chain to x — what we set out to measure. */
	totalRatio: number;
	/** midRatio × outerRatio: identical to totalRatio, and that is the point. */
	productOfRatios: number;
	/** inner′(x) and outer′(inner(x)); their product is the derivative. */
	innerLimit: number;
	outerLimit: number;
	limit: number;
};

/**
 * Push a nudge down three number lines and report the two sensitivities it induces.
 *
 * `totalRatio === midRatio * outerRatio` holds exactly (the Δmid cancels), which is what
 * makes "敏感度相乘" a fact about nudges rather than a mnemonic — and why, when dx shrinks,
 * the two factors become h′(x) and g′(h(x)).
 */
export function chainProbe(inner: Fn, outer: Fn, x: number, dx: number): ChainProbe {
	const midValue = inner.f(x);
	const outValue = outer.f(midValue);
	const midAfter = inner.f(x + dx);
	const outAfter = outer.f(midAfter);
	const midChange = midAfter - midValue;
	const outChange = outAfter - outValue;
	const midRatio = midChange / dx;
	// a middle line that did not move at all cannot be divided by — fall back to the limit
	const outerRatio = midChange === 0 ? outer.d(midValue) : outChange / midChange;
	return {
		x,
		dx,
		midValue,
		outValue,
		midChange,
		outChange,
		midRatio,
		outerRatio,
		totalRatio: outChange / dx,
		productOfRatios: midRatio * outerRatio,
		innerLimit: inner.d(x),
		outerLimit: outer.d(midValue),
		limit: outer.d(midValue) * inner.d(x)
	};
}
