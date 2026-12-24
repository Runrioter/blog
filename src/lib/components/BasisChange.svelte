<script lang="ts">
	import { arrowHead } from '#lib/vector.ts';
	import {
		apply2,
		columnSpace,
		det2,
		inv2,
		mul2,
		solve2,
		type Mat2,
		type Vec2
	} from '#lib/matrix.ts';

	/**
	 * Chapter 9 demo: the same plane read in two bases.
	 *
	 * Drag the two basis vectors b₁, b₂ (they are the columns of the change-of-basis matrix M)
	 * and the point v. The skewed accent grid is what the integer lattice becomes in that basis,
	 * so v's B-coordinates can be read straight off it: how much of b₁ plus how much of b₂. The
	 * lower panel then describes a transformation twice — its standard matrix A, and A′ = M⁻¹AM,
	 * the very same transformation written in B-coordinates. Pick 「反射 y=2x + 它自己的基」 to watch
	 * a matrix full of 0.6/0.8 fractions collapse to diag(1, −1).
	 */
	let { caption = '' }: { caption?: string } = $props();

	const SIZE = 520;
	const GRID = 4;
	const unit = SIZE / (GRID * 2 + 1);

	let basis = $state<Mat2>([
		[1, 0],
		[0, 1]
	]);
	let point = $state<Vec2>([3, 2]);
	let transform = $state<Mat2 | null>(null);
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

	/** Handles 0/1 drag the basis vectors, handle 2 drags the point v. */
	function setPoint(i: number, x: number, y: number) {
		if (i === 2) {
			point = [snap(x), snap(y)];
			return;
		}
		basis = [i === 0 ? [snap(x), snap(y)] : basis[0], i === 1 ? [snap(x), snap(y)] : basis[1]];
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
		const current = i === 2 ? point : basis[i];
		setPoint(i, current[0] + dx, current[1] + dy);
	}

	/**
	 * Labels sit beside their arrow rather than at a fixed corner: a steep basis vector such as
	 * b₁ = (1, 2) used to run straight through its own label.
	 */
	function basisLabel(i: number): { x: number; y: number } {
		const v = basis[i];
		const len = Math.hypot(v[0], v[1]) || 1;
		return {
			x: px(v[0] - (v[1] / len) * 0.9),
			y: py(v[1] + (v[0] / len) * 0.9) + 5
		};
	}

	const det = $derived(det2(basis));
	const image = $derived(columnSpace(basis));
	const inverse = $derived(inv2(basis));
	/** v's coordinates in the basis B: undo M, i.e. solve c₁b₁ + c₂b₂ = v */
	const coords = $derived(solve2(basis, point));
	// a helper, not a const initializer: reading $state/$derived at module-init time would
	// snapshot them once instead of staying reactive
	function rebuilt(): Vec2 {
		const c = coords ?? [0, 0];
		return [basis[0][0] * c[0] + basis[1][0] * c[1], basis[0][1] * c[0] + basis[1][1] * c[1]];
	}

	const transformed = $derived(transform ? apply2(transform, point) : null);
	const transformedCoords = $derived(
		transform && inverse ? solve2(basis, apply2(transform, point)) : null
	);
	const described = $derived(transform && inverse ? mul2(inverse, mul2(transform, basis)) : null);

	const latticeLines = () => {
		const out: string[] = [];
		for (let k = -GRID; k <= GRID; k += 1) {
			let vertical = '';
			let horizontal = '';
			for (let t = -GRID; t <= GRID; t += 1) {
				const v = apply2(basis, [k, t]);
				const h = apply2(basis, [t, k]);
				vertical += `${px(v[0])},${py(v[1])} `;
				horizontal += `${px(h[0])},${py(h[1])} `;
			}
			out.push(vertical.trim(), horizontal.trim());
		}
		return out;
	};

	const spanLine = () => {
		const direction = image.kind === 'line' ? image.direction : [1, 0];
		const long = GRID * 3;
		return `${px(-direction[0] * long)},${py(-direction[1] * long)} ${px(direction[0] * long)},${py(direction[1] * long)}`;
	};

	const TICKS = [...Array(GRID * 2 + 1).keys()].map((i) => i - GRID);

	const basisPresets: { label: string; matrix: Mat2 }[] = [
		{
			label: '标准基 î ĵ',
			matrix: [
				[1, 0],
				[0, 1]
			]
		},
		{
			label: '斜基 (1,1),(0,1)',
			matrix: [
				[1, 1],
				[0, 1]
			]
		},
		{
			label: '两倍的轴',
			matrix: [
				[2, 0],
				[0, 2]
			]
		},
		{
			label: '45° 斜网格',
			matrix: [
				[1, 1],
				[-1, 1]
			]
		},
		{
			label: '共线（不是基）',
			matrix: [
				[1, 0],
				[2, 0]
			]
		}
	];

	const transformPresets: { label: string; matrix: Mat2; basis?: Mat2 }[] = [
		{
			label: '旋转90°',
			matrix: [
				[0, 1],
				[-1, 0]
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
			label: '反射 y=2x + 它自己的基',
			matrix: [
				[-0.6, 0.8],
				[0.8, 0.6]
			],
			basis: [
				[1, 2],
				[-2, 1]
			]
		}
	];
</script>

<figure class="basis my-10">
	<div class="basis-board">
		<svg
			bind:this={root}
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full touch-none select-none"
			role="img"
			aria-label={caption || '两组基下的坐标演示：斜网格、向量的两套坐标，以及同一变换的两种描述'}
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

			{#if det !== 0}
				<!-- the B-lattice: where this basis thinks the grid lives -->
				{#each latticeLines() as line, k (k)}
					<polyline
						points={line}
						fill="none"
						stroke="var(--accent)"
						stroke-width="0.8"
						opacity="0.4"
					/>
				{/each}
			{:else}
				<polyline points={spanLine()} class="not-a-basis" stroke-linecap="round" />
			{/if}

			<line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="var(--fg-faint)" stroke-width="1.4" />
			<line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="var(--fg-faint)" stroke-width="1.4" />

			<!-- the B-coordinate construction: c₁·b₁ then + c₂·b₂ reaches v -->
			{#if coords}
				<!-- tip to tail: c₁·b₁, then +c₂·b₂, lands on v -->
				{const alongFirst: Vec2 = $derived([basis[0][0] * coords[0], basis[0][1] * coords[0]])}
				<g class="text-[var(--accent)]">
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(alongFirst[0])}
						y2={py(alongFirst[1])}
						stroke="currentColor"
						stroke-width="2.4"
					/>
					<line
						x1={px(alongFirst[0])}
						y1={py(alongFirst[1])}
						x2={px(point[0])}
						y2={py(point[1])}
						stroke="currentColor"
						stroke-width="2.4"
						stroke-dasharray="7 5"
					/>
				</g>
			{/if}

			{#if transformed}
				<g class="text-fuchsia-600 dark:text-fuchsia-400">
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(transformed[0])}
						y2={py(transformed[1])}
						stroke="currentColor"
						stroke-width="2.6"
						stroke-dasharray="3 4"
					/>
					<polygon
						points={arrowHead(0, 0, transformed[0], transformed[1], unit, SIZE)}
						fill="currentColor"
					/>
					<text
						x={px(transformed[0]) + unit * 0.5}
						y={py(transformed[1]) - unit * 0.4}
						class="fill-current font-mono text-[16px] font-bold"
					>
						Av
					</text>
				</g>
			{/if}

			{#each basis as vector, i (i)}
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
					<text
						x={basisLabel(i).x}
						y={basisLabel(i).y}
						class="fill-current font-mono text-[16px] font-bold"
					>
						{i === 0 ? 'b₁' : 'b₂'}
					</text>
				</g>
			{/each}

			<g class="text-amber-600 dark:text-amber-400">
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(point[0])}
					y2={py(point[1])}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon points={arrowHead(0, 0, point[0], point[1], unit, SIZE)} fill="currentColor" />
				<text
					x={px(point[0]) + unit * 0.5}
					y={py(point[1]) + unit * 0.7}
					class="fill-current font-mono text-[16px] font-bold"
				>
					v
				</text>
			</g>

			{#each [basis[0], basis[1], point] as handle, i (i)}
				<circle
					cx={px(handle[0])}
					cy={py(handle[1])}
					r={unit * 0.85}
					class="handle cursor-grab"
					tabindex="0"
					role="button"
					aria-label="{i === 2 ? '向量 v' : `基向量 b${i + 1}`}，当前 {pair(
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
			<span class="font-bold">b₁</span> = {pair(basis[0])}
		</span>
		<span class="text-emerald-600 dark:text-emerald-400">
			<span class="font-bold">b₂</span> = {pair(basis[1])}
		</span>
		<span class="tone-muted">det(M) = <strong>{num(det)}</strong></span>
	</div>

	<ul class="statements mt-2 space-y-1 text-sm">
		<li>v 在标准基下 = {pair(point)}；v 在 B 基下 = {coords ? pair(coords) : '—'}</li>
		{#if coords}
			<li class="tone-muted">
				{num(coords[0])}·b₁ + {num(coords[1])}·b₂ = {pair(rebuilt())}（与上面的 v 相同 ⟹
				坐标读对了）
			</li>
		{:else}
			<li class="tone-result">det(M) = 0：两向量共线，列空间只是一条线（第 7 章），当不了基</li>
		{/if}

		{#if transform && described}
			<li class="tone-muted">
				A（标准基）= [{pair(transform[0])}, {pair(transform[1])}] · Av = {transformed
					? pair(transformed)
					: '—'}
			</li>
			{#if transformedCoords}
				<li class="tone-muted">Av 在 B 基下 = {pair(transformedCoords)}</li>
			{/if}
			<li class="tone-result font-bold">
				A′ = M⁻¹AM = [{pair(described[0])}, {pair(described[1])}] —— 同一台变换的 B 基描述
			</li>
		{/if}
	</ul>

	<div class="mt-3 flex flex-wrap items-center gap-2">
		{#each basisPresets as preset (preset.label)}
			<button class="ctrl" onclick={() => (basis = preset.matrix)}>{preset.label}</button>
		{/each}
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		<span class="font-mono text-xs text-[var(--fg-faint)]">叠加变换 A：</span>
		{#each transformPresets as preset (preset.label)}
			<button
				class="ctrl"
				aria-pressed={transform === preset.matrix}
				onclick={() => {
					transform = transform === preset.matrix ? null : preset.matrix;
					if (transform && preset.basis) basis = preset.basis;
				}}
			>
				{preset.label}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.basis {
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.basis-board {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
	}

	.not-a-basis {
		fill: none;
		stroke: var(--accent);
		stroke-width: 7;
		opacity: 0.28;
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
