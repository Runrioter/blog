/**
 * Shared SVG geometry for the linear-algebra plane components.
 *
 * `arrowHead` returns the `points` attribute of an arrowhead polygon for an
 * arrow drawn from the math point `(x1, y1)` to `(x2, y2)`. The head's
 * direction is derived from the *math* delta — in screen space that is
 * `(dx, -dy)`, because the y axis points up in math but down in SVG — so
 * callers pass coordinates only and can never mis-compute the direction.
 * (Every "arrowhead points the wrong way" bug in this repo came from
 * hand-rolling `tip - tail` out of screen coordinates and dropping an
 * offset, e.g. forgetting the origin sits at `size / 2`, not 0.)
 *
 * For the common case of a vector from the plane's origin, call
 * `arrowHead(0, 0, x, y, unit)`. For a construction segment (say the
 * tip-to-tail parallelogram side), pass its actual tail and tip.
 */
export const PLANE_SIZE = 520;

/**
 * Arrowhead polygon points for the arrow (x1, y1) → (x2, y2).
 *
 * @param x1,y1 math coords of the tail
 * @param x2,y2 math coords of the tip (up is positive y)
 * @param unit  pixels per math unit
 * @param size  viewBox side length (the plane is square; origin at size/2)
 * @returns an SVG `points` string, or '' for a zero-length arrow
 */
export function arrowHead(
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	unit: number,
	size: number = PLANE_SIZE
): string {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len = Math.hypot(dx, dy);
	if (len < 1e-6) return '';
	const c = size / 2;
	const tx = c + x2 * unit; // tip, screen coords
	const ty = c - y2 * unit;
	const ux = dx / len; // unit direction, screen space: math (dx, dy) → (dx, -dy)
	const uy = -dy / len;
	const hl = unit * 0.5; // head length
	const hw = unit * 0.21; // head half-width
	const bx = tx - ux * hl; // base centre, one head-length back toward the tail
	const by = ty - uy * hl;
	return `${tx},${ty} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`;
}
