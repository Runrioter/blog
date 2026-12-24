<script lang="ts">
	import { arrowHead } from '#lib/vector.ts';
	import {
		apply2,
		characteristic2,
		det2,
		diagonalize2,
		eigenPresets,
		eigendecompose2,
		type Mat2,
		type Vec2
	} from '#lib/matrix.ts';

	/**
	 * Chapter 10 demo: hunt for the directions a map refuses to turn.
	 *
	 * Drag the two columns of A and every invariant line is recomputed and drawn across the whole
	 * board; the amber probe shows what an ordinary vector does (its dashed image leaves the line),
	 * while a probe parked on one of those lines stays on it — that is what "eigenvector" claims.
	 * When two different invariant lines exist the panel also shows chapter 9's payoff: describing
	 * A in that basis is diagonal, with the eigenvalues on the diagonal.
	 */
	let { caption = '' }: { caption?: string } = $props();

	const SIZE = 520;
	const GRID = 4;
	const unit = SIZE / (GRID * 2 + 1);

	let matrix = $state<Mat2>([
		[3, 0],
		[0, 1]
	]);
	let probe = $state<Vec2>([2, 3]);
	let dragging = $state<number | null>(null);
	let root = $state<SVGSVGElement | undefined>();

	const px = (x: number) => SIZE / 2 + x * unit;
	const py = (y: number) => SIZE / 2 - y * unit;

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		if (Object.is(r, -0)) return '0';
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}

	const pair = (v: readonly number[]) => `(${num(v[0])}, ${num(v[1])})`;

	function snap(n: number): number {
		return Math.max(-GRID, Math.min(GRID, Math.round(n)));
	}

	function setPoint(i: number, x: number, y: number) {
		if (i === 2) {
			probe = [snap(x), snap(y)];
			return;
		}
		matrix = [i === 0 ? [snap(x), snap(y)] : matrix[0], i === 1 ? [snap(x), snap(y)] : matrix[1]];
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
			/* synthetic events carry no pointer; handlers still work inside the svg */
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
		const current = i === 2 ? probe : matrix[i];
		setPoint(i, current[0] + dx, current[1] + dy);
	}

	const report = $derived(eigendecompose2(matrix));
	const eigen = $derived(
		report.kind === 'distinct' ? [...report.lines] : report.kind === 'repeated' ? [report.line] : []
	);
	const characteristic = $derived(characteristic2(matrix));
	const factored = $derived(diagonalize2(matrix));
	const image = $derived(apply2(matrix, probe));
	/** the probe is on an invariant line exactly when A·x stays parallel to x */
	const onEigenLine = $derived.by(() => {
		const cross = probe[0] * image[1] - probe[1] * image[0];
		const scale = Math.hypot(...probe) * Math.hypot(...image);
		return scale > 1e-9 && Math.abs(cross) < 1e-6 * Math.max(1, scale);
	});

	/**
	 * A direction as a full line across the board, plus the arrow that shows the factor: length is
	 * |λ| along the unit direction (clamped so a λ of 7 still fits), sign picks which way it points.
	 */
	function eigenShape(direction: Vec2, value: number) {
		const length = Math.hypot(direction[0], direction[1]) || 1;
		const unitLength = (GRID + 1) / length;
		const far: Vec2 = [direction[0] * unitLength, direction[1] * unitLength];
		const reach = Math.min(Math.abs(value), GRID - 0.4);
		const sign = Math.sign(value || 1);
		const tip: Vec2 = [
			(direction[0] / length) * reach * sign,
			(direction[1] / length) * reach * sign
		];
		return { far, tip };
	}

	/**
	 * Each λ number goes to the far end of its own line, on alternating sides: eigen lines always
	 * cross at the origin, so labels parked near the arrow heads printed on top of each other.
	 */
	function eigenLabel(direction: Vec2, index: number): { x: number; y: number; anchor: string } {
		const length = Math.hypot(direction[0], direction[1]) || 1;
		const ux = direction[0] / length;
		const uy = direction[1] / length;
		const reach = GRID - 0.55;
		const up: Vec2 = ux >= 0 ? [ux * reach, uy * reach] : [-ux * reach, -uy * reach];
		const rightSide = index % 2 === 0;
		const at: Vec2 = rightSide ? up : [-up[0], -up[1]];
		return {
			x: px(at[0]) + (rightSide ? 4 : -4),
			y: py(at[1]) - 8,
			anchor: rightSide ? 'start' : 'end'
		};
	}

	/** Presets light up only for the matrix actually on the board. */
	function sameMatrix(a: Mat2, b: Mat2): boolean {
		return a[0][0] === b[0][0] && a[0][1] === b[0][1] && a[1][0] === b[1][0] && a[1][1] === b[1][1];
	}

	/**
	 * One tidy sentence about the characteristic polynomial, e.g. `特征多项式 λ² − 4λ + 3（tr = 4、det = 3），
	 * 判别式 = 4`. Two typographic rules: the λ coefficient is minus the trace (a positive trace
	 * prints `− 4λ`), and zero terms drop out rather than printing `+ 0λ`.
	 */
	function polynomialText(): string {
		const { trace, det, discriminant } = characteristic;
		const terms: string[] = ['λ²'];
		if (Math.abs(trace) > 1e-9) {
			terms.push(
				`${trace > 0 ? '−' : '+'} ${Math.abs(trace) === 1 ? 'λ' : `${num(Math.abs(trace))}λ`}`
			);
		}
		if (Math.abs(det) > 1e-9) terms.push(`${det < 0 ? '−' : '+'} ${num(Math.abs(det))}`);
		return (
			`特征多项式 ${terms.join(' ')}（tr = ${num(trace)}、det = ${num(det)}）` +
			`，判别式 = ${num(discriminant)}`
		);
	}

	const latticeLines = () => {
		const out: string[] = [];
		for (let k = -GRID; k <= GRID; k += 1) {
			let vertical = '';
			let horizontal = '';
			for (let t = -GRID; t <= GRID; t += 1) {
				const v = apply2(matrix, [k, t]);
				const h = apply2(matrix, [t, k]);
				vertical += `${px(v[0])},${py(v[1])} `;
				horizontal += `${px(h[0])},${py(h[1])} `;
			}
			out.push(vertical.trim(), horizontal.trim());
		}
		return out;
	};

	const TICKS = [...Array(GRID * 2 + 1).keys()].map((i) => i - GRID);
