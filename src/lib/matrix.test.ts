import { describe, expect, it } from 'vitest';
import {
	apply2,
	det2,
	detPresets,
	dimension,
	inv2,
	solve2,
	solveSystem,
	mul2,
	eigendecompose2,
	diagonalize2,
	characteristic2,
	eigenPresets,
	trace2,
	nullSpace,
	columnSpace,
	reduce,
	solverPresets,
	type Mat2,
	type Vec2
} from './matrix';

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

describe('inv2 / solve2', () => {
	it('undoes the transformation exactly', () => {
		const matrices: Mat2[] = [
			[
				[1, 0],
				[0, 1]
			],
			[
				[0, 1],
				[-1, 0]
			],
			[
				[3, 0],
				[1, 2]
			],
			[
				[1, 0],
				[1, 1]
			]
		];
		for (const m of matrices) {
			const inverse = inv2(m);
			expect(inverse).not.toBeNull();
			const back = apply2(inverse!, apply2(m, [2, -5]));
			expect(back[0]).toBeCloseTo(2);
			expect(back[1]).toBeCloseTo(-5);
		}
	});

	it('refuses to invent an inverse for a collapsed transformation', () => {
		expect(
			inv2([
				[1, 0],
				[0, 0]
			])
		).toBeNull(); // projection onto the x axis
		expect(
			inv2([
				[0, 0],
				[0, 0]
			])
		).toBeNull();
		expect(
			solve2(
				[
					[1, 0],
					[2, 0]
				],
				[1, 2]
			)
		).toBeNull();
	});
});

describe('mul2', () => {
	it('is composition: rightmost applies first', () => {
		const shear: Mat2 = [
			[1, 0],
			[1, 1]
		];
		const rotate: Mat2 = [
			[0, 1],
			[-1, 0]
		];
		const composed = mul2(rotate, shear);
		const v: Vec2 = [2, 3];
		expect(apply2(composed, v)).toEqual(apply2(rotate, apply2(shear, v)));
	});

	it('is not commutative', () => {
		const a: Mat2 = [
			[1, 0],
			[1, 1]
		];
		const b: Mat2 = [
			[2, 0],
			[0, 3]
		];
		expect(mul2(a, b)).not.toEqual(mul2(b, a));
	});

	it('re-expresses the reflection across y = 2x as diag(1, −1) in its own basis', () => {
		// chapter 9's worked example: basis (b1, b2) = along the line, perpendicular to it
		const m: Mat2 = [
			[1, 2],
			[-2, 1]
		];
		// reflection across y = 2x, stored as columns (images of î and ĵ)
		const a: Mat2 = [
			[-0.6, 0.8],
			[0.8, 0.6]
		];
		const inverse = inv2(m);
		if (!inverse) throw new Error('the basis vectors must be independent');
		const described = mul2(mul2(inverse, a), m);
		expect(described[0][0]).toBeCloseTo(1);
		expect(described[0][1]).toBeCloseTo(0);
		expect(described[1][0]).toBeCloseTo(0);
		expect(described[1][1]).toBeCloseTo(-1);
	});

	it("leaves a map's description unchanged when the basis is only rescaled", () => {
		const rotate: Mat2 = [
			[0, 1],
			[-1, 0]
		];
		const doubledAxes: Mat2 = [
			[2, 0],
			[0, 2]
		];
		const described = mul2(inv2(doubledAxes)!, mul2(rotate, doubledAxes));
		expect(described).toEqual(rotate);
	});

	it("keeps determinants equal for similar matrices (chapter 6's product rule)", () => {
		const m: Mat2 = [
			[1, 2],
			[3, 4]
		];
		const a: Mat2 = [
			[1, 0],
			[1, 1]
		];
		const described = mul2(inv2(m)!, mul2(a, m));
		expect(det2(described)).toBeCloseTo(det2(a));
	});
});

describe('coordinate change (chapter 9)', () => {
	it('reads the same arrow in another basis', () => {
		const m: Mat2 = [
			[1, 1],
			[0, 1]
		]; // b1 = (1,1), b2 = (0,1)
		const inStandard: Vec2 = [3, 2];
		// B-coordinates undo the change-of-basis matrix: M⁻¹ v
		expect(solve2(m, inStandard)).toEqual([3, -1]);
		// and those coordinates rebuild the arrow from the new basis vectors
		const coords: Vec2 = [3, -1];
		expect(apply2(m, coords)).toEqual(inStandard);
	});

	it('refuses to treat dependent vectors as a basis', () => {
		const m: Mat2 = [
			[1, 0],
			[2, 0]
		];
		expect(solve2(m, [1, 2])).toBeNull();
		expect(det2(m)).toBe(0);
	});
});

