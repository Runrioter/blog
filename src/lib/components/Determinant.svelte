<script lang="ts">
	import { arrowHead } from '#lib/vector.ts';
	import { apply2, det2, detPresets, type Mat2 } from '#lib/matrix.ts';

	/**
	 * Determinant demo: drag the two columns (where î and ĵ land) and watch the
	 * image of the unit square — its signed area **is** the determinant. Presets
	 * isolate each teaching case: rotation/shear keep 1, stretching multiplies,
	 * mirroring goes negative, dependent columns collapse the plane to a line.
	 *
	 * Coordinates snap to whole numbers so every readout is an exact determinant.
	 */
	let { caption = '' }: { caption?: string } = $props();

	/** Internal user units — the svg scales responsively from this square box. */
	const SIZE = 520;
	/** Lattice half-extent shown; also the clamp for dragged columns. */
	const GRID = 4;
	const unit = SIZE / (GRID * 2 + 1);

	let cols = $state<Mat2>([
		[1, 0],
		[0, 1]
	]);
	let dragging = $state<number | null>(null);
	let root = $state<SVGSVGElement | undefined>();

	const px = (x: number) => SIZE / 2 + x * unit;
	const py = (y: number) => SIZE / 2 - y * unit;

	/** Trim ugly floats the way the other demos do. */
	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}

	const pair = (v: readonly [number, number]) => `(${num(v[0])}, ${num(v[1])})`;

	function snap(n: number): number {
		return Math.max(-GRID, Math.min(GRID, Math.round(n)));
	}

	function setCol(i: number, x: number, y: number) {
		const next: Mat2 = [
			i === 0 ? [snap(x), snap(y)] : cols[0],
			i === 1 ? [snap(x), snap(y)] : cols[1]
		];
		cols = next;
	}

	function fromPointer(event: PointerEvent) {
		const box = root?.getBoundingClientRect();
		if (!box) return null;
		const mx = ((event.clientX - box.left) / box.width) * SIZE;
		const my = ((event.clientY - box.top) / box.height) * SIZE;
		return { x: (mx - SIZE / 2) / unit, y: (SIZE / 2 - my) / unit };
	}

	function grab(event: PointerEvent & { currentTarget: Element }, i: number) {
		dragging = i;
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* synthetic events carry no pointer; the handlers still work inside the svg */
		}
	}

	function drag(event: PointerEvent, i: number) {
		if (dragging !== i) return;
		const at = fromPointer(event);
		if (at) setCol(i, at.x, at.y);
	}

	function release(event: PointerEvent & { currentTarget: Element }, i: number) {
		if (dragging === i) dragging = null;
		try {
			if (event.currentTarget.hasPointerCapture(event.pointerId)) {
				event.currentTarget.releasePointerCapture(event.pointerId);
			}
		} catch {
			/* nothing to release */
		}
	}

	function nudge(event: KeyboardEvent, i: number) {
		const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
		if (!dx && !dy) return;
		event.preventDefault();
		setCol(i, cols[i][0] + dx, cols[i][1] + dy);
	}

	const det = $derived(det2(cols));

	/** Integer lattice positions, e.g. [-4 … 4] for GRID = 4. */
	const TICKS = [...Array(GRID * 2 + 1).keys()].map((i) => i - GRID);

	/** Image of the unit square: origin → L(î) → L(î)+L(ĵ) → L(ĵ). */
	const imagePoints = () => [cols[0], apply2(cols, [1, 1]), cols[1]];

	const stateLabel = $derived(
		det === 0
			? '压扁成一条线（det = 0：降维，面积归零）'
			: det < 0
				? '镜像翻转（det < 0：朝向被翻面）'
				: '保持朝向（det > 0）'
	);

	/** Images of the integer lattice lines — the tiling that makes "area ×|det|" visible. */
	const latticeLines = () => {
		const out: string[] = [];
		for (let k = -GRID; k <= GRID; k += 1) {
			let vertical = '';
			let horizontal = '';
			for (let t = -GRID; t <= GRID; t += 1) {
				const v = apply2(cols, [k, t]);
				const h = apply2(cols, [t, k]);
				vertical += `${px(v[0])},${py(v[1])} `;
				horizontal += `${px(h[0])},${py(h[1])} `;
			}
			out.push(vertical.trim(), horizontal.trim());
		}
		return out;
	};

	const polygonPoints = () => [toPx([0, 0]), ...imagePoints().map(toPx)].join(' ');

	/** math point → svg user units (the origin must go through px/py too). */
	function toPx(p: readonly [number, number]): string {
		return `${px(p[0])},${py(p[1])}`;
	}

	function applyPreset(matrix: Mat2) {
		cols = [
			[matrix[0][0], matrix[0][1]],
			[matrix[1][0], matrix[1][1]]
		];
	}
</script>

