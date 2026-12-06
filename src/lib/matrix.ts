/**
 * The tiny slice of matrix algebra the linear-algebra chapters compute interactively.
 *
 * Matrices are stored **column-first**, because that is how the series teaches them:
 * a matrix is literally "the basis vectors lined up as columns", so `m[0]` is where
 * î landed and `m[1]` is where ĵ landed. In textbook row notation
 * `[[a, b], [c, d]]`, that means `m[0] = (a, c)` and `m[1] = (b, d)`.
 */

export type Vec2 = readonly [number, number];

/** `[L(î), L(ĵ)]` — the two columns of a 2×2 matrix. */
export type Mat2 = readonly [Vec2, Vec2];

/** Signed area scale: how much a transformation stretches area, negative when it flips orientation. */
export function det2(m: Mat2): number {
	const [i, j] = m;
	return i[0] * j[1] - i[1] * j[0];
}

/** Matrix × vector = `x` times the first column + `y` times the second column. */
export function apply2(m: Mat2, v: Vec2): Vec2 {
	const [i, j] = m;
	return [v[0] * i[0] + v[1] * j[0], v[0] * i[1] + v[1] * j[1]];
}

/** Buttons for the interactive determinant demo, chosen so each one isolates a sign/magnitude case. */
export const detPresets: { label: string; matrix: Mat2 }[] = [
	{
		label: '恒等',
		matrix: [
			[1, 0],
			[0, 1]
		]
	},
	{
		label: '旋转90°',
		matrix: [
			[0, 1],
			[-1, 0]
		]
	},
	{
		label: '拉伸2×3',
		matrix: [
			[2, 0],
			[0, 3]
		]
	},
	{
		label: '剪切',
		matrix: [
			[1, 0],
			[1, 1]
		]
	},
	{
		label: '镜像x→-x',
		matrix: [
			[-1, 0],
			[0, 1]
		]
	},
	{
		label: '压扁成线段',
		matrix: [
			[1, 0],
			[2, 0]
		]
	}
];