describe('columnSpace', () => {
	it('is the whole plane exactly when the determinant survives', () => {
		expect(
			columnSpace([
				[3, 0],
				[1, 2]
			])
		).toEqual({ kind: 'plane' });
	});

	it('falls back to a line spanned by whichever column is non-zero', () => {
		expect(
			columnSpace([
				[1, 0],
				[2, 0]
			])
		).toEqual({ kind: 'line', direction: [1, 0] });
		// first column is zero → the second one carries the span (3, 6) → (1, 2)
		expect(
			columnSpace([
				[0, 0],
				[3, 6]
			])
		).toEqual({ kind: 'line', direction: [1, 2] });
	});

	it('shrinks to a point for the zero matrix', () => {
		expect(
			columnSpace([
				[0, 0],
				[0, 0]
			])
		).toEqual({ kind: 'point' });
	});
});

describe('nullSpace', () => {
	it('is trivial exactly when nothing is swallowed', () => {
		expect(
			nullSpace([
				[0, 1],
				[-1, 0]
			])
		).toEqual({ kind: 'trivial' });
	});

	it('points along a direction the transformation kills', () => {
		// projection onto x: the whole y axis lands on zero
		expect(
			nullSpace([
				[1, 0],
				[0, 0]
			])
		).toEqual({ kind: 'line', direction: [0, 1] });
		// columns (1,0) and (2,0): (2,-1) is killed — 2·(1,0) + (-1)·(2,0) = 0
		const kernel = nullSpace([
			[1, 0],
			[2, 0]
		]);
		expect(kernel.kind).toBe('line');
		if (kernel.kind === 'line') {
			expect(
				apply2(
					[
						[1, 0],
						[2, 0]
					],
					kernel.direction
				)
			).toEqual([0, 0]);
		}
	});

	it('is the whole plane for the zero matrix', () => {
		expect(
			nullSpace([
				[0, 0],
				[0, 0]
			])
		).toEqual({ kind: 'plane' });
	});
});

describe('dimension', () => {
	it('keeps rank plus nullity at two — rank–nullity for 2×2', () => {
		const battery: Mat2[] = [
			[
				[1, 0],
				[0, 1]
			],
			[
				[2, 0],
				[0, 3]
			],
			[
				[1, 0],
				[1, 1]
			],
			[
				[-1, 0],
				[0, 1]
			],
			[
				[1, 0],
				[2, 0]
			],
			[
				[1, 0],
				[0, 0]
			],
			[
				[0, 0],
				[3, 6]
			],
			[
				[0, 0],
				[0, 0]
			]
		];
		for (const m of battery) {
			expect(dimension(columnSpace(m)) + dimension(nullSpace(m))).toBe(2);
		}
	});
});

describe('solveSystem', () => {
	it('returns the single preimage when the matrix is invertible', () => {
		// stored column-first: columns (1,2) and (3,4), i.e. x₁ + 3x₂ = 3 and 2x₁ + 4x₂ = 5
		const m: Mat2 = [
			[1, 2],
			[3, 4]
		];
		const sol = solveSystem(m, [3, 5]);
		expect(sol).toEqual({ kind: 'unique', x: [1.5, 0.5] });
		if (sol.kind === 'unique') expect(apply2(m, sol.x)).toEqual([3, 5]);
	});

	it('shows the whole solution line when the system is under-determined', () => {
		// both columns ride the x axis, so only targets on that line are reachable
		const m: Mat2 = [
			[1, 0],
			[2, 0]
		];
		const sol = solveSystem(m, [3, 0]);
		if (sol.kind !== 'line') throw new Error(`expected a solution line, got ${sol.kind}`);
		expect(apply2(m, sol.particular)).toEqual([3, 0]);
		// sliding along the null space keeps you on the same output
		const slid: Vec2 = [sol.particular[0] + sol.direction[0], sol.particular[1] + sol.direction[1]];
		expect(apply2(m, slid)[0]).toBeCloseTo(3);
		expect(apply2(m, slid)[1]).toBeCloseTo(0);
	});

	it('says plainly when b is out of reach', () => {
		expect(
			solveSystem(
				[
					[1, 0],
					[0, 0]
				],
				[0, 2]
			)
		).toEqual({ kind: 'none' });
		expect(
			solveSystem(
				[
					[0, 0],
					[0, 0]
				],
				[1, 1]
			)
		).toEqual({ kind: 'none' });
	});

	it('says every input works when everything maps to zero', () => {
		expect(
			solveSystem(
				[
					[0, 0],
					[0, 0]
				],
				[0, 0]
			)
		).toEqual({ kind: 'plane' });
	});
});