<figure class="det my-10">
	<div class="det-board">
		<svg
			bind:this={root}
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full touch-none select-none"
			role="img"
			aria-label={caption || '可拖动的矩阵变换与平行四边形面积'}
		>
			<!-- where the lattice used to be -->
			{#each TICKS as k (k)}
				<line
					x1={px(k)}
					y1={0}
					x2={px(k)}
					y2={SIZE}
					stroke="var(--border-soft)"
					stroke-width={k % 2 === 0 ? 1 : 0.5}
					opacity="0.4"
				/>
				<line
					x1={0}
					y1={py(k)}
					x2={SIZE}
					y2={py(k)}
					stroke="var(--border-soft)"
					stroke-width={k % 2 === 0 ? 1 : 0.5}
					opacity="0.4"
				/>
			{/each}

			<!-- the transformed lattice, if it still spans the plane -->
			{#if det !== 0}
				{#each latticeLines() as line, k (k)}
					<polyline
						points={line}
						fill="none"
						stroke="var(--accent)"
						stroke-width="0.8"
						opacity="0.35"
					/>
				{/each}
			{/if}

			<!-- the unit square, for reference: area exactly 1 -->
			<polygon
				points={`${px(0)},${py(0)} ${px(1)},${py(0)} ${px(1)},${py(1)} ${px(0)},${py(1)}`}
				class="unit-square"
			/>

			<!-- its image: area = |det| -->
			<polygon points={polygonPoints()} class="image-square" />

			<line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="var(--fg-faint)" stroke-width="1.4" />
			<line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="var(--fg-faint)" stroke-width="1.4" />

			{#each cols as col, i (i)}
				<g
					class={i === 0
						? 'tone-i text-sky-600 dark:text-sky-400'
						: 'tone-j text-emerald-600 dark:text-emerald-400'}
				>
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(col[0])}
						y2={py(col[1])}
						stroke="currentColor"
						stroke-width="3"
					/>
					<polygon points={arrowHead(0, 0, col[0], col[1], unit, SIZE)} fill="currentColor" />
					<text
						x={px(col[0]) + unit * 0.5}
						y={py(col[1]) + unit * 0.7}
						class="fill-current font-mono text-[16px] font-bold"
					>
						{i === 0 ? 'L(î)' : 'L(ĵ)'}
					</text>
					<circle
						cx={px(col[0])}
						cy={py(col[1])}
						r={unit * 0.85}
						class="handle cursor-grab"
						tabindex="0"
						role="button"
						aria-label="矩阵第 {i + 1} 列，即 {i === 0 ? 'î' : 'ĵ'} 的落点，当前 {pair(
							col
						)}，可用方向键移动"
						onpointerdown={(e) => grab(e, i)}
						onpointermove={(e) => drag(e, i)}
						onpointerup={(e) => release(e, i)}
						onpointercancel={() => (dragging = null)}
						onkeydown={(e) => nudge(e, i)}
					/>
				</g>
			{/each}
		</svg>
	</div>

	<div class="readout mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
		<span class="tone-i text-sky-600 dark:text-sky-400">
			<span class="font-bold">L(î)</span> = {pair(cols[0])}
		</span>
		<span class="tone-j text-emerald-600 dark:text-emerald-400">
			<span class="font-bold">L(ĵ)</span> = {pair(cols[1])}
		</span>
		<span class="tone-muted">
			det = a·d − b·c = {num(cols[0][0])}·{num(cols[1][1])} − {num(cols[0][1])}·{num(cols[1][0])} =
			<strong>{num(det)}</strong>
		</span>
		<span class="tone-result font-bold">面积 = |det| = {num(Math.abs(det))}</span>
	</div>

	<div class="mt-1 text-sm text-[var(--fg-muted)]">{stateLabel}</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each detPresets as preset (preset.label)}
			<button class="ctrl" onclick={() => applyPreset(preset.matrix)}>{preset.label}</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.det {
		/* same "diagram, not hero" cap as the other plane demos */
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.det-board {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
	}

	.unit-square {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.4;
		stroke-dasharray: 6 5;
	}

	.image-square {
		fill: var(--accent);
		opacity: 0.22;
		stroke: var(--accent);
		stroke-width: 1.6;
	}

	.readout {
		font-family: var(--font-mono);
		font-size: 0.85rem;
		color: var(--fg-muted);
	}

	.tone-result {
		color: var(--accent);
	}

	.tone-muted {
		color: var(--fg-faint);
	}

	.handle {
		fill: transparent;
		touch-action: none;
	}

	.handle:hover,
	.handle:focus-visible {
		fill: color-mix(in oklab, currentcolor 18%, transparent);
		outline: none;
	}

	.ctrl {
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
		border: 1px solid var(--border);
		border-radius: 0.3rem;
		padding: 0.2rem 0.5rem;
		background: transparent;
		cursor: pointer;
	}

	.ctrl:hover {
		color: var(--fg);
		border-color: var(--accent);
	}
</style>
