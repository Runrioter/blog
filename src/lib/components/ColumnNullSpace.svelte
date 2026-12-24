<script lang="ts">
	import { arrowHead } from '#lib/vector.ts';
	import {
		apply2,
		columnSpace,
		det2,
		dimension,
		inv2,
		nullSpace,
		reduce,
		solveSystem,
		solverPresets,
		type Mat2,
		type Vec2
	} from '#lib/matrix.ts';

	/**
	 * Chapter 7 demo: one plane, two questions. Drag the columns (where î and ĵ land) and a
	 * target vector b, then read off what the transformation can reach — its **column space** —
	 * what it swallows — its **null space** — and how many inputs land on b. Invertible gives a
	 * unique preimage A⁻¹b; collapse the plane to a line and the answer becomes either "no
	 * solution" or "a whole line of them", exactly as the picture says.
	 *
	 * Everything snaps to integers so determinants, spans and solutions stay exact.
	 */
	let { caption = '' }: { caption?: string } = $props();

	const SIZE = 520;
	const GRID = 4;
	const unit = SIZE / (GRID * 2 + 1);

	let cols = $state<Mat2>([
		[1, 0],
		[0, 1]
	]);
	let target = $state<Vec2>([3, 2]);
	let dragging = $state<number | null>(null);
	let root = $state<SVGSVGElement | undefined>();

	const px = (x: number) => SIZE / 2 + x * unit;
	const py = (y: number) => SIZE / 2 - y * unit;

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		return Object.is(r, -0) ? '0' : Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}

	const pair = (v: Vec2 | number[]) => `(${num(v[0])}, ${num(v[1])})`;

	function snap(n: number): number {
		return Math.max(-GRID, Math.min(GRID, Math.round(n)));
	}

	/** Handles 0/1 move the columns, handle 2 moves the target b. */
	function setPoint(i: number, x: number, y: number) {
		if (i === 2) {
			target = [snap(x), snap(y)];
			return;
		}
		cols = [i === 0 ? [snap(x), snap(y)] : cols[0], i === 1 ? [snap(x), snap(y)] : cols[1]];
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
		if (at) setPoint(i, at.x, at.y);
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
		const current = i === 2 ? target : cols[i];
		setPoint(i, current[0] + dx, current[1] + dy);
	}

	const det = $derived(det2(cols));
	const image = $derived(columnSpace(cols));
	const kernel = $derived(nullSpace(cols));
	const solution = $derived(solveSystem(cols, target));
	const inverse = $derived(inv2(cols));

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

	/** A subspace drawn as a line through the origin, extended past the visible board. */
	const spanLine = (direction: Vec2) => {
		const [dx, dy] = reduce(direction);
		const long = GRID * 3;
		return `${px(-dx * long)},${py(-dy * long)} ${px(dx * long)},${py(dy * long)}`;
	};

	const imageLabel = $derived(
		image.kind === 'plane'
			? `列空间 = 整个平面（秩 ${dimension(image)}）`
			: image.kind === 'line'
				? `列空间 = 沿 ${pair(image.direction)} 的直线（秩 ${dimension(image)}）`
				: '列空间 = 一个点 {0}（秩 0）'
	);

	const kernelLabel = $derived(
		kernel.kind === 'trivial'
			? '零空间 = 只有原点（单射：每个输出只有一个来源，零度 0）'
			: kernel.kind === 'line'
				? `零空间 = 沿 ${pair(kernel.direction)} 的直线被吞成 0（零度 ${dimension(kernel)}）`
				: '零空间 = 整个平面（零度 2）'
	);

	const solutionLabel = $derived(
		solution.kind === 'unique'
			? `A x = b 有唯一解 x = ${pair(solution.x)}`
			: solution.kind === 'line'
				? `A x = b 有无穷多解：特解 ${pair(solution.particular)} + t·${pair(solution.direction)}`
				: solution.kind === 'plane'
					? 'A x = b 对任意 x 都成立（整个平面都被压到原点）'
					: 'A x = b 无解：b 不在列空间里'
	);

	function applyPreset(matrix: Mat2) {
		cols = [
			[matrix[0][0], matrix[0][1]],
			[matrix[1][0], matrix[1][1]]
		];
	}

	const handles = () => [
		{ point: cols[0], label: `矩阵第 1 列，即 î 的落点，当前 ${pair(cols[0])}` },
		{ point: cols[1], label: `矩阵第 2 列，即 ĵ 的落点，当前 ${pair(cols[1])}` },
		{ point: target, label: `目标向量 b，当前 ${pair(target)}` }
	];
</script>

