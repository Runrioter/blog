<script lang="ts">
	/**
	 * The centerpiece of linear algebra chapter 3: a 2D linear transformation
	 * visualizer. Drag the images of the basis vectors î (blue) and ĵ (green);
	 * the whole grid deforms with them, the unit square becomes a parallelogram,
	 * and the matrix readout updates — its columns ARE where î and ĵ landed.
	 *
	 * A fixed input vector v = (1, 2) shows its image L(v) = 1·î' + 2·ĵ' via the
	 * chapter-2 tip-to-tail walk, so you can watch "matrix × vector = a linear
	 * combination of the columns" happen live.
	 *
	 * Math: with î' = (a, c) and ĵ' = (b, d) (the matrix columns), a point (x, y)
	 * lands at x·î' + y·ĵ'. The image of the grid line x = k is the line through
	 * k·î' along ĵ'; likewise y = k maps to a line through k·ĵ' along î'.
	 */
	let { grid = 5, caption = '' }: { grid?: number; caption?: string } = $props();

	const SIZE = 520;
	const unit = $derived(SIZE / (grid * 2 + 1));
	const G = 10; // grid-line index range (wide enough to fill the view when squished)
	const BIG = 18; // half-length (math units) of each transformed grid line
	const vFixed = { x: 1, y: 2 }; // the fixed input vector

	const toneI = 'text-sky-600 dark:text-sky-400';
	const toneJ = 'text-emerald-600 dark:text-emerald-400';
	const toneV = 'text-amber-600 dark:text-amber-400';

	let ip = $state({ x: 1, y: 0 }); // î' — image of î (matrix column 1)
	let jp = $state({ x: 0, y: 1 }); // ĵ' — image of ĵ (matrix column 2)
	let dragging = $state<'i' | 'j' | null>(null);
	let root = $state<SVGSVGElement | undefined>();

	const px = (x: number) => SIZE / 2 + x * unit;
	const py = (y: number) => SIZE / 2 - y * unit;

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}
	const pair = (p: { x: number; y: number }) => `(${num(p.x)}, ${num(p.y)})`;

	const ticks = $derived(
		Array.from({ length: grid * 2 + 1 }, (_, i) => ({
			k: i - grid,
			major: (i - grid) % 2 === 0
		}))
	);

	// Matrix entries: columns are the basis images.
	const a = $derived(ip.x);
	const c = $derived(ip.y);
	const b = $derived(jp.x);
	const d = $derived(jp.y);
	const det = $derived(a * d - b * c);
	const collapsed = $derived(Math.abs(det) < 1e-9);

	// L(v) = vFixed.x · î' + vFixed.y · ĵ', plus the tip-to-tail corner.
	const Lv = $derived({
		x: vFixed.x * ip.x + vFixed.y * jp.x,
		y: vFixed.x * ip.y + vFixed.y * jp.y
	});
	const walkCorner = $derived({ x: vFixed.x * ip.x, y: vFixed.x * ip.y });

	/** A long segment through `center` along `dir` (clipped by the viewBox). */
	function seg(center: { x: number; y: number }, dir: { x: number; y: number }) {
		const len = Math.hypot(dir.x, dir.y);
		if (len < 1e-6) return null;
		const ux = dir.x / len;
		const uy = dir.y / len;
		return {
			x1: px(center.x - ux * BIG),
			y1: py(center.y - uy * BIG),
			x2: px(center.x + ux * BIG),
			y2: py(center.y + uy * BIG)
		};
	}

	// The deformed grid: images of every x = k and y = k line.
	const gridLines = $derived.by(() => {
		const lines: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
		for (let k = -G; k <= G; k += 1) {
			const vert = seg({ x: k * ip.x, y: k * ip.y }, jp); // x = k → through k·î' along ĵ'
			if (vert) lines.push({ ...vert, key: `v${k}` });
			const horiz = seg({ x: k * jp.x, y: k * jp.y }, ip); // y = k → through k·ĵ' along î'
			if (horiz) lines.push({ ...horiz, key: `h${k}` });
		}
		return lines;
	});

	// The transformed unit square: 0, î', î'+ĵ', ĵ'.
	const squarePoints = $derived(
		[{ x: 0, y: 0 }, ip, { x: ip.x + jp.x, y: ip.y + jp.y }, jp]
			.map((p) => `${px(p.x)},${py(p.y)}`)
			.join(' ')
	);

	function head(tx: number, ty: number, dx: number, dy: number): string {
		const len = Math.hypot(dx, dy);
		if (len < 1e-6) return '';
		const ux = dx / len;
		const uy = dy / len;
		const hl = unit * 0.5;
		const hw = unit * 0.21;
		const bx = tx - ux * hl;
		const by = ty - uy * hl;
		return `${tx},${ty} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`;
	}

	const clamp = (n: number) => Math.max(-grid, Math.min(grid, Math.round(n)));

	function setBasis(which: 'i' | 'j', x: number, y: number) {
		const nx = clamp(x);
		const ny = clamp(y);
		if (which === 'i') ip = { x: nx, y: ny };
		else jp = { x: nx, y: ny };
	}

	function fromPointer(event: PointerEvent) {
		const box = root?.getBoundingClientRect();
		if (!box) return null;
		const mx = ((event.clientX - box.left) / box.width) * SIZE;
		const my = ((event.clientY - box.top) / box.height) * SIZE;
		return { x: (mx - SIZE / 2) / unit, y: (SIZE / 2 - my) / unit };
	}

	function grab(event: PointerEvent & { currentTarget: Element }, which: 'i' | 'j') {
		dragging = which;
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* synthetic events carry no active pointer */
		}
	}
	function drag(event: PointerEvent, which: 'i' | 'j') {
		if (dragging !== which) return;
		const at = fromPointer(event);
		if (at) setBasis(which, at.x, at.y);
	}
	function release(event: PointerEvent & { currentTarget: Element }, which: 'i' | 'j') {
		if (dragging === which) dragging = null;
		try {
			if (event.currentTarget.hasPointerCapture(event.pointerId)) {
				event.currentTarget.releasePointerCapture(event.pointerId);
			}
		} catch {
			/* nothing to release */
		}
	}
	function nudge(event: KeyboardEvent, which: 'i' | 'j') {
		const cur = which === 'i' ? ip : jp;
		const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
		if (!dx && !dy) return;
		event.preventDefault();
		setBasis(which, cur.x + dx, cur.y + dy);
	}

	const presets: { name: string; ip: { x: number; y: number }; jp: { x: number; y: number } }[] = [
		{ name: '恒等', ip: { x: 1, y: 0 }, jp: { x: 0, y: 1 } },
		{ name: '旋转90°', ip: { x: 0, y: 1 }, jp: { x: -1, y: 0 } },
		{ name: '剪切', ip: { x: 1, y: 0 }, jp: { x: 1, y: 1 } },
		{ name: '反射 y=x', ip: { x: 0, y: 1 }, jp: { x: 1, y: 0 } },
		{ name: '缩放×2', ip: { x: 2, y: 0 }, jp: { x: 0, y: 2 } },
		{ name: '压扁(相关)', ip: { x: 1, y: 1 }, jp: { x: 2, y: 2 } }
	];

	function applyPreset(p: (typeof presets)[number]) {
		ip = { ...p.ip };
		jp = { ...p.jp };
	}
	function reset() {
		ip = { x: 1, y: 0 };
		jp = { x: 0, y: 1 };
	}
