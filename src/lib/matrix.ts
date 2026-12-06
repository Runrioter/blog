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

/**
 * Inverses, column space and null space — the vocabulary of chapter 7. Everything here stays
 * geometric: `A x = b` asks "which input does my transformation send to `b`?", so solvability is
 * about how far the columns reach (column space) and about how much gets swallowed (null space).
 */

/** Inverse as `[L⁻¹(î), L⁻¹(ĵ)]`, or `null` when a dimension was collapsed (det = 0). */
export function inv2(m: Mat2): Mat2 | null {
	const det = det2(m);
	if (det === 0) return null;
	const [a, c] = m[0];
	const [b, d] = m[1];
	return [
		[d / det, -c / det],
		[-b / det, a / det]
	];
}

/**
 * Compose two transformations: `mul2(A, B)` is "apply B first, then A", so its columns are just
 * A acting on each of B's columns — literally chapter 4's column-tracking rule.
 */
export function mul2(a: Mat2, b: Mat2): Mat2 {
	return [apply2(a, b[0]), apply2(a, b[1])];
}

/** Undo the transformation on `b` — the single input it came from, or `null` if not invertible. */
export function solve2(m: Mat2, b: Vec2): Vec2 | null {
	const inverse = inv2(m);
	return inverse ? apply2(inverse, b) : null;
}

/** Drop common factors and a leading minus so directions read as `(1, -2)`, not `(-2, 4)`. */
export function reduce(v: Vec2): Vec2 {
	const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
	const k = gcd(Math.round(v[0]), Math.round(v[1])) || 1;
	// `-0` shows up whenever the input came from negating a zero — keep it out of the readout.
	const bare = (n: number) => (Object.is(n, -0) ? 0 : n);
	const out: Vec2 = [bare(v[0] / k), bare(v[1] / k)];
	const flipped: Vec2 = out[0] < 0 || (out[0] === 0 && out[1] < 0) ? [-out[0], -out[1]] : out;
	return [bare(flipped[0]), bare(flipped[1])];
}

/** Span of the columns: all of `R²`, one line, or a single point. */
export type ColumnSpace = { kind: 'plane' } | { kind: 'line'; direction: Vec2 } | { kind: 'point' };

/** What lands on zero: only the origin (injective), a line, or the whole plane. */
export type NullSpace = { kind: 'trivial' } | { kind: 'line'; direction: Vec2 } | { kind: 'plane' };

/**
 * A·adj(A) = det(A)·I, so once det = 0 every column of adj(A) is annihilated by A — which gives
 * the null-space direction without any elimination bookkeeping. `null` for the zero matrix, whose
 * null space is everything.
 */
function kernelDirection(m: Mat2): Vec2 | null {
	const [a, c] = m[0];
	const [b, d] = m[1];
	const candidates: Vec2[] = [
		[d, -c],
		[-b, a]
	];
	for (const candidate of candidates) {
		if (candidate.some((n) => n !== 0)) return reduce(candidate);
	}
	return null;
}

export function columnSpace(m: Mat2): ColumnSpace {
	if (det2(m) !== 0) return { kind: 'plane' };
	const [first, second] = m;
	const direction = first.some((n) => n !== 0) ? first : second;
	if (direction.every((n) => n === 0)) return { kind: 'point' };
	return { kind: 'line', direction: reduce(direction) };
}

export function nullSpace(m: Mat2): NullSpace {
	if (det2(m) !== 0) return { kind: 'trivial' };
	const direction = kernelDirection(m);
	return direction ? { kind: 'line', direction } : { kind: 'plane' };
}

/** Rank / nullity — how many dimensions survive versus how many got swallowed. */
const DIMENSIONS: Record<ColumnSpace['kind'] | NullSpace['kind'], number> = {
	plane: 2,
	line: 1,
	point: 0,
	trivial: 0
};

export function dimension(space: ColumnSpace | NullSpace): number {
	return DIMENSIONS[space.kind];
}

/** Every input that lands on `b`, told in one go. */
export type Solution =
	| { kind: 'unique'; x: Vec2 }
	| { kind: 'line'; particular: Vec2; direction: Vec2 }
	| { kind: 'plane' }
	| { kind: 'none' };

const cross = (u: Vec2, v: Vec2) => u[0] * v[1] - u[1] * v[0];

export function solveSystem(m: Mat2, b: Vec2): Solution {
	const unique = solve2(m, b);
	if (unique) return { kind: 'unique', x: unique };

	const image = columnSpace(m);
	const targetIsZero = b.every((n) => n === 0);
	if (image.kind === 'point') return targetIsZero ? { kind: 'plane' } : { kind: 'none' };
	// Rank 1: solvable exactly when b lies on the line the columns span.
	if (image.kind !== 'line' || cross(image.direction, b) !== 0) return { kind: 'none' };

	// On that line one column is enough to carry b; the other weight stays free at zero, and
	// the full solution set then slides along the null space.
	const carrier = m[0].some((n) => n !== 0) ? m[0] : m[1];
	const scale = (b[0] * carrier[0] + b[1] * carrier[1]) / (carrier[0] ** 2 + carrier[1] ** 2);
	const particular: Vec2 = m[0].some((n) => n !== 0) ? [scale, 0] : [0, scale];
	const direction = kernelDirection(m);
	if (!direction) return targetIsZero ? { kind: 'plane' } : { kind: 'none' };
	return { kind: 'line', particular, direction };
}

/** Presets for the inverse / column-space demo: invertible cases plus each failure mode. */
/**
 * Eigen-data for 2×2 maps (chapter 10). Everything is derived from the characteristic polynomial
 * of `[[a, b], [c, d]]`, which in 2D is `λ² − tr·λ + det`, plus one trick borrowed from chapter 7:
 * an eigenvector for λ is a null vector of `A − λI`, and `B·adj(B) = det(B)·I` hands us that null
 * vector without any elimination.
 */

