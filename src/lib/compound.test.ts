import { describe, expect, it } from 'vitest';
import { FUNCS, chainPairs, chainProbe, productPairs, productProbe } from './compound';

/**
 * Chapter 5 prints numbers next to both demos ("两条边 + 那个角 = Δ", "两个敏感度相乘 =
 * 总敏感度"), so the splits behind them are pinned here. Two of these tests are deliberately
 * cross-chapter: the product rule applied to x·x² must land on chapter 3's cube numbers, and
 * sin x · sin x at π/4 must land on the measurement chapter 4 could only take.
 */

describe('the exact split of Δ(g·h)', () => {
	it('adds up to the true change for every pair the demo offers', () => {
		for (const pair of productPairs) {
			for (const x of [0.4, 1, 2, 2.7]) {
				for (const dx of [0.5, 0.05, 0.005]) {
					const p = productProbe(pair.left, pair.right, x, dx);
					expect(p.leftDRight + p.rightDLeft + p.corner).toBeCloseTo(p.total, 12);
				}
			}
		}
	});

	it('names the two strips after the mnemonic it draws', () => {
		// g = sin, h = x² at x = 1 with dx = 0.01 — the figure's opening state
		const p = productProbe(FUNCS.sin, FUNCS.sq, 1, 0.01);
		expect(p.leftDRight).toBeCloseTo(0.01691357, 8); // sin(1) · d(x²)
		expect(p.rightDLeft).toBeCloseTo(0.00536086, 8); // 1² · d(sin)
		expect(p.corner).toBeCloseTo(0.0001077533, 9);
		expect(p.total).toBeCloseTo(0.02238218, 8);
	});

	it('leaves a corner whose share of the total dies with dx', () => {
		const coarse = productProbe(FUNCS.sin, FUNCS.sq, 1, 0.1);
		const fine = productProbe(FUNCS.sin, FUNCS.sq, 1, 0.01);
		// a corner is O(dx²), so ten times finer dx means roughly ten times smaller share
		expect(fine.junkShare).toBeLessThan(coarse.junkShare / 2);
	});

	it('converges on g·h′ + h·g′ as dx shrinks', () => {
		for (const pair of productPairs) {
			let gap = Infinity;
			for (const dx of [0.5, 0.1, 0.02, 0.005]) {
				const p = productProbe(pair.left, pair.right, pair.x, dx);
				const next = Math.abs(p.ratio - p.limit);
				expect(next).toBeLessThan(gap + 1e-9); // each finer step gets closer
				gap = next;
			}
			expect(gap).toBeLessThan(0.2);
		}
	});

	it('reproduces chapter 3 counting slabs when the product is x·x²', () => {
		const p = productProbe(FUNCS.id, FUNCS.sq, 2, 0.01);
		// both strips survive; 0.0802 + 0.04 is exactly chapter 3's first-order part
		expect(p.leftDRight).toBeCloseTo(0.0802, 12);
		expect(p.rightDLeft).toBeCloseTo(0.04, 12);
		expect(p.ratio).toBeCloseTo(12.0601, 8); // the residue chapter 3 called 破项
		expect(p.limit).toBeCloseTo(3 * 2 * 2, 12); // d(x³) = 3x², arrived at twice
	});

	it('derives the measurement chapter 4 had to leave unexplained', () => {
		const p = productProbe(FUNCS.sin, FUNCS.sin, Math.PI / 4, 0.01);
		expect(p.ratio).toBeCloseTo(0.999933, 6); // what ch4's exercise could only measure
		expect(p.limit).toBeCloseTo(Math.sin(2 * (Math.PI / 4)), 12); // 2 sin cos = sin 2x
	});

	it('loses the corner entirely when one side cannot move', () => {
		// constant multiple: Δc = 0 ⇒ no corner, one strip ⇒ the c comes out front
		const p = productProbe(FUNCS.two, FUNCS.sin, 1, 0.01);
		expect(p.corner).toBe(0);
		expect(p.rightDLeft).toBe(0); // left = constant, so 右 d 左 vanishes
		expect(p.leftDRight).toBeCloseTo(2 * (Math.sin(1.01) - Math.sin(1)), 12);
		expect(p.limit).toBeCloseTo(2 * Math.cos(1), 12);
	});
});

describe('the chain of nudges down three number lines', () => {
	it('multiplies two sensitivities into the total, exactly', () => {
		for (const pair of chainPairs) {
			for (const x of [-1.2, 0.3, 1, 1.5]) {
				for (const dx of [0.1, 0.01, 0.005]) {
					const c = chainProbe(pair.inner, pair.outer, x, dx);
					expect(c.productOfRatios).toBeCloseTo(c.totalRatio, 12);
				}
			}
		}
	});

	it('walks the lesson’s own example on sin(x²)', () => {
		// x = 1.5 with dx = 0.1, exactly as the lesson draws it
		const c = chainProbe(FUNCS.sq, FUNCS.sin, 1.5, 0.1);
		expect(c.midValue).toBe(2.25);
		expect(c.midChange).toBeCloseTo(0.31, 12); // the nudge the middle line receives
		expect(c.midRatio).toBeCloseTo(3.1, 12); // ≈ 2x = 3
		expect(c.outerRatio).toBeCloseTo(-0.737799, 6); // ≈ cos(2.25)
		expect(c.totalRatio).toBeCloseTo(-2.287178, 6);
	});

	it('converges on outer′(inner) · inner′', () => {
		for (const pair of chainPairs) {
			const coarse = chainProbe(pair.inner, pair.outer, 1, 0.005);
			expect(Math.abs(coarse.midRatio - coarse.innerLimit)).toBeLessThan(0.01);
			expect(Math.abs(coarse.outerRatio - coarse.outerLimit)).toBeLessThan(0.01);
			expect(Math.abs(coarse.totalRatio - coarse.limit)).toBeLessThan(0.02);

			// a forward difference is first order, so ten finer dx means about ten times closer
			const fine = chainProbe(pair.inner, pair.outer, 1, 0.0005);
			expect(Math.abs(fine.totalRatio - fine.limit)).toBeLessThan(
				Math.abs(coarse.totalRatio - coarse.limit) / 2
			);
		}
	});

	it('depends on the order of the two functions', () => {
		const [sinOfSq, sqOfSin] = chainPairs;
		const a = chainProbe(sinOfSq.inner, sinOfSq.outer, 1, 0.005);
		const b = chainProbe(sqOfSin.inner, sqOfSin.outer, 1, 0.005);
		expect(a.limit).toBeCloseTo(Math.cos(1) * 2, 12); // cos(x²)·2x
		expect(b.limit).toBeCloseTo(2 * Math.sin(1) * Math.cos(1), 12); // 2 sin x cos x
		expect(a.limit).not.toBeCloseTo(b.limit, 6);
	});

	it('falls back to the limit when a line does not move at all', () => {
		const flat = { ...FUNCS.two, id: 'flat' }; // inner pinned: Δmid = 0
		const c = chainProbe(flat, FUNCS.sin, 1, 0.01);
		expect(c.midChange).toBe(0);
		expect(c.outerRatio).toBe(Math.cos(2)); // reported as the limit instead of NaN
	});
});