<figure class="solver my-10">
	<div class="solver-board">
		<svg
			bind:this={root}
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full touch-none select-none"
			role="img"
			aria-label={caption || '可拖动的列空间与零空间演示'}
		>
			{#each Array.from({ length: GRID * 2 + 1 }, (_, i) => i - GRID) as k (k)}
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

			{#if det !== 0}
				{#each latticeLines() as line, k (k)}
					<polyline
						points={line}
						fill="none"
						stroke="var(--accent)"
						stroke-width="0.8"
						opacity="0.3"
					/>
				{/each}
			{:else if image.kind === 'line'}
				<!-- everything lands on this one line -->
				<polyline
					points={spanLine(image.direction)}
					class="column-space-line"
					stroke-linecap="round"
				/>
			{/if}

			{#if kernel.kind === 'line'}
				<polyline points={spanLine(kernel.direction)} class="null-space-line" />
			{/if}

			<line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="var(--fg-faint)" stroke-width="1.4" />
			<line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="var(--fg-faint)" stroke-width="1.4" />

			<!-- the preimage, drawn from the origin: what b came from (or one particular answer) -->
			{#if solution.kind === 'unique' || solution.kind === 'line'}
				{const answer = $derived(solution.kind === 'unique' ? solution.x : solution.particular)}
				<g class="text-[var(--accent)]">
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(answer[0])}
						y2={py(answer[1])}
						stroke="currentColor"
						stroke-width="2.6"
						stroke-dasharray="9 6"
					/>
					<polygon points={arrowHead(0, 0, answer[0], answer[1], unit, SIZE)} fill="currentColor" />
					<text
						x={px(answer[0]) - unit * 0.3}
						y={py(answer[1]) - unit * 0.5}
						class="fill-current font-mono text-[16px] font-bold"
					>
						x
					</text>
				</g>
			{/if}

			{#each [cols[0], cols[1]] as col, i (i)}
				<g
					class={i === 0
						? 'text-sky-600 dark:text-sky-400'
						: 'text-emerald-600 dark:text-emerald-400'}
				>
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(col[0])}
						y2={py(col[1])}
						stroke="currentColor"
						stroke-width="3"
					/>
					{#if col[0] !== 0 || col[1] !== 0}
						<polygon points={arrowHead(0, 0, col[0], col[1], unit, SIZE)} fill="currentColor" />
					{/if}
					<!-- stacked offsets: a collapsed column still needs a readable label -->
					<text
						x={px(col[0]) + unit * 0.5}
						y={py(col[1]) + (i === 0 ? unit * 0.9 : -unit * 0.35)}
						class="fill-current font-mono text-[16px] font-bold"
					>
						{i === 0 ? 'L(î)' : 'L(ĵ)'}
					</text>
				</g>
			{/each}

			<g class="text-amber-600 dark:text-amber-400">
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(target[0])}
					y2={py(target[1])}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon points={arrowHead(0, 0, target[0], target[1], unit, SIZE)} fill="currentColor" />
				<text
					x={px(target[0]) + unit * 0.5}
					y={py(target[1]) + unit * 0.7}
					class="fill-current font-mono text-[16px] font-bold"
				>
					b
				</text>
			</g>

			{#each handles() as handle, i (i)}
				<circle
					cx={px(handle.point[0])}
					cy={py(handle.point[1])}
					r={unit * 0.85}
					class="handle cursor-grab"
					tabindex="0"
					role="button"
					aria-label="{handle.label}，可用方向键移动"
					onpointerdown={(e) => grab(e, i)}
					onpointermove={(e) => drag(e, i)}
					onpointerup={(e) => release(e, i)}
					onpointercancel={() => (dragging = null)}
					onkeydown={(e) => nudge(e, i)}
				/>
			{/each}
		</svg>
	</div>

	<div class="readout mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
		<span class="text-sky-600 dark:text-sky-400">
			<span class="font-bold">L(î)</span> = {pair(cols[0])}
		</span>
		<span class="text-emerald-600 dark:text-emerald-400">
			<span class="font-bold">L(ĵ)</span> = {pair(cols[1])}
		</span>
		<span class="text-amber-600 dark:text-amber-400">
			<span class="font-bold">b</span> = {pair(target)}
		</span>
		<span class="tone-muted">det = <strong>{num(det)}</strong></span>
	</div>

	<ul class="statements mt-2 space-y-1 text-sm">
		<li>{imageLabel}</li>
		<li>{kernelLabel}</li>
		<li class="tone-muted">
			秩 + 零度 = {dimension(image) + dimension(kernel)}（对 2×2 永远是 2）
		</li>
		<li class="tone-result font-bold">{solutionLabel}</li>
		{#if inverse}
			<li class="tone-muted">逆变换的列：A⁻¹ = [{pair(inverse[0])}, {pair(inverse[1])}]</li>
		{/if}
	</ul>

	<div class="mt-3 flex flex-wrap items-center gap-2">
		{#each solverPresets as preset (preset.label)}
			<button class="ctrl" onclick={() => applyPreset(preset.matrix)}>{preset.label}</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.solver {
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.solver-board {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
	}

	.column-space-line {
		fill: none;
		stroke: var(--accent);
		stroke-width: 7;
		opacity: 0.28;
	}

	.null-space-line {
		fill: none;
		stroke: var(--fg);
		stroke-width: 1.6;
		stroke-dasharray: 7 6;
		opacity: 0.65;
	}

	.readout,
	.statements {
		font-family: var(--font-mono);
		font-size: 0.82rem;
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