describe('reduce', () => {
	it('canonicalises direction vectors for the readout', () => {
		expect(reduce([-2, 4])).toEqual([1, -2]);
		expect(reduce([0, -3])).toEqual([0, 1]);
		expect(reduce([3, 6])).toEqual([1, 2]);
	});
});

describe('solverPresets', () => {
	it('covers both solvable families and both failure modes', () => {
		const kinds = detKindSummary();
		expect(kinds.get('恒等')).toBe('unique');
		expect(kinds.get('剪切')).toBe('unique');
		expect(kinds.get('投影到x轴')).toBe('line-or-none');
		expect(kinds.get('两列重合')).toBe('line-or-none');
	});
});

function detKindSummary(): Map<string, string> {
	const out = new Map<string, string>();
	for (const preset of solverPresets) {
		const invertible = inv2(preset.matrix) !== null;
		out.set(preset.label, invertible ? 'unique' : 'line-or-none');
	}
	return out;
}

describe('change of basis (extra answers)', () => {
	it('keeps a 90° rotation’s matrix in the (1,1), (−1,1) basis', () => {
		const rotate: Mat2 = [
			[0, 1],
			[-1, 0]
		];
		const m: Mat2 = [
			[1, 1],
			[-1, 1]
		]; // b₁ = (1,1), b₂ = (−1,1): the standard frame turned and stretched by √2
		expect(mul2(inv2(m)!, mul2(rotate, m))).toEqual(rotate);
	});

	it('squares a diagonal description trivially, then carries it back', () => {
		const m: Mat2 = [
			[1, 2],
			[-2, 1]
		];
		const diag: Mat2 = [
			[2, 0],
			[0, 3]
		];
		const inverse = inv2(m)!;
		const inStandard = mul2(m, mul2(diag, inverse)); // A = M D M⁻¹
		expect(det2(inStandard)).toBeCloseTo(6);
		// A² is diag(4, 9) in the same basis — no matrix powers to multiply out
		const squaredInBasis = mul2(inverse, mul2(mul2(inStandard, inStandard), m));
		// carried back through M the entries pick up float noise, so compare componentwise
		expect(squaredInBasis[0][0]).toBeCloseTo(4);
		expect(squaredInBasis[0][1]).toBeCloseTo(0);
		expect(squaredInBasis[1][0]).toBeCloseTo(0);
		expect(squaredInBasis[1][1]).toBeCloseTo(9);
	});
});

