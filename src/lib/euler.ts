/**
 * The arithmetic behind chapter 6 (费解的常数 e).
 *
 * Chapter 6 has no diagram to lean on — the source itself says so: 「我很希望有一张图能让人一眼看出
 * 2^t 的导数是哪里冒出来的，可我没有」. What it does have is numbers, so every number the two demos
 * print comes from here, and `src/lib/euler.test.ts` checks the claims the article makes:
 *
 * - Δ(a^t) factors **exactly** as a^t · (a^dt − 1). The time you happen to be looking at pulls all
 *   the way out of the difference quotient, so the derivative is proportional to the function —
 *   and the proportionality constant does not depend on t, only on the base.
 * - That constant shrinks onto ln a as dt → 0, so 「the mystery constants」 are logarithms.
 * - The constants obey log arithmetic: doubling the base squares it ⇒ doubles the constant
 *   (base 8 is three times base 2 — the pattern the source dares the reader to spot).
 * - Exactly one base has constant 1, and it is e; every other base is e^(ln a · t), i.e. a
 *   horizontal rescaling of the exponential function.
 */

/** Euler's number: the base whose growth constant is exactly 1. */
export const E = Math.E;
/** The source's recurring number: how long base e needs to reach height 2 (≈ 0.6931). */
export const LN2 = Math.LN2;

/** dt choices, coarse → fine; a slider index so arrow keys reach both ends. */
export const NUDGE_STEPS = [0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005];

/** A base worth measuring, with the reason it is in the list. */
export type BasePreset = {
	id: string;
	a: number;
	/** Button label, e.g. `2^t`. */
	name: string;
	/** Plain-text label of the growth constant, shown next to the measurement. */
	limitName: string;
	note: string;
};

export const BASES: BasePreset[] = [
	{
		id: 'b2',
		a: 2,
		name: '2^t',
		limitName: 'ln 2',
		note: '一天翻倍的种群：整天的变化率恰好等于起始质量'
	},
	{ id: 'b3', a: 3, name: '3^t', limitName: 'ln 3', note: '常数刚跨过 1 —— e 就在 2 与 3 之间' },
	{
		id: 'be',
		a: E,
		name: 'e^t',
		limitName: 'ln e = 1',
		note: '唯一的底数：斜率就是高度本身'
	},
	{ id: 'b8', a: 8, name: '8^t', limitName: 'ln 8', note: '8 = 2³，常数是 2^t 那份的三倍' },
	{ id: 'b10', a: 10, name: '10^t', limitName: 'ln 10', note: '十进制的那个底数，常数 2.3026' }
];

/** Everything the first figure reads out. `factored === delta` holds by identity. */
export type GrowthProbe = {
	a: number;
	t: number;
	dt: number;
	/** height of the curve right now: a^t. */
	height: number;
	/** a^(t + dt). */
	after: number;
	/** Δ = a^(t + dt) − a^t, exact. */
	delta: number;
	/** Δ ÷ dt — the measured slope. */
	ratio: number;
	/** The time-free constant (a^dt − 1) ÷ dt: the same number at every t. */
	constant: number;
	/** height × (a^dt − 1): the factorisation, identical to delta. */
	factored: number;
	/** What the constant converges on as dt → 0: ln a. */
	limit: number;
	/** What the slope converges on: a^t · ln a. */
	slopeLimit: number;
	/** How far this base is from "its own derivative": |limit − 1|. Zero only at e. */
	offOne: number;
};

/**
 * Nudge the clock by dt and split Δ(a^t) into 当前高度 × 一个与 t 无关的常数.
 *
 * Nothing here needs dt to be small — the factorisation is exact. dt only decides how far the
 * measured constant still sits from ln a, which is why the demos keep both numbers on screen.
 */
export function growthProbe(a: number, t: number, dt: number): GrowthProbe {
	const height = Math.pow(a, t);
	const after = Math.pow(a, t + dt);
	const factor = Math.pow(a, dt) - 1;
	const delta = after - height;
	return {
		a,
		t,
		dt,
		height,
		after,
		delta,
		ratio: delta / dt,
		constant: factor / dt,
		factored: height * factor,
		limit: Math.log(a),
		slopeLimit: height * Math.log(a),
		offOne: Math.abs(Math.log(a) - 1)
	};
}

/** One row of the 「换个时刻再量一次」 table. */
export type ConstantRow = {
	t: number;
	height: number;
	delta: number;
	ratio: number;
	/** Δ ÷ (dt · height) — identical in every row, which is the whole point. */
	constant: number;
};

/**
 * Measure the same nudge at several moments. `constant` comes out the same to the last digit
 * for every t, because Δ ÷ (dt · a^t) = (a^dt − 1) ÷ dt exactly.
 */
export function constantRows(a: number, dt: number, ts: number[]): ConstantRow[] {
	return ts.map((t) => {
		const probe = growthProbe(a, t, dt);
		return {
			t,
			height: probe.height,
			delta: probe.delta,
			ratio: probe.ratio,
			constant: probe.height === 0 ? probe.constant : probe.delta / (dt * probe.height)
		};
	});
}

/**
 * How long the base needs to reach `target` — the source's 「e 多久长到 2」 question, whose
 * answer for base e is ln 2, i.e. exactly its own growth constant.
 */
export function growTime(a: number, target: number): number {
	return Math.log(target) / Math.log(a);
}

/** The curve of growth constants over bases (the limit, not a measurement). */
export function constantCurve(
	aMin: number,
	aMax: number,
	steps: number
): { a: number; value: number }[] {
	const out: { a: number; value: number }[] = [];
	for (let i = 0; i <= steps; i++) {
		const a = aMin + ((aMax - aMin) * i) / steps;
		out.push({ a, value: Math.log(a) });
	}
	return out;
}