</script>

<figure class="eigen my-10">
	<div class="eigen-board">
		<svg
			bind:this={root}
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full touch-none select-none"
			role="img"
			aria-label={caption || '特征向量演示：矩阵的两列可拖动，图上画出变换后仍在自己直线上的方向'}
		>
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

			<!-- where the grid goes, for context -->
			{#each latticeLines() as line, k (k)}
				<polyline
					points={line}
					fill="none"
					stroke="var(--accent)"
					stroke-width="0.7"
					opacity="0.25"
				/>
			{/each}

			<line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="var(--fg-faint)" stroke-width="1.4" />
			<line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="var(--fg-faint)" stroke-width="1.4" />

			{#if report.kind === 'rotation'}
				<!-- every line gets turned: the signature of a complex pair -->
				<circle
					cx={px(0)}
					cy={py(0)}
					r={unit}
					fill="none"
					stroke="var(--fg-faint)"
					stroke-width="1.6"
					stroke-dasharray="6 5"
				/>
			{/if}

			<!-- the invariant lines, drawn as lines because a line is what survives -->
			{#each eigen as line, i (i)}
				{const shape = $derived(eigenShape(line.direction, line.value))}
				{const at = $derived(eigenLabel(line.direction, i))}
				<g class="text-[var(--accent)]">
					<line
						x1={px(-shape.far[0])}
						y1={py(-shape.far[1])}
						x2={px(shape.far[0])}
						y2={py(shape.far[1])}
						stroke="currentColor"
						stroke-width="2"
						stroke-dasharray="9 6"
						opacity="0.85"
					/>
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(shape.tip[0])}
						y2={py(shape.tip[1])}
						stroke="currentColor"
						stroke-width="4.5"
					/>
					<polygon
						points={arrowHead(0, 0, shape.tip[0], shape.tip[1], unit, SIZE)}
						fill="currentColor"
					/>
					<text
						x={at.x}
						y={at.y}
						text-anchor={at.anchor}
						class="fill-current font-mono text-[16px] font-bold"
					>
						λ = {num(line.value)}
					</text>
				</g>
			{/each}
			{#each [matrix[0], matrix[1]] as vector, i (i)}
				<g
					class={i === 0
						? 'text-sky-600 dark:text-sky-400'
						: 'text-emerald-600 dark:text-emerald-400'}
				>
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(vector[0])}
						y2={py(vector[1])}
						stroke="currentColor"
						stroke-width="3"
					/>
					<polygon points={arrowHead(0, 0, vector[0], vector[1], unit, SIZE)} fill="currentColor" />
				</g>
			{/each}

			<!-- ordinary vector and its image: off the eigen lines, the image leaves -->
			<g class="text-amber-600 dark:text-amber-400">
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(probe[0])}
					y2={py(probe[1])}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon points={arrowHead(0, 0, probe[0], probe[1], unit, SIZE)} fill="currentColor" />
			</g>
			<g class={onEigenLine ? 'text-[var(--accent)]' : 'text-fuchsia-600 dark:text-fuchsia-400'}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(image[0])}
					y2={py(image[1])}
					stroke="currentColor"
					stroke-width="2.6"
					stroke-dasharray="4 4"
				/>
				<polygon points={arrowHead(0, 0, image[0], image[1], unit, SIZE)} fill="currentColor" />
			</g>

			{#each [matrix[0], matrix[1], probe] as handle, i (i)}
				<circle
					cx={px(handle[0])}
					cy={py(handle[1])}
					r={unit * 0.85}
					class="handle cursor-grab"
					tabindex="0"
					role="button"
					aria-label="{i === 2 ? '试探向量 x' : `矩阵第 ${i + 1} 列`}，当前 {pair(
						handle
					)}，可用方向键移动"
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
			<span class="font-bold">col₁</span> = {pair(matrix[0])}
		</span>
		<span class="text-emerald-600 dark:text-emerald-400">
			<span class="font-bold">col₂</span> = {pair(matrix[1])}
		</span>
		<span class="tone-muted">det = {num(det2(matrix))}</span>
	</div>

	<ul class="statements mt-2 space-y-1 text-sm">
		<li class="tone-muted">{polynomialText()}</li>
		{#if report.kind === 'distinct'}
			{#each report.lines as line, i (i)}
				<li class="tone-result font-bold">
					λ{i + 1} = {num(line.value)}，方向 {pair(line.direction)}（{line.value < 0
						? '反向'
						: '同向'}缩放 {num(Math.abs(line.value))}×）
				</li>
			{/each}
		{:else if report.kind === 'repeated'}
			<li class="tone-result font-bold">
				重根 λ = {num(report.value)}，只有 {pair(report.line.direction)} 这一条不变直线
			</li>
		{:else if report.kind === 'scalar'}
			<li class="tone-result font-bold">
				λ = {num(report.value)}（重根）：A = λI，每个方向都不动 —— 整张平面都是特征向量
			</li>
		{:else}
			<li class="tone-result font-bold">
				判别式 &lt; 0：λ = {num(report.real)} ± {num(report.imag)}i，<span class="font-normal">
					没有任何实不变直线（每台向量都被转开了）
				</span>
			</li>
		{/if}

		<li class={onEigenLine ? 'tone-result' : 'tone-muted'}>
			x = {pair(probe)} → A·x = {pair(image)} —— {onEigenLine
				? '像还在同一条直线上：这就是特征向量'
				: '像离开了原来的直线（拖 x 去试试虚线）'}
		</li>

		{#if factored}
			<li class="tone-muted">
				用特征向量当基（第 9 章）：A′ = M⁻¹AM = [{pair(factored.diagonal[0])}, {pair(
					factored.diagonal[1]
				)}]
			</li>
		{:else if report.kind === 'repeated'}
			<li class="tone-muted">只有一条不变直线 ⟹ 凑不出基，这台变换无法对角化</li>
		{:else if report.kind === 'rotation'}
			<li class="tone-muted">没有实特征向量 ⟹ 实数域内无法对角化（它本来就是旋转）</li>
		{:else}
			<li class="tone-muted">任何一组基都把它写成 {num(matrix[0][0])}·I —— 已经是对角形了</li>
		{/if}
	</ul>

	<div class="mt-3 flex flex-wrap items-center gap-2">
		{#each eigenPresets as preset (preset.label)}
			<button
				class="ctrl"
				aria-pressed={sameMatrix(matrix, preset.matrix)}
				onclick={() => (matrix = preset.matrix)}
			>
				{preset.label}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.eigen {
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.eigen-board {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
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

	.ctrl[aria-pressed='true'] {
		color: var(--accent);
		border-color: var(--accent);
	}
</style>
