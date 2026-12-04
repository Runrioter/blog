<script lang="ts">
	/**
	 * Interactive "span" playground (linear algebra chapter 2): drag two
	 * vectors and watch the lattice of every linear combination s·v + t·w.
	 * Independent vectors → the lattice fills the plane; collinear vectors →
	 * every point collapses onto a single line; both zero → the origin.
	 *
	 * The two dashed rays are the scalar-multiple lines {s·v} and {t·w} — the
	 * "linear" in linear combination. The highlighted s·v + t·w also shows the
	 * chapter-1 tip-to-tail walk.
	 */
	type Vec = { x: number; y: number; label: string };

	let { grid = 5, caption = '' }: { grid?: number; caption?: string } = $props();

	const SIZE = 520;
	const unit = $derived(SIZE / (grid * 2 + 1));
	// The span is sampled on a fine (s, t) grid so the cloud of combination
	// points reads as a filled plane (or a single dense line when collinear).
	const STEP = 0.3;
	const RANGE = 3; // s, t run over -RANGE..RANGE
	const NS = Math.round(RANGE / STEP); // samples per axis
	// half-length of the dashed basis rays (derived so it tracks a changed `grid`)
	const RAY = $derived((grid + 0.5) * 1.25);

	const toneV = 'text-sky-600 dark:text-sky-400';
	const toneW = 'text-emerald-600 dark:text-emerald-400';

	let v = $state<Vec>({ x: 2, y: 3, label: 'v' });
	let w = $state<Vec>({ x: -1, y: 2, label: 'w' });
	let s = $state(1);
	let t = $state(1);
	let showLattice = $state(true);
	let showWalk = $state(true);
	let dragging = $state<'v' | 'w' | null>(null);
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

	/** Every combination point s·v + t·w on the sampled (s, t) grid. */
	const lattice = $derived.by(() => {
		const pts: { x: number; y: number; key: string }[] = [];
		for (let i = -NS; i <= NS; i += 1) {
			const si = i * STEP;
			for (let j = -NS; j <= NS; j += 1) {
				const ti = j * STEP;
				pts.push({ x: si * v.x + ti * w.x, y: si * v.y + ti * w.y, key: `${i},${j}` });
			}
		}
		return pts;
	});

	const sv = $derived({ x: s * v.x, y: s * v.y });
	const tw = $derived({ x: t * w.x, y: t * w.y });
	const combo = $derived({ x: sv.x + tw.x, y: sv.y + tw.y });

	const vZero = $derived(v.x === 0 && v.y === 0);
	const wZero = $derived(w.x === 0 && w.y === 0);
	const cross = $derived(v.x * w.y - v.y * w.x);

	const verdict = $derived(
		vZero && wZero
			? '两个都是零向量：张成只剩原点'
			: Math.abs(cross) < 1e-9
				? 'v、w 共线：所有组合塌在同一条过原点的直线上'
				: 'v、w 不共线：组合可以到达整个平面'
	);

	/** Arrowhead triangle for a tip at (tx, ty) pointing along (dx, dy). */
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

	function setVec(which: 'v' | 'w', x: number, y: number) {
		const nx = clamp(x);
		const ny = clamp(y);
		if (which === 'v') v = { ...v, x: nx, y: ny };
		else w = { ...w, x: nx, y: ny };
	}

	function fromPointer(event: PointerEvent) {
		const box = root?.getBoundingClientRect();
		if (!box) return null;
		const mx = ((event.clientX - box.left) / box.width) * SIZE;
		const my = ((event.clientY - box.top) / box.height) * SIZE;
		return { x: (mx - SIZE / 2) / unit, y: (SIZE / 2 - my) / unit };
	}

	// Capture keeps a drag alive when the pointer leaves the small handle;
	// synthetic events carry no active pointer, so guard the call.
	function grab(event: PointerEvent & { currentTarget: Element }, which: 'v' | 'w') {
		dragging = which;
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* no capture — handlers still work while inside */
		}
	}
	function drag(event: PointerEvent, which: 'v' | 'w') {
		if (dragging !== which) return;
		const at = fromPointer(event);
		if (at) setVec(which, at.x, at.y);
	}
	function release(event: PointerEvent & { currentTarget: Element }, which: 'v' | 'w') {
		if (dragging === which) dragging = null;
		try {
			if (event.currentTarget.hasPointerCapture(event.pointerId)) {
				event.currentTarget.releasePointerCapture(event.pointerId);
			}
		} catch {
			/* nothing to release */
		}
	}
	function nudge(event: KeyboardEvent, which: 'v' | 'w') {
		const cur = which === 'v' ? v : w;
		const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
		if (!dx && !dy) return;
		event.preventDefault();
		setVec(which, cur.x + dx, cur.y + dy);
	}

	function makeCollinear() {
		const vv = vZero ? { x: 2, y: 3 } : v;
		if (vZero) v = { x: 2, y: 3, label: 'v' };
		w = { x: 2 * vv.x, y: 2 * vv.y, label: 'w' };
	}
	function reset() {
		v = { x: 2, y: 3, label: 'v' };
		w = { x: -1, y: 2, label: 'w' };
		s = 1;
		t = 1;
	}

	// Dashed ray endpoints for a vector direction (through the origin).
	function ray(vec: { x: number; y: number }) {
		const len = Math.hypot(vec.x, vec.y);
		if (len < 1e-6) return null;
		const ux = vec.x / len;
		const uy = vec.y / len;
		return {
			x1: px(-ux * RAY),
			y1: py(-uy * RAY),
			x2: px(ux * RAY),
			y2: py(uy * RAY)
		};
	}
	const rayV = $derived(ray(v));
	const rayW = $derived(ray(w));
