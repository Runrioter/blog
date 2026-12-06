import { describe, expect, it } from 'vitest';
import { apply2, det2, detPresets, type Mat2 } from './matrix';

describe('det2', () => {
	it('leaves area alone for rotations and shears', () => {
		expect(
			det2([
				[1, 0],
				[0, 1]
			])
		).toBe(1); // identity
		expect(
			det2([
				[0, 1],
				[-1, 0]
			])
		).toBe(1); // 90° rotation
		expect(
			det2([
				[1, 0],
				[1, 1]
			])
		).toBe(1); // shear: same base, same height
	});

	it('multiplies area by the stretch factors', () => {
		expect(
			det2([
				[2, 0],
				[0, 3]
			])
		).toBe(6);
		expect(
			det2([
				[0.5, 0],
				[0, 0.5]
			])
		).toBeCloseTo(0.25);
	});

	it('goes negative when the transformation mirrors space', () => {
		expect(
			det2([
				[-1, 0],
				[0, 1]
			])
		).toBe(-1); // x → −x flips î, so ĵ×î ordering
	});

	it('is exactly zero when the columns are dependent', () => {
		expect(
			det2([
				[1, 0],
				[2, 0]
			])
		).toBe(0); // second column = 2× the first
		expect(
			det2([
				[0, 0],
				[0, 0]
			])
		).toBe(0);
	});

	it('flips sign when the two columns are swapped', () => {
		const m: Mat2 = [
			[2, 1],
			[-1, 3]
		];
		expect(det2([m[1], m[0]])).toBe(-det2(m));
	});
});

describe('apply2', () => {
	it('reads the matrix as a combination of its columns', () => {
		const shear: Mat2 = [
			[1, 0],
			[1, 1]
		];
		// 1·(1,0) + 1·(1,1)
		expect(apply2(shear, [1, 1])).toEqual([2, 1]);
		// x is the weight of the FIRST column, y of the second
		expect(
			apply2(
				[
					[3, 0],
					[0, 5]
				],
				[2, -1]
			)
		).toEqual([6, -5]);
	});
});

describe('detPresets', () => {
	it('ships one preset per teaching case, with the advertised determinant', () => {
		const byLabel = Object.fromEntries(
			detPresets.map((preset) => [preset.label, det2(preset.matrix)])
		);
		expect(byLabel).toEqual({
			恒等: 1,
			'旋转90°': 1,
			'拉伸2×3': 6,
			剪切: 1,
			'镜像x→-x': -1,
			压扁成线段: 0
		});
	});
});