describe('eigendecompose2 (chapter 10)', () => {
	const stretch: Mat2 = [
		[3, 0],
		[0, 1]
	]; // display [[3, 0], [0, 1]] — the axes only get stretched
	const reflection: Mat2 = [
		[-0.6, 0.8],
		[0.8, 0.6]
	]; // across y = 2x (chapter 9's example)
	const shear: Mat2 = [
		[1, 0],
		[1, 1]
	]; // display [[1, 1], [0, 1]]
	const rotate: Mat2 = [
		[0, 1],
		[-1, 0]
	];
	const doubled: Mat2 = [
		[2, 0],
		[0, 2]
	];
	const fibonacci: Mat2 = [
		[1, 1],
		[1, 0]
	]; // display [[1, 1], [1, 0]]

	it('stretches have two invariant lines with their own factors', () => {
		const report = eigendecompose2(stretch);
		expect(report.kind).toBe('distinct');
		if (report.kind !== 'distinct') return;
		expect(report.lines[0]).toEqual({ value: 3, direction: [1, 0] });
		expect(report.lines[1]).toEqual({ value: 1, direction: [0, 1] });
	});

	it('a reflection keeps one line and flips the perpendicular one', () => {
		const report = eigendecompose2(reflection);
		expect(report.kind).toBe('distinct');
		if (report.kind !== 'distinct') return;
		expect(report.lines[0]).toEqual({ value: 1, direction: [1, 2] });
		expect(report.lines[1]).toEqual({ value: -1, direction: [2, -1] });
	});

	it('a shear has one repeated root and only a single invariant line', () => {
		const report = eigendecompose2(shear);
		expect(report.kind).toBe('repeated');
		if (report.kind !== 'repeated') return;
		expect(report.value).toBeCloseTo(1);
		expect(report.line.direction).toEqual([1, 0]);
	});

	it('a rotation has no real invariant line at all', () => {
		const report = eigendecompose2(rotate);
		expect(report.kind).toBe('rotation');
		if (report.kind !== 'rotation') return;
		expect(report.real).toBeCloseTo(0);
		expect(report.imag).toBeCloseTo(1);
		// trace and determinant still read off the complex pair: tr = 2·real, det = real² + imag²
		expect(trace2(rotate)).toBeCloseTo(2 * report.real);
		expect(det2(rotate)).toBeCloseTo(report.real ** 2 + report.imag ** 2);
	});

	it('a uniform scaling leaves every direction alone', () => {
		const report = eigendecompose2(doubled);
		expect(report).toEqual({ kind: 'scalar', value: 2 });
	});

	it('the Fibonacci matrix reaches the golden ratio', () => {
		const phi = (1 + Math.sqrt(5)) / 2;
		const report = eigendecompose2(fibonacci);
		expect(report.kind).toBe('distinct');
		if (report.kind !== 'distinct') return;
		expect(report.lines[0].value).toBeCloseTo(phi);
		expect(report.lines[1].value).toBeCloseTo(1 - phi);
		// irrational slopes stay decimals instead of being rounded into fake integers
		expect(report.lines[0].direction[0]).toBeCloseTo(1);
		expect(report.lines[0].direction[1]).toBeCloseTo(1 / phi);
	});

	it('every reported line really is invariant: A·v = λv', () => {
		for (const preset of eigenPresets) {
			const report = eigendecompose2(preset.matrix);
			const lines =
				report.kind === 'distinct' ? report.lines : report.kind === 'repeated' ? [report.line] : [];
			for (const line of lines) {
				expect(apply2(preset.matrix, line.direction).map((n) => n.toFixed(6))).toEqual(
					line.direction.map((n) => (n * line.value).toFixed(6))
				);
			}
		}
	});

	it('trace is the sum and det the product of the eigenvalues', () => {
		const cases: Mat2[] = [
			[
				[3, 0],
				[1, 2]
			], // display [[3, 1], [0, 2]] — the article's worked example
			[
				[-0.6, 0.8],
				[0.8, 0.6]
			],
			[
				[1, 1],
				[1, 0]
			],
			[
				[1, 0],
				[1, 1]
			]
		];
		for (const m of cases) {
			const report = eigendecompose2(m);
			if (report.kind === 'rotation' || report.kind === 'scalar') continue;
			const values =
				report.kind === 'distinct'
					? report.lines.map((l) => l.value)
					: [report.value, report.value];
			expect(trace2(m)).toBeCloseTo(values[0] + values[1]);
			expect(det2(m)).toBeCloseTo(values[0] * values[1]);
		}
	});

	it('reads the worked example as λ = 3 along x and λ = 2 along (1, -1)', () => {
		const report = eigendecompose2([
			[3, 0],
			[1, 2]
		]);
		expect(report.kind).toBe('distinct');
		if (report.kind !== 'distinct') return;
		expect(report.lines[0]).toEqual({ value: 3, direction: [1, 0] });
		expect(report.lines[1]).toEqual({ value: 2, direction: [1, -1] });
	});

	it('characteristic2 reports the coefficients the roots came from', () => {
		expect(
			characteristic2([
				[3, 0],
				[1, 2]
			])
		).toEqual({ trace: 5, det: 6, discriminant: 1 });
	});
});

describe('diagonalize2 (chapter 9 and 10 meet)', () => {
	it('turns a reflection into diag(1, -1) in its own eigenbasis', () => {
		const result = diagonalize2([
			[-0.6, 0.8],
			[0.8, 0.6]
		]);
		if (!result) throw new Error('a reflection has an eigenbasis');
		expect(result.diagonal[0][0]).toBeCloseTo(1);
		expect(result.diagonal[0][1]).toBeCloseTo(0);
		expect(result.diagonal[1][0]).toBeCloseTo(0);
		expect(result.diagonal[1][1]).toBeCloseTo(-1);
	});

	it('rebuilds the original matrix as M D M⁻¹', () => {
		const m: Mat2 = [
			[3, 0],
			[1, 2]
		];
		const result = diagonalize2(m);
		if (!result) throw new Error('two distinct roots give an eigenbasis');
		const inverse = inv2(result.basis);
		if (!inverse) throw new Error('two different lines are independent');
		const rebuilt = mul2(result.basis, mul2(result.diagonal, inverse));
		for (let column = 0; column < 2; column += 1) {
			for (let row = 0; row < 2; row += 1) {
				expect(rebuilt[column][row]).toBeCloseTo(m[column][row]);
			}
		}
	});

	it('refuses for a shear and for a rotation — no real eigenbasis exists', () => {
		expect(
			diagonalize2([
				[1, 0],
				[1, 1]
			])
		).toBeNull();
		expect(
			diagonalize2([
				[0, 1],
				[-1, 0]
			])
		).toBeNull();
	});
});
