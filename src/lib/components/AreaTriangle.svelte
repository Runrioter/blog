<script lang="ts">
	/**
	 * Chapter 15, first half: the second-order term as a triangle.
	 *
	 * The graph is f, and the shaded region is the area function A from the fixed left end a to a movable
	 * right end x. The linear approximation of A replaces the curve by the height f(a) — a rectangle. The
	 * error that leaves behind is, to first order, a triangle: base (x − a), height f′(a)(x − a). Half base
	 * times height is exactly the quadratic term of the Taylor polynomial, and the rectangle plus that
	 * triangle is the trapezoid under f's tangent line.
	 *
	 * What the triangle still misses is the sliver between the curve and the tangent — drawn in red.
	 */
	import {
		AREA_PRESETS,
		RIGHT_ENDS,
		approximation,
		leftover,
		rectangle,
		tangentAt,
		trapezoid,
		triangle,
		trueArea,
		upToA,
		type AreaPreset
	} from '#lib/area-triangle.ts';

	let { preset = AREA_PRESETS[0], caption = '' }: { preset?: AreaPreset; caption?: string } =
		$props();

	const LIST = AREA_PRESETS;

	// defaults are the numbers the article quotes: √t from a = 1 to x = 2
	const seed = () => ({ id: preset.id, step: RIGHT_ENDS.indexOf(1) });
	let fnId = $state(seed().id);
	let stepIndex = $state(seed().step);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const step = $derived(RIGHT_ENDS[stepIndex]);
	const x = $derived(Math.min(active.a + step, active.hi));

	const base = $derived(upToA(active));
	const rect = $derived(rectangle(active, x));
	const tri = $derived(triangle(active, x));
	const trap = $derived(trapezoid(active, x));
	const approx = $derived(approximation(active, x));
	const truth = $derived(trueArea(active, x));
	const gap = $derived(leftover(active, x));

	function pick(item: AreaPreset) {
		fnId = item.id;
		// each preset has a right end worth opening on: far enough for the triangle to be visible
		const wanted = item.a + 1;
		stepIndex = Math.max(
			0,
			RIGHT_ENDS.reduce(
				(best, v, i) => (Math.abs(v - 1) < Math.abs(RIGHT_ENDS[best] - 1) ? i : best),
				0
			)
		);
		void wanted;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 258;
	const PAD = { l: 34, r: 14, t: 22, b: 30 };
	const xx = (t: number) =>
		PAD.l + ((W - PAD.l - PAD.r) * (t - active.lo)) / (active.hi - active.lo);
	const yy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * v) / active.yMax;

	const curve = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 200; i++) {
			const t = active.lo + ((active.hi - active.lo) * i) / 200;
			d += `${i === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(active.f(t)).toFixed(2)}`;
		}
		return d;
	});

	/** the true area from a to x */
	const areaShape = $derived.by(() => {
		const pts: string[] = [`${xx(active.a).toFixed(2)},${yy(0).toFixed(2)}`];
		for (let i = 0; i <= 80; i++) {
			const t = active.a + ((x - active.a) * i) / 80;
			pts.push(`${xx(t).toFixed(2)},${yy(active.f(t)).toFixed(2)}`);
		}
		pts.push(`${xx(x).toFixed(2)},${yy(0).toFixed(2)}`);
		return pts.join(' ');
	});

	/** the trapezoid under the tangent: rectangle plus triangle */
	const trapShape = $derived(
		[
			`${xx(active.a).toFixed(2)},${yy(0).toFixed(2)}`,
			`${xx(active.a).toFixed(2)},${yy(active.f(active.a)).toFixed(2)}`,
			`${xx(x).toFixed(2)},${yy(tangentAt(active, x)).toFixed(2)}`,
			`${xx(x).toFixed(2)},${yy(0).toFixed(2)}`
		].join(' ')
	);

	/** the triangle sitting on the rectangle */
	const triShape = $derived(
		[
			`${xx(active.a).toFixed(2)},${yy(active.f(active.a)).toFixed(2)}`,
			`${xx(x).toFixed(2)},${yy(active.f(active.a)).toFixed(2)}`,
			`${xx(x).toFixed(2)},${yy(tangentAt(active, x)).toFixed(2)}`
		].join(' ')
	);

	/** what the triangle misses: the sliver between the curve and the tangent */
	const gapShape = $derived.by(() => {
		const pts: string[] = [];
		for (let i = 0; i <= 80; i++) {
			const t = active.a + ((x - active.a) * i) / 80;
			pts.push(`${xx(t).toFixed(2)},${yy(active.f(t)).toFixed(2)}`);
		}
		for (let i = 80; i >= 0; i--) {
			const t = active.a + ((x - active.a) * i) / 80;
			pts.push(`${xx(t).toFixed(2)},${yy(tangentAt(active, t)).toFixed(2)}`);
		}
		return pts.join(' ');
	});
