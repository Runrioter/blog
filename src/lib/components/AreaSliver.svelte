<script lang="ts">
	/**
	 * Chapter 11, second half: the area function and its slope.
	 *
	 * Top panel: the area from the start up to a movable right end T, plus the sliver that a nudge dT adds.
	 * Bottom panel: the *slope* of that area, measured at every T with a real nudge, drawn against the
	 * velocity curve itself. The two lines land on each other — which is the fundamental theorem arriving
	 * before anybody says "antiderivative". It is also chapter 2's figure run backwards: there the slope
	 * graph was drawn below the distance curve; here the area curve's slope graph turns out to *be* the
	 * curve we started from.
	 */
	import {
		INTEGRAL_PRESETS,
		SLIVER_STEPS,
		areaAt,
		sliver,
		type IntegralPreset
	} from '#lib/integral.ts';

	let {
		preset = INTEGRAL_PRESETS[0],
		caption = ''
	}: { preset?: IntegralPreset; caption?: string } = $props();

	const LIST = INTEGRAL_PRESETS;

	// defaults are the numbers the article quotes: T = 4 on the car, dT = 0.1
	const seed = () => ({ id: preset.id, at: 0.5, step: SLIVER_STEPS.indexOf(0.1) });
	let fnId = $state(seed().id);
	/** T as a fraction of the window, so switching presets keeps the marker in a sensible place */
	let at = $state(seed().at);
	let stepIndex = $state(seed().step);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const span = $derived(active.b - active.a);
	const T = $derived(active.a + at * span);
	const dT = $derived(SLIVER_STEPS[stepIndex]);
	/** the nudge can never be wider than the room left, and never zero — at the far end the sliver is a
	 *  line, but its slope is still v(T), so the probe keeps a hair of width instead of dividing by 0 */
	const step = $derived(Math.max(Math.min(dT, active.b - T), 1e-9));
	const s = $derived(sliver(active, T, step));
	const area = $derived(areaAt(active, T));
	const gap = $derived(Math.abs(s.measuredSlope - s.height));

	function pick(item: IntegralPreset) {
		fnId = item.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/* --- two panels over one t-axis ---------------------------------------------------------- */
	const W = 340;
	const H = 300;
	const PAD = { l: 30, r: 14, t: 16, b: 28 };
	const GAP = 30;
	const TOP = { y0: PAD.t, y1: PAD.t + 108 };
	const BOT = { y0: PAD.t + 108 + GAP, y1: H - PAD.b };

	const xx = (t: number) => PAD.l + ((W - PAD.l - PAD.r) * (t - active.a)) / span;

	const rawVLo = $derived(Math.min(0, ...samples(active.v)));
	const rawVHi = $derived(Math.max(active.yMax * 0.55, ...samples(active.v)));
	/** headroom: the curve reaches its maximum at the right edge on some presets */
	const vAir = $derived((rawVHi - rawVLo) * 0.08);
	const vLo = $derived(rawVLo - vAir);
	const vHi = $derived(rawVHi + vAir);
	const vy = (v: number) => TOP.y1 - ((TOP.y1 - TOP.y0) * (v - vLo)) / (vHi - vLo);
	const zero = $derived(vy(0));

	/** the slope of the area function, measured with a small nudge that stays inside the window */
	const EPS = 0.01;
	function measuredSlope(t: number): number {
		const edge = Math.min(t, active.b - EPS);
		return (areaAt(active, edge + EPS) - areaAt(active, edge)) / EPS;
	}

	const rawSlopeLo = $derived(Math.min(0, ...samples(measuredSlope)));
	const rawSlopeHi = $derived(Math.max(active.yMax * 0.55, ...samples(measuredSlope)));
	const slopeAir = $derived((rawSlopeHi - rawSlopeLo) * 0.08);
	const slopeLo = $derived(rawSlopeLo - slopeAir);
	const slopeHi = $derived(rawSlopeHi + slopeAir);
	const sy = (v: number) => BOT.y1 - ((BOT.y1 - BOT.y0) * (v - slopeLo)) / (slopeHi - slopeLo);

	function samples(fn: (t: number) => number): number[] {
		const out: number[] = [];
		for (let i = 0; i <= 120; i++) out.push(fn(active.a + (span * i) / 120));
		return out;
	}

	function path(fn: (t: number) => number, scale: (v: number) => number): string {
		let d = '';
		for (let i = 0; i <= 180; i++) {
			const t = active.a + (span * i) / 180;
			d += `${i === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${scale(fn(t)).toFixed(2)}`;
		}
		return d;
	}

	const curve = $derived(path(active.v, vy));
	const slopeCurve = $derived(path(measuredSlope, sy));
	const reference = $derived(path(active.v, sy));

	/** the shaded area a..T, as a polygon that respects the sign of the graph */
	const shaded = $derived.by(() => {
		const pts: string[] = [`${xx(active.a).toFixed(2)},${zero.toFixed(2)}`];
		for (let i = 0; i <= 120; i++) {
			const t = active.a + ((T - active.a) * i) / 120;
			pts.push(`${xx(t).toFixed(2)},${vy(active.v(t)).toFixed(2)}`);
		}
		pts.push(`${xx(T).toFixed(2)},${zero.toFixed(2)}`);
		return pts.join(' ');
	});

	/** the sliver a nudge adds: the honest shape, not the rectangle that stands in for it */
	const sliverShape = $derived.by(() => {
		const end = Math.min(T + step, active.b);
		const pts: string[] = [`${xx(T).toFixed(2)},${zero.toFixed(2)}`];
		for (let i = 0; i <= 40; i++) {
			const t = T + ((end - T) * i) / 40;
			pts.push(`${xx(t).toFixed(2)},${vy(active.v(t)).toFixed(2)}`);
		}
		pts.push(`${xx(end).toFixed(2)},${zero.toFixed(2)}`);
		return pts.join(' ');
	});
</script>

<figure class="sliver my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="上图：速度曲线下从起点到 T = {num(
				T,
				2
			)} 的面积（再加一条宽 dT 的窄条）。下图：这个面积函数的斜率，与速度曲线本身重合；此刻量到 {num(
				s.measuredSlope,
				4
			)}，曲线高度 {num(s.height, 4)}"
		>
			<!-- top: the area, and the sliver a nudge adds -->
			<line x1={PAD.l} y1={zero} x2={W - PAD.r} y2={zero} class="axis" />
			<polygon points={shaded} class="area" />
			<polygon points={sliverShape} class="sliver" />
			<path d={curve} class="curve" />
			<line x1={xx(T)} y1={TOP.y0} x2={xx(T)} y2={TOP.y1} class="wall" />
			<text x={PAD.l - 4} y={TOP.y0 + 2} class="lab">速度 {active.vText}</text>
			<text x={W - PAD.r} y={TOP.y0 + 2} class="lab faint" text-anchor="end">
				阴影 = 面积 A(T)
			</text>

			<!-- bottom: the slope of that area, against the curve it should equal -->
			<line x1={PAD.l} y1={sy(0)} x2={W - PAD.r} y2={sy(0)} class="axis" />
			<path d={reference} class="reference" />
			<path d={slopeCurve} class="slope" />
			<circle cx={xx(T)} cy={sy(s.measuredSlope)} r="3.4" class="dot" />
			<circle cx={xx(T)} cy={sy(s.height)} r="3.4" class="ring" />
			<text x={PAD.l - 4} y={BOT.y0 - 8} class="lab">A 的斜率（实线）与速度（虚线）</text>
			<text x={PAD.l - 4} y={H - 16} class="lab faint">
				t 轴 {num(active.a, 1)} … {num(active.b, 1)}
			</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				T = {num(T, 2)} · dT = {num(step, 3)}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				两条线重合 = 基本定理
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				从 {num(active.a, 1)} 到 <span class="mono">T = {num(T, 2)}</span> 的面积<br />
				<span class="mono accent">A = {num(area)}</span>
			</p>
			<p class="line verdict">
				再推 dT = {num(dT, 3)}：面积多出 <span class="mono">{num(s.grown)}</span><br />
				斜率 <span class="mono">{num(s.measuredSlope)}</span> · 曲线高度
				<span class="mono">{num(s.height)}</span><br />
				<span class="faint">还差 {num(gap)}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>dT</span>
					<span>量到的斜率</span>
					<span>v(T)</span>
				</div>
				{#each SLIVER_STEPS as width (width)}
					{const probe = $derived(sliver(active, T, Math.max(Math.min(width, active.b - T), 1e-9)))}
					<div class={['row', { now: width === dT }]}>
						<span class="mono">{num(width, 3)}</span>
						<span class="mono">{num(probe.measuredSlope, 4)}</span>
						<span class="mono">{num(probe.height, 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				dT 越小，窄条越像「高 × 宽」的矩形，量到的斜率就越贴住曲线高度——面积函数的导数就是这条曲线。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>把右端当成变量 T：A(T) 就是「从起点走到 T 攒下的面积」，也就是走了多远</li>
		<li>
			把 T 再推 dT，面积多出一根窄条；它的高是 v(T)、宽是 dT，所以 A(T + dT) − A(T) ≈ v(T) · dT
		</li>
		<li class={gap < 0.05 ? 'tone-good' : 'tone-wait'}>
			两边同除 dT：A 的斜率 ≈ {num(s.measuredSlope, 4)}，而曲线高度是 {num(s.height, 4)}——差
			{num(gap)}，dT 越小差越小
		</li>
		<li class="dim">
			所以「求面积」和「求一个导数等于 v 的函数」是同一件事：A 就是 v 的原函数（第 1
			章的圆环已经演过一遍）
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>T = {num(T, 2)}（窗口的 {Math.round(at * 100)}%）</span>
			<input
				type="range"
				min="0"
				max="100"
				step="1"
				value={Math.round(at * 100)}
				aria-label="右端 T 的位置"
				oninput={(e) => (at = Number(e.currentTarget.value) / 100)}
			/>
		</label>
		<label class="slider">
			<span>dT = {num(dT, 3)}</span>
			<input
				type="range"
				min="0"
				max={SLIVER_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="那一推的宽度 dT"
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
	.sliver {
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
		opacity: 0.22;
	}

	/* the bit a nudge adds — the whole theorem lives in this sliver */
	.sliver {
		fill: var(--plot-amber);
		stroke: var(--plot-amber);
		stroke-width: 1;
		opacity: 0.55;
	}

	.curve {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.reference {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 1.6;
		stroke-dasharray: 4 3;
	}

	.slope {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.wall {
		stroke: var(--plot-amber);
		stroke-width: 1.2;
		stroke-dasharray: 3 2;
	}

	.dot {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.ring {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 1.6;
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 10.5px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.faint {
		fill: var(--fg-faint);
		font-size: 9.5px;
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