</script>

<figure class="plane my-10">
	<div class="plane-grid">
		<svg
			bind:this={root}
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full touch-none select-none"
			role="img"
			aria-label={caption || '可拖动的张成演示平面'}
		>
			{#each ticks as tick (tick.k)}
				<line
					x1={px(tick.k)}
					y1={0}
					x2={px(tick.k)}
					y2={SIZE}
					stroke="var(--border-soft)"
					stroke-width={tick.major ? 1.2 : 0.6}
					opacity={tick.major ? 0.9 : 0.45}
				/>
				<line
					x1={0}
					y1={py(tick.k)}
					x2={SIZE}
					y2={py(tick.k)}
					stroke="var(--border-soft)"
					stroke-width={tick.major ? 1.2 : 0.6}
					opacity={tick.major ? 0.9 : 0.45}
				/>
			{/each}

			<!-- axes -->
			<line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="var(--fg-faint)" stroke-width="1.6" />
			<line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="var(--fg-faint)" stroke-width="1.6" />

			{#each ticks as tick (tick.k)}
				{#if tick.major && tick.k !== 0}
					<text
						x={px(tick.k)}
						y={py(0) + unit * 0.75}
						class="fill-[var(--fg-faint)] font-mono text-[15px]"
						text-anchor="middle">{tick.k}</text
					>
					<text
						x={px(0) - unit * 0.35}
						y={py(tick.k) + 5}
						class="fill-[var(--fg-faint)] font-mono text-[15px]"
						text-anchor="end">{tick.k}</text
					>
				{/if}
			{/each}

			<!-- the scalar-multiple rays {s·v} and {t·w}: the "linear" part -->
			{#if rayV}
				<line
					x1={rayV.x1}
					y1={rayV.y1}
					x2={rayV.x2}
					y2={rayV.y2}
					stroke="var(--fg-faint)"
					stroke-width="1.4"
					stroke-dasharray="6 6"
					opacity="0.7"
				/>
			{/if}
			{#if rayW}
				<line
					x1={rayW.x1}
					y1={rayW.y1}
					x2={rayW.x2}
					y2={rayW.y2}
					stroke="var(--fg-faint)"
					stroke-width="1.4"
					stroke-dasharray="2 6"
					opacity="0.7"
				/>
			{/if}

			<!-- tip-to-tail walk to the highlighted combination -->
			{#if showWalk}
				<g class="walk">
					<line x1={px(0)} y1={py(0)} x2={px(sv.x)} y2={py(sv.y)} />
					<line x1={px(sv.x)} y1={py(sv.y)} x2={px(combo.x)} y2={py(combo.y)} />
				</g>
			{/if}

			<!-- draggable v and w -->
			<g class={toneV}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(v.x)}
					y2={py(v.y)}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon
					points={head(px(v.x), py(v.y), px(v.x) - px(0), py(v.y) - py(0))}
					fill="currentColor"
				/>
				<text
					x={px(v.x) + unit * 0.55}
					y={py(v.y) + unit * 0.7}
					class="fill-current font-mono text-[17px] font-bold">{v.label}</text
				>
				<circle
					cx={px(v.x)}
					cy={py(v.y)}
					r={unit * 0.85}
					class="handle cursor-grab"
					tabindex="0"
					role="button"
					aria-label="向量 v 的终点，当前 {pair(v)}，可用方向键移动"
					onpointerdown={(e) => grab(e, 'v')}
					onpointermove={(e) => drag(e, 'v')}
					onpointerup={(e) => release(e, 'v')}
					onpointercancel={() => (dragging = null)}
					onkeydown={(e) => nudge(e, 'v')}
				/>
			</g>
			<g class={toneW}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(w.x)}
					y2={py(w.y)}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon
					points={head(px(w.x), py(w.y), px(w.x) - px(0), py(w.y) - py(0))}
					fill="currentColor"
				/>
				<text
					x={px(w.x) + unit * 0.55}
					y={py(w.y) + unit * 0.7}
					class="fill-current font-mono text-[17px] font-bold">{w.label}</text
				>
				<circle
					cx={px(w.x)}
					cy={py(w.y)}
					r={unit * 0.85}
					class="handle cursor-grab"
					tabindex="0"
					role="button"
					aria-label="向量 w 的终点，当前 {pair(w)}，可用方向键移动"
					onpointerdown={(e) => grab(e, 'w')}
					onpointermove={(e) => drag(e, 'w')}
					onpointerup={(e) => release(e, 'w')}
					onpointercancel={() => (dragging = null)}
					onkeydown={(e) => nudge(e, 'w')}
				/>
			</g>

			<!-- the span: every s·v + t·w, drawn above the arrows so collinear
			 	 points stay visible on both sides of the line -->
			{#if showLattice}
				<g class="lattice">
					{#each lattice as p (p.key)}
						<circle cx={px(p.x)} cy={py(p.y)} r="2.2" />
					{/each}
				</g>
			{/if}

			<!-- highlighted combination s·v + t·w -->
			<g class="combo">
				<line x1={px(0)} y1={py(0)} x2={px(combo.x)} y2={py(combo.y)} stroke-width="3.2" />
				<polygon
					points={head(px(combo.x), py(combo.y), px(combo.x) - px(0), py(combo.y) - py(0))}
					fill="currentColor"
				/>
				<circle cx={px(combo.x)} cy={py(combo.y)} r="4" fill="currentColor" />
				<text
					x={px(combo.x) + unit * 0.45}
					y={py(combo.y) - unit * 0.4}
					class="font-mono text-[16px] font-bold"
					text-anchor={combo.x < grid - 1 ? 'start' : 'end'}
				>
					{num(s)}v + {num(t)}w
				</text>
			</g>
		</svg>
	</div>

	<div class="readout mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
		<span class={toneV}><span class="font-bold">v</span> = {pair(v)}</span>
		<span class={toneW}><span class="font-bold">w</span> = {pair(w)}</span>
		<span class="text-[var(--fg-muted)]">s = {num(s)}, t = {num(t)}</span>
		<span class="combo-text font-bold">{pair(combo)}</span>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
		<label class="ctrl flex items-center gap-2">
			<span class="font-mono text-xs">s</span>
			<input
				type="range"
				min="-3"
				max="3"
				step="0.25"
				bind:value={s}
				class="h-1 w-28 accent-[var(--accent)]"
				aria-label="标量 s"
			/>
		</label>
		<label class="ctrl flex items-center gap-2">
			<span class="font-mono text-xs">t</span>
			<input
				type="range"
				min="-3"
				max="3"
				step="0.25"
				bind:value={t}
				class="h-1 w-28 accent-[var(--accent)]"
				aria-label="标量 t"
			/>
		</label>
		<label class="ctrl flex cursor-pointer items-center gap-1.5">
			<input type="checkbox" bind:checked={showLattice} />
			<span class="text-xs">点阵</span>
		</label>
		<label class="ctrl flex cursor-pointer items-center gap-1.5">
			<input type="checkbox" bind:checked={showWalk} />
			<span class="text-xs">首尾相接</span>
		</label>
		<button type="button" class="ctrl" onclick={makeCollinear}>让 w 与 v 共线</button>
		<button type="button" class="ctrl" onclick={reset}>重置</button>
	</div>

	<p class="verdict mt-2" role="status">{verdict}</p>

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

	.lattice circle {
		fill: color-mix(in oklab, var(--accent) 38%, transparent);
	}

	.walk line {
		stroke: color-mix(in oklab, var(--accent) 40%, transparent);
		stroke-width: 1.6;
		stroke-dasharray: 4 5;
		fill: none;
	}

	.combo {
		color: var(--accent);
	}

	.combo line {
		stroke: currentColor;
	}

	.combo text {
		fill: currentColor;
	}

	.combo-text {
		color: var(--accent);
	}

	.readout {
		font-family: var(--font-mono);
		font-size: 0.85rem;
		color: var(--fg-muted);
	}

	.verdict {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		color: var(--fg);
		background: var(--code-bg);
		border-radius: 0.3rem;
		padding: 0.4rem 0.6rem;
		margin: 0;
	}

	/* Only the drag handles are interactive — every decorative layer (grid, rays,
	 * lattice, walk, combo, arrow shafts) stays transparent to the pointer so it
	 * can never steal a drag meant for a handle. */
	svg {
		pointer-events: none;
	}

	.handle {
		fill: transparent;
		touch-action: none;
		pointer-events: all;
	}

	.handle:hover,
	.handle:focus-visible {
		fill: color-mix(in oklab, currentcolor 18%, transparent);
		outline: none;
	}

	.ctrl {
		cursor: pointer;
		border-radius: 0.25rem;
		border: 1px solid var(--border);
		background: var(--bg-panel);
		padding: 0.15rem 0.5rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
	}

	.ctrl:hover {
		color: var(--fg);
		border-color: var(--fg-faint);
	}
</style>