</script>

<figure class="plane my-10">
	<div class="plane-grid">
		<svg
			bind:this={root}
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full touch-none select-none"
			role="img"
			aria-label={caption || '线性变换演示：拖动 î、ĵ 的像，观察网格变形与矩阵变化'}
		>
			<!-- faint reference grid (the original, undistorted) -->
			<g class="orig">
				{#each ticks as t (t.k)}
					<line x1={px(t.k)} y1={0} x2={px(t.k)} y2={SIZE} />
					<line x1={0} y1={py(t.k)} x2={SIZE} y2={py(t.k)} />
				{/each}
			</g>

			<!-- the deformed grid: images of all grid lines -->
			<g class="deformed">
				{#each gridLines as l (l.key)}
					<line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
				{/each}
			</g>

			<!-- transformed unit square -->
			<polygon points={squarePoints} class="square" />

			<!-- L(v) tip-to-tail: 0 → v.x·î' → L(v) -->
			<g class="walk">
				<line x1={px(0)} y1={py(0)} x2={px(walkCorner.x)} y2={py(walkCorner.y)} />
				<line x1={px(walkCorner.x)} y1={py(walkCorner.y)} x2={px(Lv.x)} y2={py(Lv.y)} />
			</g>

			<!-- L(v) -->
			<g class={toneV}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(Lv.x)}
					y2={py(Lv.y)}
					stroke="currentColor"
					stroke-width="2.6"
				/>
				<polygon
					points={head(px(Lv.x), py(Lv.y), px(Lv.x) - px(0), py(Lv.y) - py(0))}
					fill="currentColor"
				/>
			</g>

			<!-- original basis (faint reference) -->
			<g class="orig-basis">
				<line x1={px(0)} y1={py(0)} x2={px(1)} y2={py(0)} />
				<line x1={px(0)} y1={py(0)} x2={px(0)} y2={py(1)} />
			</g>

			<!-- î' (draggable) -->
			<g class={toneI}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(ip.x)}
					y2={py(ip.y)}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon
					points={head(px(ip.x), py(ip.y), px(ip.x) - px(0), py(ip.y) - py(0))}
					fill="currentColor"
				/>
				<text
					x={px(ip.x) + unit * 0.5}
					y={py(ip.y) + unit * 0.65}
					class="fill-current font-mono text-[16px] font-bold">î'</text
				>
				<circle
					cx={px(ip.x)}
					cy={py(ip.y)}
					r={unit * 0.85}
					class="handle cursor-grab"
					tabindex="0"
					role="button"
					aria-label="î 的像，当前 {pair(ip)}，可用方向键移动"
					onpointerdown={(e) => grab(e, 'i')}
					onpointermove={(e) => drag(e, 'i')}
					onpointerup={(e) => release(e, 'i')}
					onpointercancel={() => (dragging = null)}
					onkeydown={(e) => nudge(e, 'i')}
				/>
			</g>

			<!-- ĵ' (draggable) -->
			<g class={toneJ}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(jp.x)}
					y2={py(jp.y)}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon
					points={head(px(jp.x), py(jp.y), px(jp.x) - px(0), py(jp.y) - py(0))}
					fill="currentColor"
				/>
				<text
					x={px(jp.x) + unit * 0.5}
					y={py(jp.y) + unit * 0.65}
					class="fill-current font-mono text-[16px] font-bold">ĵ'</text
				>
				<circle
					cx={px(jp.x)}
					cy={py(jp.y)}
					r={unit * 0.85}
					class="handle cursor-grab"
					tabindex="0"
					role="button"
					aria-label="ĵ 的像，当前 {pair(jp)}，可用方向键移动"
					onpointerdown={(e) => grab(e, 'j')}
					onpointermove={(e) => drag(e, 'j')}
					onpointerup={(e) => release(e, 'j')}
					onpointercancel={() => (dragging = null)}
					onkeydown={(e) => nudge(e, 'j')}
				/>
			</g>
		</svg>
	</div>

	<!-- matrix readout: columns are the basis images -->
	<div class="matrix-row mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
		<span class="font-mono text-sm text-[var(--fg-muted)]">M =</span>
		<span class="mat">
			<span class={`col col-i ${toneI}`}>{num(a)}</span>
			<span class={`col col-j ${toneJ}`}>{num(b)}</span>
			<span class={`col col-i ${toneI}`}>{num(c)}</span>
			<span class={`col col-j ${toneJ}`}>{num(d)}</span>
		</span>
		<span class="font-mono text-xs text-[var(--fg-muted)]">
			<span class={toneI}>î → {pair(ip)}</span> · <span class={toneJ}>ĵ → {pair(jp)}</span> ·
			<span class={toneV}>L(1,2) → {pair(Lv)}</span>
		</span>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each presets as p (p.name)}
			<button type="button" class="ctrl" onclick={() => applyPreset(p)}>{p.name}</button>
		{/each}
		<button type="button" class="ctrl" onclick={reset}>重置</button>
	</div>

	{#if collapsed}
		<p class="warn mt-2" role="status">
			î' 与 ĵ' 共线（行列式为 0）：变换把整个平面压扁到一条直线上——这两列线性相关（第 2 章）。
		</p>
	{/if}

	{#if caption}
		<figcaption class="mt-2 text-xs text-[var(--fg-faint)]">{caption}</figcaption>
	{/if}
</figure>

<style>
	.plane {
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.plane-grid {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
	}

	/* Only the drag handles are interactive. */
	svg {
		pointer-events: none;
	}
	.handle {
		pointer-events: all;
		fill: transparent;
		touch-action: none;
	}
	.handle:hover,
	.handle:focus-visible {
		fill: color-mix(in oklab, currentcolor 18%, transparent);
		outline: none;
	}

	.orig line {
		stroke: var(--border-soft);
		stroke-width: 1;
		opacity: 0.35;
	}

	.deformed line {
		stroke: color-mix(in oklab, var(--fg-muted) 55%, transparent);
		stroke-width: 1.1;
	}

	.square {
		fill: color-mix(in oklab, var(--accent) 16%, transparent);
		stroke: color-mix(in oklab, var(--accent) 55%, transparent);
		stroke-width: 1.4;
	}

	.walk line {
		stroke: color-mix(in oklab, var(--accent) 45%, transparent);
		stroke-width: 1.5;
		stroke-dasharray: 4 5;
	}

	.orig-basis line {
		stroke: var(--fg-faint);
		stroke-width: 2;
		opacity: 0.5;
	}

	/* matrix readout */
	.mat {
		display: inline-grid;
		grid-template-columns: auto auto;
		gap: 0.1rem 0.9rem;
		font-family: var(--font-mono);
		font-size: 0.95rem;
		font-weight: 700;
		padding: 0.15rem 0.5rem;
		border-left: 2px solid var(--fg-faint);
		border-right: 2px solid var(--fg-faint);
		border-radius: 2px;
	}
	.mat .col {
		text-align: center;
		min-width: 1.6rem;
	}

	.warn {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		color: var(--yellow);
		background: color-mix(in oklab, var(--yellow) 12%, transparent);
		border-radius: 0.3rem;
		padding: 0.4rem 0.6rem;
		margin: 0;
	}

	.ctrl {
		cursor: pointer;
		border-radius: 0.25rem;
		border: 1px solid var(--border);
		background: var(--bg-panel);
		padding: 0.15rem 0.55rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
	}
	.ctrl:hover {
		color: var(--fg);
		border-color: var(--fg-faint);
	}
</style>
