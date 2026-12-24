<script lang="ts">
	/**
	 * Chapter 15, second half: the same three terms, now as three curves.
	 *
	 * The previous figure showed the approximation at one right end. This one lets the right end move:
	 * the constant term is a horizontal line, adding the rectangle gives a straight line (the tangent to
	 * the area function), and adding the triangle bends it into a parabola. The amber curve is the real
	 * area function; the parabola is the Taylor polynomial of chapter 14, arrived at from shapes.
	 */
	import {
		AREA_PRESETS,
		RIGHT_ENDS,
		approximation,
		leftover,
		rectangle,
		trueArea,
		upToA,
		type AreaPreset
	} from '#lib/area-triangle.ts';

	let { preset = AREA_PRESETS[0], caption = '' }: { preset?: AreaPreset; caption?: string } =
		$props();

	const LIST = AREA_PRESETS;

	const seed = () => ({ id: preset.id, step: RIGHT_ENDS.indexOf(1) });
	let fnId = $state(seed().id);
	let stepIndex = $state(seed().step);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const step = $derived(RIGHT_ENDS[stepIndex]);
	const x = $derived(Math.min(active.a + step, active.hi));

	const constant = $derived(upToA(active));
	const linear = $derived(constant + rectangle(active, x));
	const quad = $derived(approximation(active, x));
	const truth = $derived(trueArea(active, x));

	function pick(item: AreaPreset) {
		fnId = item.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 252;
	const PAD = { l: 34, r: 14, t: 22, b: 30 };
	const xx = (t: number) =>
		PAD.l + ((W - PAD.l - PAD.r) * (t - active.lo)) / (active.hi - active.lo);

	/** frame everything that is drawn, so no curve silently leaves the picture */
	const box = $derived.by(() => {
		const vals: number[] = [];
		for (let i = 0; i <= 120; i++) {
			const t = active.lo + ((active.hi - active.lo) * i) / 120;
			vals.push(
				trueArea(active, t),
				approximation(active, t),
				upToA(active) + rectangle(active, t)
			);
		}
		vals.push(constant);
		const lo = Math.min(...vals);
		const hi = Math.max(...vals);
		const pad = (hi - lo) * 0.1 || 1;
		return { lo: lo - pad, hi: hi + pad };
	});

	const yy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - box.lo)) / (box.hi - box.lo);

	function path(fn: (t: number) => number): string {
		let d = '';
		for (let i = 0; i <= 200; i++) {
			const t = active.lo + ((active.hi - active.lo) * i) / 200;
			d += `${i === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(fn(t)).toFixed(2)}`;
		}
		return d;
	}

	const truePath = $derived(path((t) => trueArea(active, t)));
	const quadPath = $derived(path((t) => approximation(active, t)));
	const linearPath = $derived(path((t) => upToA(active) + rectangle(active, t)));
	const constantY = $derived(yy(constant));
</script>

<figure class="areaapprox my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="面积函数 A 与它的三个近似：常数 {num(constant, 4)}、线性 {num(
				linear,
				4
			)}、二次 {num(quad, 4)}；在 x = {num(x, 2)} 处真值 {num(truth, 4)}"
		>
			<line x1={PAD.l} y1={constantY} x2={W - PAD.r} y2={constantY} class="constant" />
			<path d={linearPath} class="linear" />
			<path d={quadPath} class="quad" />
			<path d={truePath} class="truth" />

			<line x1={xx(active.a)} y1={PAD.t} x2={xx(active.a)} y2={H - PAD.b} class="marker" />
			<line x1={xx(x)} y1={PAD.t} x2={xx(x)} y2={H - PAD.b} class="marker" />

			<circle cx={xx(x)} cy={yy(truth)} r="3" class="dot-truth" />
			<circle cx={xx(x)} cy={yy(quad)} r="3" class="dot-quad" />
			<circle cx={xx(x)} cy={yy(linear)} r="2.6" class="dot-linear" />

			<text x={PAD.l - 4} y={PAD.t - 8} class="lab">A(x) 与它的近似</text>
			<text x={W - PAD.r} y={PAD.t - 8} class="lab faint" text-anchor="end">
				橙 = 真值 · 蓝实 = 二次 · 蓝虚 = 线性
			</text>
			<text x={xx(active.a) + 3} y={H - PAD.b - 4} class="lab faint">a</text>
			<text x={xx(x) - 3} y={H - PAD.b - 4} class="lab faint" text-anchor="end">x</text>
			<text x={PAD.l - 4} y={H - 14} class="lab faint">
				t 轴 {num(active.lo, 1)} … {num(active.hi, 1)}
			</text>
			<text x={W - PAD.r} y={H - 14} class="lab faint" text-anchor="end">
				纵轴 {num(box.lo, 1)} … {num(box.hi, 1)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				在 x = <span class="mono">{num(x, 2)}</span>：真值
				<span class="mono accent">{num(truth, 4)}</span>
			</p>
			<p class="line verdict">
				只留常数 <span class="mono">{num(constant, 4)}</span>（差 {num(truth - constant, 4)}）<br />
				+ 矩形 <span class="mono">{num(linear, 4)}</span>（差 {num(truth - linear, 4)}）<br />
				+ 三角形 <span class="mono">{num(quad, 4)}</span>（差 {num(leftover(active, x), 4)}）
			</p>
			<div class="rows">
				<div class="row head">
					<span>x − a</span>
					<span>线性误差</span>
					<span>二次误差</span>
				</div>
				{#each RIGHT_ENDS as s (s)}
					{const at = $derived(Math.min(active.a + s, active.hi))}
					<div class={['row', { now: at === x }]}>
						<span class="mono">{num(at - active.a, 2)}</span>
						<span class="mono">
							{num(trueArea(active, at) - (constant + rectangle(active, at)), 4)}
						</span>
						<span class="mono">{num(leftover(active, at), 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				每加一项，曲线就在 a 附近多贴合一段：常数只对上高度，线性对上斜率，二次对上弯曲——正是第 14
				章那套「逐阶对齐」。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>橙色是真正的面积函数 A(x)；三条近似分别只用了 A 在 a 处的值、一阶导、二阶导</li>
		<li>
			在 x = {num(x, 2)} 处：线性近似 {num(linear, 4)}，二次近似 {num(quad, 4)}，真值
			{num(truth, 4)}
		</li>
		<li class={Math.abs(leftover(active, x)) < 0.05 ? 'tone-good' : 'tone-wait'}>
			二次的误差 {num(leftover(active, x), 4)}，比线性的 {num(truth - linear, 4)} 小得多——三角形补上了主要的那一块
		</li>
		<li class="dim">这就是泰勒多项式的几何版：常数项是已有的面积，一次项是矩形，二次项是三角形</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>右端 x = {num(x, 2)}</span>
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
	.areaapprox {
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

	/* the real area function */
	.truth {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 2.4;
	}

	/* constant + rectangle: a straight line, the tangent to A */
	.linear {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 1.4;
		stroke-dasharray: 5 3;
	}

	/* constant + rectangle + triangle: a parabola */
	.quad {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.constant {
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 2 4;
	}

	.marker {
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 2 3;
		opacity: 0.7;
	}

	.dot-truth {
		fill: var(--plot-amber);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.dot-quad {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.dot-linear {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 1.4;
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

	.rows {
		display: grid;
		grid-template-columns: repeat(3, auto);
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

	.tone-wait {
		color: var(--fg-muted);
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
