/**
 * The 3D vector algebra the cross-product chapter needs.
 *
 * Vectors are `[x, y, z]` tuples to match `Vec2` in `matrix.ts`. Two facts drive the whole
 * chapter: `v × w` is perpendicular to both inputs, and it is the **dual vector of the signed
 * volume** — dotting any `x` against `v × w` gives the determinant of the matrix whose columns
 * are `v`, `w`, `x`. That identity is what makes the memorised formula unavoidable, so it gets
 * its own function (`det3`) and a test.
 */

export type Vec3 = readonly [number, number, number];

export function dot3(u: Vec3, v: Vec3): number {
	return u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
}

/** Determinant of the 3×3 matrix whose columns are `u`, `v`, `w` (cofactor expansion). */
export function det3(u: Vec3, v: Vec3, w: Vec3): number {
	const [a, d, g] = u; // column 1 → row entries a, d, g
	const [b, e, h] = v; // column 2 → b, e, h
	const [c, f, i] = w; // column 3 → c, f, i
	return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

/** Signed area vector: perpendicular to both inputs, length = area of the parallelogram. */
export function cross3(u: Vec3, v: Vec3): Vec3 {
	return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

export function scale3(v: Vec3, k: number): Vec3 {
	return [v[0] * k, v[1] * k, v[2] * k];
}

export function norm3(v: Vec3): number {
	return Math.hypot(v[0], v[1], v[2]);
}

/** Angle between two vectors in degrees (0 for parallel, 90 for perpendicular). */
export function angleBetween(u: Vec3, v: Vec3): number {
	const denom = norm3(u) * norm3(v);
	if (denom === 0) return 0;
	const cos = Math.min(1, Math.max(-1, dot3(u, v) / denom));
	return (Math.acos(cos) * 180) / Math.PI;
}

/** Parallelogram area — the magnitude of the cross product. */
export function area3(u: Vec3, v: Vec3): number {
	return norm3(cross3(u, v));
}

/** Azimuth `theta` from +x (degrees) plus elevation `phi` (degrees): one clean way to aim a vector. */
export function aim3(length: number, thetaDeg: number, phiDeg: number): Vec3 {
	const t = (thetaDeg * Math.PI) / 180;
	const p = (phiDeg * Math.PI) / 180;
	return [
		length * Math.cos(p) * Math.cos(t),
		length * Math.cos(p) * Math.sin(t),
		length * Math.sin(p)
	];
}
