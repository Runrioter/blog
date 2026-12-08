/**
 * The arithmetic behind chapter 3 (求导公式的几何).
 *
 * Both of the chapter's demos print numbers, so those numbers come from here —
 * closed forms where one exists, plus the binomial split that makes the chapter's
 * claim checkable: nudging x by dx moves xⁿ by
 *
 *     Σₖ C(n,k) · x^(n−k) · dx^k      (k = 1 … n)
 *
 * and only the k = 1 term survives the division by dx. `src/lib/power-rule.test.ts`
 * holds that identity against (x+dx)ⁿ − xⁿ, so prose and tests may quote a readout
 * as fact instead of as a pixel guess.
 */

/** One summand of Δ = (x + dx)ⁿ − xⁿ. */
export type DeltaTerm = {
	/** Power of dx in this summand (1 = the first-order term that survives). */
	k: number;
	/** Binomial coefficient C(n, k). */
	coef: number;
	/** Plain-text shape, e.g. 「3x²·dx」 or 「dx³」 (props are JS, so no LaTeX). */
	text: string;
	/** Its size at this x and dx — what the bar lengths and readouts use. */
	value: number;
};

export function binomial(n: number, k: number): number {
	let out = 1;
	for (let i = 1; i <= k; i += 1) out = (out * (n - i + 1)) / i;
	return Math.round(out);
}

const SUPERSCRIPTS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/** 12 → ¹², for exponents that have to survive as plain text (props cannot hold LaTeX). */
export function sup(value: number): string {
	const digits = Math.abs(value)
		.toString()
		.split('')
		.map((d) => SUPERSCRIPTS[Number(d)])
		.join('');
	return value < 0 ? `⁻${digits}` : digits;
}

/** `x²` / `3x²·dx` style plain text, since a Svelte prop cannot carry LaTeX. */
function power(name: string, exponent: number): string {
	if (exponent === 0) return '';
	if (exponent === 1) return name;
	return `${name}${sup(exponent)}`;
}

/**
 * The summands of Δ, largest power of x first: k = 1 is the first-order term,
 * everything from k = 2 up is what the chapter calls the 破项 (they still carry a
 * dx after the division, so they die when dx → 0).
 */
export function nudgeTerms(n: number, x: number, dx: number): DeltaTerm[] {
	const out: DeltaTerm[] = [];
	for (let k = 1; k <= n; k += 1) {
		const coef = binomial(n, k);
		const xPart = power('x', n - k);
		const dPart = power('dx', k);
		out.push({
			k,
			coef,
			text: `${coef === 1 ? '' : coef}${xPart}${xPart && dPart ? '·' : ''}${dPart}`,
			value: coef * x ** (n - k) * dx ** k
		});
	}
	return out;
}

/** Σ of the summands, i.e. exactly (x + dx)ⁿ − xⁿ. */
export function nudgeTotal(n: number, x: number, dx: number): number {
	return nudgeTerms(n, x, dx).reduce((sum, term) => sum + term.value, 0);
}

/** Everything but the first-order term — the part that vanishes under ÷ dx. */
export function nudgeJunk(n: number, x: number, dx: number): number {
	return nudgeTerms(n, x, dx)
		.slice(1)
		.reduce((sum, term) => sum + term.value, 0);
}

/** The derivative the chapter lands on: n·x^(n−1), as a value and as text. */
export function powerRule(n: number, x: number): { value: number; text: string } {
	const slope = n * x ** (n - 1);
	// the coefficient counts the slabs, so it stays a plain digit: 3x², not ³x²
	return { value: slope, text: n === 1 ? '1' : `${n}${power('x', n - 1)}` };
}

/**
 * One nudge of the area-1 rectangle that stands for 1/x.
 *
 * The two pieces are deliberately disjoint: widening by dx bolts on a column of width
 * dx at the *new* height, and keeping the area at exactly 1 takes off a row of height
 * |drop| lying over the *old* width. Both areas are dx/(x+dx) to the last digit — that
 * identity is the entire derivative, read off the picture: −1/(x(x+dx)) → −1/x².
 */
export function reciprocalNudge(
	x: number,
	dx: number
): {
	height: number;
	nudged: number;
	/** Signed: widening the rectangle must lower it. */
	drop: number;
	/** Column bolted onto the right: width dx at the new height. */
	gain: number;
	/** Row shaved off the top: the old width times |drop| — equal to `gain`. */
	loss: number;
	ratio: number;
	limit: number;
} {
	const height = 1 / x;
	const nudged = 1 / (x + dx);
	return {
		height,
		nudged,
		drop: nudged - height,
		gain: dx * nudged,
		loss: x * (height - nudged),
		ratio: (nudged - height) / dx,
		limit: -1 / x ** 2
	};
}

/** dx choices, coarse → fine; a slider index so the arrow keys reach both ends. */
export const NUDGE_STEPS = [0.5, 0.25, 0.1, 0.05, 0.01, 0.005, 0.001];
