import type { Vec3 } from '#lib/vector3.ts';

/**
 * Polynomials as vectors (chapter 11).
 *
 * `P₂` — everything of the form $`a + bx + cx²`$ — is a vector space: you can add two of them and
 * scale them, and nothing else is required of a "vector". That makes the three coefficients an
 * honest coordinate triple, so everything chapters 1–10 built (linear maps, bases, change of basis,
 * eigenvectors) applies to polynomials, functions, matrices, sounds… The helpers below keep that
 * claim checkable instead of poetic.
 */
export type Poly = readonly [number, number, number];

/** Three columns of three numbers, stored column-first like `Mat2`: `m[j]` is the image of eⱼ. */
export type Mat3 = readonly [Vec3, Vec3, Vec3];

export function evaluate(p: Poly, x: number): number {
	return p[0] + p[1] * x + p[2] * x * x;
}

/** d/dx — a linear map on `P₂`, which is the point of this whole module. */
export function derivative(p: Poly): Poly {
	return [p[1], 2 * p[2], 0];
}

export function apply3(m: Mat3, v: Vec3): Vec3 {
	return [
		m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
		m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
		m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]
	];
}

/**
 * Coordinates of `p` in the shifted basis {1, (x − h), (x − h)²}, i.e. "how much of each knob if I
 * describe this curve from x = h" — Taylor data, and chapter 9's change of basis word for word.
 */
export function taylorCoords(p: Poly, h: number): Vec3 {
	return [evaluate(p, h), p[1] + 2 * p[2] * h, p[2]];
}

/** Read a triple of shifted coordinates back as standard coefficients. */
export function fromTaylor(coords: Vec3, h: number): Poly {
	return [coords[0] - coords[1] * h + coords[2] * h * h, coords[1] - 2 * coords[2] * h, coords[2]];
}

/**
 * The change-of-basis matrix for that shift: its columns are the new basis vectors written in
 * standard coefficients, exactly as chapter 9 prescribes (`M` carries new coordinates to old ones).
 */
export function shiftMatrix(h: number): Mat3 {
	return [
		[1, 0, 0],
		[-h, 1, 0],
		[h * h, -2 * h, 1]
	];
}

/**
 * The derivative as a matrix on coefficient triples. Note it is the *same* matrix in every shifted
 * basis: d/dx kills 1, turns (x − h) into 1 and (x − h)² into 2(x − h), none of which mentions h.
 * Changing coordinates can make a linear map dramatically simpler — this is a tame example.
 */
export const DERIVATIVE_MATRIX: Mat3 = [
	[0, 0, 0],
	[1, 0, 0],
	[0, 2, 0]
];

/** Sample the curve for plotting, from `from` to `to` in `steps` pieces. */
export function samples(p: Poly, from: number, to: number, steps: number): number[] {
	const out: number[] = [];
	for (let i = 0; i <= steps; i += 1) {
		out.push(evaluate(p, from + ((to - from) * i) / steps));
	}
	return out;
}
