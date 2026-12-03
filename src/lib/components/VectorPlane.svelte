<script lang="ts">
	/**
	 * Interactive 2D plane for the linear algebra chapters: drag (or arrow-key)
	 * a vector's tip and watch its coordinates, the tip-to-tail sum, or a scalar
	 * multiple update live — geometry and numbers in the same box.
	 *
	 * Positions snap to `step` units so the numeric readout stays readable.
	 * `sum` draws the parallelogram construction plus the resultant a + b;
	 * `scale` draws s·v for the first vector with a slider-controlled scalar.
	 */
	type Vec = { x: number; y: number; label: string };

	let {
		vectors = [],
		sum = false,
		scale = false,
		grid = 6,
		step = 1,
		caption = ''
	}: {
		vectors?: Vec[];
		sum?: boolean;
		scale?: boolean;
		grid?: number;
		step?: number;
		caption?: string;
	} = $props();

	/** Internal user units — the svg scales responsively from this square box. */
	const SIZE = 520;
	/** Pixels (user units) per math unit; leaves a half-unit margin each side. */
	const unit = $derived(SIZE / (grid * 2 + 1));

	const toneA = 'text-sky-600 dark:text-sky-400';
	const toneB = 'text-emerald-600 dark:text-emerald-400';
	const tones = [toneA, toneB];

	/** Initial tips, read through a closure so the plane can be reset to them. */
	const seeded = () => vectors.map((v) => ({ ...v }));

	let pts = $state(seeded());
	let s = $state(2);
	let showPath = $state(true);
	let dragging = $state<number | null>(null);
	let root = $state<SVGSVGElement | undefined>();

	const px = (x: number) => SIZE / 2 + x * unit;
	const py = (y: number) => SIZE / 2 - y * unit;

	/** Trim ugly floats: integers stay bare, fractions keep at most 2 decimals. */
	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}

	const pair = (v: { x: number; y: number }) => `(${num(v.x)}, ${num(v.y)})`;

	function snap(n: number): number {
		const snapped = Math.round(n / step) * step;
		return Math.max(-grid, Math.min(grid, snapped));
	}

	function moveTo(i: number, x: number, y: number) {
		pts[i] = { ...pts[i], x: snap(x), y: snap(y) };
	}

	/** Arrowhead triangle for a tip at (tx, ty) pointing along (dx, dy). */
	function head(tx: number, ty: number, dx: number, dy: number): string {
		const len = Math.hypot(dx, dy);
		if (len < 1e-6) return '';
		const ux = dx / len;
		const uy = dy / len;
		const hl = unit * 0.5; // head length
		const hw = unit * 0.21; // head half width
		const bx = tx - ux * hl;
		const by = ty - uy * hl;
		return `${tx},${ty} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`;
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
		// Capture keeps the drag alive when the pointer leaves the small handle.
		// Guarded: synthetic events (tests, scripted input) carry no active
		// pointer and Chrome throws on setPointerCapture for those.
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* no capture — the handlers still work while the pointer is inside */
		}
	}

	function drag(event: PointerEvent, i: number) {
		if (dragging !== i) return;
		const at = fromPointer(event);
		if (at) moveTo(i, at.x, at.y);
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
		const dx = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0;
		const dy = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0;
		if (!dx && !dy) return;
		event.preventDefault();
		moveTo(i, pts[i].x + dx, pts[i].y + dy);
	}

	function reset() {
		pts = seeded();
		s = 2;
	}

	// Derived geometry (helpers, because $derived rejects the block form).
	const a = () => pts[0] ?? { x: 0, y: 0, label: 'v' };
	const b = () => pts[1] ?? { x: 0, y: 0, label: 'w' };
	const total = () => ({ x: a().x + b().x, y: a().y + b().y });
	const scaled = () => ({ x: s * a().x, y: s * a().y });

	// Grid lines and tick labels: every integer row/column, with the even ones
	// drawn stronger and labelled.
	const ticks = $derived(
		Array.from({ length: grid * 2 + 1 }, (_, i) => ({
			k: i - grid,
			major: (i - grid) % 2 === 0
		}))
	);
</script>

