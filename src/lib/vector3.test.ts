import { describe, expect, it } from 'vitest';
import { aim3, angleBetween, area3, cross3, det3, dot3, norm3, scale3, type Vec3 } from './vector3';

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

describe('cross3', () => {
	it('obeys the right-hand rule on the basis', () => {
		expect(cross3(X, Y)).toEqual([0, 0, 1]);
		expect(cross3(Y, Z)).toEqual([1, 0, 0]);
		expect(cross3(Z, X)).toEqual([0, 1, 0]);
	});

	it('anti-commutes: swapping the inputs flips the arrow', () => {
		const v: Vec3 = [1, 2, 3];
		const w: Vec3 = [-2, 0, 4];
		expect(cross3(w, v)).toEqual(scale3(cross3(v, w), -1));
	});

	it('vanishes exactly when the inputs are parallel', () => {
		expect(cross3([1, 2, 3], [2, 4, 6])).toEqual([0, 0, 0]);
		expect(cross3([2, 0, 0], [5, 0, 0])).toEqual([0, 0, 0]);
	});

	it('is perpendicular to both of its inputs', () => {
		const v: Vec3 = [2, -1, 0.5];
		const w: Vec3 = [0, 3, -2];
		const u = cross3(v, w);
		expect(dot3(v, u)).toBeCloseTo(0);
		expect(dot3(w, u)).toBeCloseTo(0);
	});

	it('has length |v||w|sinθ — the sine factor is the area, not a rule to memorise', () => {
		const v = aim3(2, 0, 0);
		for (const theta of [0, 30, 60, 90, 135, 180]) {
			const w = aim3(1.5, theta, 0);
			const cos = Math.cos((theta * Math.PI) / 180);
			const sin = Math.sin((theta * Math.PI) / 180);
			// dot gives the cosine projection, area gives the sine one
			expect(dot3(v, w)).toBeCloseTo(2 * 1.5 * cos);
			expect(area3(v, w)).toBeCloseTo(2 * 1.5 * sin);
		}
	});

	it('satisfies the Lagrange identity |v × w|² = |v|²|w|² − (v·w)²', () => {
		const v: Vec3 = [1, -2, 0.5];
		const w: Vec3 = [3, 0, -1];
		const left = area3(v, w) ** 2;
		const right = norm3(v) ** 2 * norm3(w) ** 2 - dot3(v, w) ** 2;
		expect(left).toBeCloseTo(right);
	});
});

describe('duality: x · (v × w) is the signed volume of v, w, x', () => {
	it('equals the determinant built from the same three columns', () => {
		const triples: [Vec3, Vec3, Vec3][] = [
			[X, Y, Z],
			[
				[1, 2, 0],
				[0, 1, 0],
				[3, -1, 2]
			],
			[
				[2, -1, 0.5],
				[0, 3, -2],
				[1, 1, 1]
			],
			[
				[1, 0, 4],
				[-2, 3, 1],
				[0.5, -1, 2]
			]
		];
		for (const [v, w, x] of triples) {
			expect(dot3(x, cross3(v, w))).toBeCloseTo(det3(v, w, x));
		}
	});

	it('changes sign when two columns are swapped, and is zero for a repeated column', () => {
		const v: Vec3 = [1, 2, 0];
		const w: Vec3 = [0, 1, 0];
		const x: Vec3 = [3, -1, 2];
		expect(det3(w, v, x)).toBeCloseTo(-det3(v, w, x));
		expect(dot3(v, cross3(v, w))).toBeCloseTo(0); // v repeated → flat box
	});

	it('reads the cofactor recipe of the memorised formula', () => {
		// v × w with the mnemonic columns: M_x = v₂w₃ − v₃w₂ etc.
		const v: Vec3 = [1, 2, 3];
		const w: Vec3 = [4, 5, 6];
		expect(cross3(v, w)).toEqual([
			2 * 6 - 3 * 5,
			3 * 4 - 1 * 6,
			1 * 5 - 2 * 4 // (−3, 6, −3)
		]);
	});
});

describe('angleBetween', () => {
	it('measures the real angle, not an azimuth', () => {
		expect(angleBetween(X, Y)).toBeCloseTo(90);
		expect(angleBetween(X, scale3(X, 3))).toBeCloseTo(0);
		expect(angleBetween(X, scale3(X, -1))).toBeCloseTo(180);
		// lifted out of the plane: azimuth stays 60° while the true angle opens up
		expect(angleBetween([2, 0, 0], aim3(2, 60, 45))).toBeCloseTo(69.3, 1);
	});

	it('pairs with the cross product through |v||w|sin∠ = area', () => {
		const v: Vec3 = [2, 0, 0];
		for (const phi of [0, 25, 45, 70]) {
			const w = aim3(2, 60, phi);
			expect(VLEN_PRODUCT * Math.sin((angleBetween(v, w) * Math.PI) / 180)).toBeCloseTo(
				area3(v, w)
			);
		}
	});
});

const VLEN_PRODUCT = 2 * 2;

describe('aim3', () => {
	it('points along +x at zero angles and lifts with elevation', () => {
		expect(aim3(2, 0, 0)).toEqual([2, 0, 0]);
		expect(norm3(aim3(2, 45, 30))).toBeCloseTo(2);
		expect(aim3(1, 0, 90)[2]).toBeCloseTo(1);
	});
});