/** Numbers this close together count as the same eigenvalue (λ usually arrives through a sqrt). */
const EPS = 1e-9;

/** Trace — with the determinant it fixes the characteristic polynomial `λ² − tr·λ + det`. */
export function trace2(m: Mat2): number {
	return m[0][0] + m[1][1];
}

/** The two coefficients plus the discriminant that decides how many real eigen-directions exist. */
export type Characteristic = { trace: number; det: number; discriminant: number };

export function characteristic2(m: Mat2): Characteristic {
	const trace = trace2(m);
	const det = det2(m);
	return { trace, det, discriminant: trace * trace - 4 * det };
}

/** One invariant line and how much the map stretches along it (negative = flips direction). */
export type EigenLine = { value: number; direction: Vec2 };

/**
 * What the invariant directions of a 2×2 map can look like: two distinct lines, one repeated root
 * with a single line (a shear), every direction at once (`λI`), or none — a rotation only turns.
 */
export type EigenReport =
	| { kind: 'distinct'; lines: [EigenLine, EigenLine] }
	| { kind: 'repeated'; value: number; line: EigenLine }
	| { kind: 'scalar'; value: number }
	| { kind: 'rotation'; real: number; imag: number };

/** `A − λI`, in the column-first layout. */
function shifted(m: Mat2, lambda: number): Mat2 {
	return [
		[m[0][0] - lambda, m[0][1]],
		[m[1][0], m[1][1] - lambda]
	];
}

/**
 * Eigen directions arrive as irrational floats. Scale to the largest component and step back to a
 * whole-number ratio when one exists, so a shear reads `(1, 0)`; genuinely irrational slopes (the
 * golden-ratio eigenvectors of the Fibonacci matrix) stay decimals instead of being faked.
 */
function niceDirection(v: Vec2): Vec2 {
	const max = Math.max(Math.abs(v[0]), Math.abs(v[1])) || 1;
	const scaled: Vec2 = [v[0] / max, v[1] / max];
	for (const k of [1, 2, 3, 4, 5, 6]) {
		const candidate: Vec2 = [scaled[0] * k, scaled[1] * k];
		if (candidate.every((n) => Math.abs(n - Math.round(n)) < 1e-7)) {
			return reduce([Math.round(candidate[0]), Math.round(candidate[1])]);
		}
	}
	// same sign convention as `reduce`: the leading component points positive
	return scaled[0] < 0 ? [-scaled[0], -scaled[1]] : scaled;
}

/** Eigenvalue + its invariant line, or `null` when the whole plane is invariant (`A = λI`). */
function eigenLine(m: Mat2, lambda: number): EigenLine | null {
	const direction = kernelDirection(shifted(m, lambda));
	return direction ? { value: lambda, direction: niceDirection(direction) } : null;
}

/** Solve `λ² − tr·λ + det = 0` and classify the invariant directions that come out. */
export function eigendecompose2(m: Mat2): EigenReport {
	const { trace, discriminant } = characteristic2(m);
	if (discriminant < -EPS) {
		// a complex pair λ = real ± imag·i: no real line survives (chapter 6's rotation story)
		return { kind: 'rotation', real: trace / 2, imag: Math.sqrt(-discriminant) / 2 };
	}
	const root = Math.sqrt(Math.max(0, discriminant));
	const larger = (trace + root) / 2;
	const smaller = (trace - root) / 2;
	if (Math.abs(larger - smaller) <= EPS) {
		const line = eigenLine(m, larger);
		// one root: either exactly one invariant line (a shear) or every direction at once (`λI`)
		return line ? { kind: 'repeated', value: larger, line } : { kind: 'scalar', value: larger };
	}
	const first = eigenLine(m, larger);
	const second = eigenLine(m, smaller);
	if (!first || !second) {
		throw new Error('a matrix with two distinct roots always has two invariant lines');
	}
	return { kind: 'distinct', lines: [first, second] };
}

/**
 * When the two invariant lines are different, they make a basis, and describing the map in it is
 * diagonal — chapter 9's `A′ = M⁻¹AM` with `M` built from the eigenvectors. `null` otherwise: a
 * shear or a rotation has no real eigenbasis to change into.
 */
export function diagonalize2(m: Mat2): { basis: Mat2; diagonal: Mat2 } | null {
	const report = eigendecompose2(m);
	if (report.kind !== 'distinct') return null;
	const basis: Mat2 = [report.lines[0].direction, report.lines[1].direction];
	const inverse = inv2(basis);
	if (!inverse) return null;
	return { basis, diagonal: mul2(inverse, mul2(m, basis)) };
}

/** Presets for the eigen demo: one per way a 2×2 map can treat its invariant directions. */
export const eigenPresets: { label: string; matrix: Mat2 }[] = [
	{
		label: '拉伸 3×1',
		matrix: [
			[3, 0],
			[0, 1]
		]
	},
	{
		label: '反射 y=2x',
		matrix: [
			[-0.6, 0.8],
			[0.8, 0.6]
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
		label: '旋转90°',
		matrix: [
			[0, 1],
			[-1, 0]
		]
	},
	{
		label: '均匀放大',
		matrix: [
			[2, 0],
			[0, 2]
		]
	},
	{
		label: 'Fibonacci',
		matrix: [
			[1, 1],
			[1, 0]
		]
	}
];

export const solverPresets: { label: string; matrix: Mat2 }[] = [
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
		label: '投影到x轴',
		matrix: [
			[1, 0],
			[0, 0]
		]
	},
	{
		label: '两列重合',
		matrix: [
			[1, 0],
			[2, 0]
		]
	}
];