<figure class="plane my-10">
	<div class="plane-grid">
		<svg
			bind:this={root}
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full touch-none select-none"
			role="img"
			aria-label={caption || '可拖动的向量坐标平面'}
		>
			{#each ticks as t (t.k)}
				<line
					x1={px(t.k)}
					y1={0}
					x2={px(t.k)}
					y2={SIZE}
					stroke="var(--border-soft)"
					stroke-width={t.major ? 1.2 : 0.6}
					opacity={t.major ? 0.9 : 0.45}
				/>
				<line
					x1={0}
					y1={py(t.k)}
					x2={SIZE}
					y2={py(t.k)}
					stroke="var(--border-soft)"
					stroke-width={t.major ? 1.2 : 0.6}
					opacity={t.major ? 0.9 : 0.45}
				/>
			{/each}

			<!-- axes -->
			<line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="var(--fg-faint)" stroke-width="1.6" />
			<line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="var(--fg-faint)" stroke-width="1.6" />

			{#each ticks as t (t.k)}
				{#if t.major && t.k !== 0}
					<text
						x={px(t.k)}
						y={py(0) + unit * 0.75}
						class="fill-[var(--fg-faint)] font-mono text-[15px]"
						text-anchor="middle">{t.k}</text
					>
					<text
						x={px(0) - unit * 0.35}
						y={py(t.k) + 5}
						class="fill-[var(--fg-faint)] font-mono text-[15px]"
						text-anchor="end">{t.k}</text
					>
				{/if}
			{/each}

			{#if sum && pts.length > 1}
				{#if showPath}
					<!-- tip-to-tail copies: walk a then b, or b then a (parallelogram) -->
					<g class={toneB} opacity="0.55">
						<line
							x1={px(a().x)}
							y1={py(a().y)}
							x2={px(total().x)}
							y2={py(total().y)}
							stroke="currentColor"
							stroke-width="2"
							stroke-dasharray="7 6"
						/>
						<polygon
							points={head(
								px(total().x),
								py(total().y),
								px(total().x) - px(a().x),
								py(total().y) - py(a().y)
							)}
							fill="currentColor"
						/>
					</g>
					<g class={toneA} opacity="0.4">
						<line
							x1={px(b().x)}
							y1={py(b().y)}
							x2={px(total().x)}
							y2={py(total().y)}
							stroke="currentColor"
							stroke-width="2"
							stroke-dasharray="7 6"
						/>
					</g>
				{/if}
				<g class="tone-result">
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(total().x)}
						y2={py(total().y)}
						stroke="currentColor"
						stroke-width="3.4"
					/>
					<polygon
						points={head(
							px(total().x),
							py(total().y),
							px(total().x) - px(0),
							py(total().y) - py(0)
						)}
						fill="currentColor"
					/>
					<text
						x={px(total().x) + unit * 0.45}
						y={py(total().y) - unit * 0.4}
						class="fill-current font-mono text-[17px] font-bold"
						text-anchor={total().x < grid - 1 ? 'start' : 'end'}
					>
						{a().label} + {b().label}
					</text>
				</g>
			{/if}

			{#if scale}
				<g class="tone-muted">
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(a().x)}
						y2={py(a().y)}
						stroke="currentColor"
						stroke-width="2.4"
						stroke-dasharray="7 6"
					/>
				</g>
				<!-- the line the scaled vector slides along (its own direction) -->
				<line
					x1={px(-a().x * 1.1)}
					y1={py(-a().y * 1.1)}
					x2={px(a().x * 3.2)}
					y2={py(a().y * 3.2)}
					stroke="var(--border)"
					stroke-width="1.4"
				/>
				<g class="tone-result">
					<line
						x1={px(0)}
						y1={py(0)}
						x2={px(scaled().x)}
						y2={py(scaled().y)}
						stroke="currentColor"
						stroke-width="3.4"
					/>
					<polygon
						points={head(
							px(scaled().x),
							py(scaled().y),
							px(scaled().x) - px(0),
							py(scaled().y) - py(0)
						)}
						fill="currentColor"
					/>
				</g>
			{/if}

			{#each pts as v, i (i)}
				<g class={tones[i] ?? toneA}>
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
						class="handle cursor-grab focus-visible:outline-2"
						tabindex="0"
						role="button"
						aria-label="向量 {v.label} 的终点，当前 {pair(v)}，可用方向键移动"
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
		{#each pts as v, i (i)}
			<span class={tones[i] ?? toneA}>
				<span class="font-bold">{v.label}</span> = {pair(v)}
			</span>
		{/each}
		{#if sum && pts.length > 1}
			<span class="tone-result font-bold">{a().label} + {b().label} = {pair(total())}</span>
		{/if}
		{#if scale}
			<span class="tone-muted">s = {num(s)}</span>
			<span class="tone-result font-bold">{num(s)} · {a().label} = {pair(scaled())}</span>
		{/if}

		<span class="ml-auto flex items-center gap-3">
			{#if sum}
				<label class="ctrl">
					<input type="checkbox" bind:checked={showPath} />
					首尾相接
				</label>
			{/if}
			<button class="ctrl" onclick={reset}>重置</button>
		</span>
	</div>

	{#if scale}
		<label class="mt-2 flex items-center gap-3">
			<span class="font-mono text-xs text-[var(--fg-muted)]">s</span>
			<input
				type="range"
				min="-3"
				max="3"
				step="0.25"
				bind:value={s}
				class="h-1 w-full max-w-sm accent-[var(--accent)]"
				aria-label="标量 s"
			/>
			<span class="font-mono text-xs text-[var(--fg-muted)]">{num(s)}</span>
		</label>
	{/if}

	{#if caption}
		<figcaption class="mt-2 text-xs text-[var(--fg-faint)]">{caption}</figcaption>
	{/if}
</figure>

<style>
	.plane {
		/* A diagram, not a hero: cap the square plane so it stays one glanceful
		 * of geometry instead of filling the pane (and the scroll). */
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
		cursor: pointer;
		border-radius: 0.25rem;
		border: 1px solid var(--border);
		background: var(--bg-panel);
		padding: 0.1rem 0.5rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
	}

	label.ctrl {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}

	.ctrl:hover {
		color: var(--fg);
	}
</style>