</script>

<figure class="areatri my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="f = {active.label.split('，')[0].slice(4)} 在 {num(active.a, 2)} 到 {num(
				x,
				2
			)} 之间的面积：矩形 {num(rect, 4)} 加三角形 {num(tri, 4)}，合计 {num(
				trap,
				4
			)}，从 a 到 x 的真实面积 {num(truth - base, 4)}，还差 {num(gap, 4)}"
		>
			<line x1={PAD.l} y1={yy(0)} x2={W - PAD.r} y2={yy(0)} class="axis" />

			<!-- the true area, then the trapezoid that stands in for it, then the sliver it misses -->
			<polygon points={areaShape} class="area" />
			<polygon points={trapShape} class="trap" />
			<polygon points={gapShape} class="gap" />

			<!-- the tangent, and the rectangle whose top the triangle sits on -->
			<line
				x1={xx(active.a)}
				y1={yy(active.f(active.a))}
				x2={xx(x)}
				y2={yy(tangentAt(active, x))}
				class="tangent"
			/>
			<line
				x1={xx(active.a)}
				y1={yy(active.f(active.a))}
				x2={xx(x)}
				y2={yy(active.f(active.a))}
				class="rect-top"
			/>
			<polygon points={triShape} class="tri" />

			<path d={curve} class="curve" />
			<line x1={xx(active.a)} y1={PAD.t} x2={xx(active.a)} y2={H - PAD.b} class="marker" />
			<line x1={xx(x)} y1={PAD.t} x2={xx(x)} y2={H - PAD.b} class="marker" />

			<text x={PAD.l - 4} y={PAD.t - 8} class="lab">
				f = {active.label.split('，')[0].slice(4)}
			</text>
			<text x={W - PAD.r} y={PAD.t - 8} class="lab faint" text-anchor="end">
				红 = 三角形漏掉的那条
			</text>
			<text x={xx(active.a) + 3} y={H - PAD.b - 4} class="lab faint">a</text>
			<text x={xx(x) - 3} y={H - PAD.b - 4} class="lab faint" text-anchor="end">x</text>
			<text x={PAD.l - 4} y={H - 14} class="lab faint">
				t 轴 {num(active.lo, 1)} … {num(active.hi, 1)}
			</text>
			<text x={W - PAD.r} y={H - 14} class="lab faint" text-anchor="end">
				x − a = {num(x - active.a, 2)}
			</text>
			<text x={W - PAD.r} y={H - 2} class="lab faint" text-anchor="end">
				纵轴 0 … {num(active.yMax, 1)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				面积 = 已有的 <span class="mono">{num(base, 4)}</span><br />
				+ 矩形 <span class="mono">{num(rect, 4)}</span><br />
				+ 三角形 <span class="mono accent">{num(tri, 4)}</span>
			</p>
			<p class="line verdict">
				合计 <span class="mono">{num(approx, 4)}</span> · 真值
				<span class="mono">{num(truth, 4)}</span><br />
				<span class="faint">三角形漏掉 {num(gap, 4)}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>x − a</span>
					<span>矩形</span>
					<span>三角形</span>
					<span>漏掉</span>
				</div>
				{#each RIGHT_ENDS as s (s)}
					{const at = $derived(Math.min(active.a + s, active.hi))}
					<div class={['row', { now: at === x }]}>
						<span class="mono">{num(at - active.a, 2)}</span>
						<span class="mono">{num(rectangle(active, at), 4)}</span>
						<span class="mono">{num(triangle(active, at), 4)}</span>
						<span class="mono">{num(leftover(active, at), 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				矩形 + 三角形 = 切线下的梯形；红的那条是曲线与切线之间的缝——它正比于 (x − a) 的三次方。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			把右端从 a 推到 x，面积增加的部分本来是曲线下的那块；先用高度 f(a) 的矩形去顶，就得到线性项
		</li>
		<li>
			矩形漏掉的形状近似是个三角形：底 x − a = {num(x - active.a, 2)}，高 f′(a)·(x − a) =
			{num(active.d1(active.a) * (x - active.a), 4)}
		</li>
		<li class="tone-good">
			½ · 底 · 高 = {num(tri, 4)}，正好是二阶项；矩形 + 三角形 = 切线下的梯形 = {num(trap, 4)}
		</li>
		<li class="dim">
			三角形仍然漏掉曲线与切线之间的红缝 {num(
				gap,
				4
			)}——它比三角形小一阶，这就是为什么还要三阶、四阶项
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>右端 x = {num(x, 2)}（x − a = {num(x - active.a, 2)}）</span>
			<input
				type="range"
				min="0"
				max={RIGHT_ENDS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="右端的位置"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as item (item.id)}
			<button
				class={['ctrl', { on: item.id === fnId }]}
				onclick={() => pick(item)}
				title={item.note}
			>
				{item.label}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.areatri {
		max-width: 46rem;
		margin-left: auto;
		margin-right: auto;
	}

	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		padding: 0.5rem;
		background: var(--bg-panel);
	}

	.axis {
		stroke: var(--fg-faint);
		stroke-width: 1;
	}

	.area {
		fill: var(--plot-blue);
		opacity: 0.16;
	}

	/* rectangle + triangle: the area under the tangent line */
	.trap {
		fill: var(--plot-amber);
		opacity: 0.18;
	}

	.tri {
		fill: var(--plot-amber);
		fill-opacity: 0.35;
		stroke: var(--plot-amber);
		stroke-width: 1.2;
	}

	/* what the triangle still misses */
	.gap {
		fill: var(--red);
		opacity: 0.35;
	}

	.curve {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2.2;
	}

	.tangent {
		stroke: var(--plot-amber);
		stroke-width: 1.6;
		stroke-dasharray: 5 3;
	}

	.rect-top {
		stroke: var(--fg-muted);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}

	.marker {
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 2 3;
		opacity: 0.7;
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 10px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.faint {
		fill: var(--fg-faint);
		font-size: 9px;
	}

	.readout {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.25rem 0.35rem;
	}

	.line {
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.65;
		color: var(--fg-muted);
		overflow-wrap: anywhere;
	}

	.verdict {
		border-left: 2px solid var(--accent-border);
		padding-left: 0.45rem;
	}

	.mono {
		font-family: var(--font-mono);
		color: var(--fg);
	}

	.accent {
		color: var(--accent);
	}

	.readout .faint {
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.rows {
		display: grid;
		grid-template-columns: repeat(4, auto);
		gap: 0.1rem 0.5rem;
		font-size: 0.72rem;
		justify-content: start;
	}

	.row {
		display: contents;
	}

	.row.head span {
		color: var(--fg-faint);
		font-size: 0.68rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.15rem;
	}

	.row .mono {
		color: var(--fg-muted);
	}

	.row.now .mono {
		color: var(--fg);
		background: var(--accent-soft);
	}

	.hint {
		margin: 0;
		font-size: 0.72rem;
		line-height: 1.6;
		color: var(--fg-faint);
	}

	.statements {
		list-style: none;
		padding: 0;
		margin: 0;
		font-family: var(--font-mono);
		font-size: 0.8rem;
		line-height: 1.75;
		color: var(--fg-muted);
	}

	.statements li {
		padding-left: 1.1rem;
		position: relative;
		overflow-wrap: anywhere;
	}

	.statements li::before {
		content: '·';
		position: absolute;
		left: 0;
		color: var(--bullet);
	}

	.tone-good {
		color: var(--accent);
	}

	.dim {
		color: var(--fg-faint);
	}

	.controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 0.5rem 1rem;
	}

	.slider {
		display: block;
	}

	.slider span {
		display: block;
		font-family: var(--font-mono);
		font-size: 0.72rem;
		color: var(--fg-faint);
	}

	.slider input {
		width: 100%;
		accent-color: var(--accent);
	}

	.ctrl {
		font-family: var(--font-mono);
		font-size: 0.75rem;
		padding: 0.2rem 0.55rem;
		border: 1px solid var(--border);
		border-radius: 0.3rem;
		background: var(--bg-panel);
		color: var(--fg-muted);
		cursor: pointer;
	}

	.ctrl:hover {
		border-color: var(--accent-border);
		color: var(--fg);
	}

	.ctrl.on {
		border-color: var(--accent);
		color: var(--accent);
		background: var(--accent-soft);
	}
</style>
