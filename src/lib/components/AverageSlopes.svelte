<script lang="ts">
	/**
	 * Chapter 12, second half: the same average, seen as a slope.
	 *
	 * This panel draws the antiderivative F, not f. At each sampled input a short tangent segment is
	 * drawn with slope f(x) — so the picture is a fan of slopes. Their average is the average value of f,
	 * and the straight line joining the two endpoints of F has exactly that slope: total rise over total
	 * run. That is why "area ÷ width" and "the slope of F between a and b" are the same number, and why
	 * integration and differentiation undo each other.
	 */
	import {
		AVERAGE_PRESETS,
		SAMPLE_COUNTS,
		meanTangentSlope,
		sampleInputs,
		secantSlope,
		signedArea,
		tangents,
		width,
		type AveragePreset
	} from '#lib/average.ts';

	let { preset = AVERAGE_PRESETS[0], caption = '' }: { preset?: AveragePreset; caption?: string } =
		$props();

	const LIST = AVERAGE_PRESETS;

	// defaults are the numbers the article quotes: sin x on [0, π], 8 tangents
	const seed = () => ({ id: preset.id, n: SAMPLE_COUNTS.indexOf(8) });
	let fnId = $state(seed().id);
	let countIndex = $state(seed().n);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const n = $derived(SAMPLE_COUNTS[countIndex]);
	const mean = $derived(meanTangentSlope(active, n));
	const secant = $derived(secantSlope(active));
	const gap = $derived(mean - secant);
	const rise = $derived(signedArea(active));
	const run = $derived(width(active));

	function pick(item: AveragePreset) {
		fnId = item.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		// a value that rounds to zero must not print as "−0.000000": the sign is a claim about the number
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 252;
	const PAD = { l: 32, r: 14, t: 20, b: 30 };
	const span = $derived(width(active));
	const xx = (t: number) => PAD.l + ((W - PAD.l - PAD.r) * (t - active.a)) / span;

	function fSamples(): number[] {
		const out: number[] = [];
		for (let i = 0; i <= 160; i++) out.push(active.F(active.a + (span * i) / 160));
		return out;
	}

	const rawLo = $derived(Math.min(...fSamples()));
	const rawHi = $derived(Math.max(...fSamples()));
	const air = $derived((rawHi - rawLo) * 0.1 || 1);
	const lo = $derived(rawLo - air);
	const hi = $derived(rawHi + air);
	const yy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - lo)) / (hi - lo);

	const curve = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 200; i++) {
			const t = active.a + (span * i) / 200;
			d += `${i === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(active.F(t)).toFixed(2)}`;
		}
		return d;
	});

	/**
	 * How wide to draw each tangent. A fixed fraction of the x-range makes the ticks invisible whenever
	 * F's range dwarfs its slope (a year of daylight is 4380 hours tall but only 16 hours/day steep), so
	 * the width is chosen to give every tick the same *vertical* reach instead — a steep tangent is then a
	 * short steep stroke and a flat one a long flat stroke, which is what a slope looks like.
	 */
	const maxSlope = $derived(
		Math.max(...sampleInputs(active, 64).map((x) => Math.abs(active.f(x))), 1e-9)
	);
	const half = $derived(
		Math.min(Math.max((0.18 * (hi - lo)) / maxSlope, span * 0.04), span * 0.35)
	);
	const ticks = $derived(
		tangents(active, n).map((t) => ({
			x1: xx(t.x - half),
			y1: yy(t.y - t.slope * half),
			x2: xx(t.x + half),
			y2: yy(t.y + t.slope * half),
			cx: xx(t.x),
			cy: yy(t.y)
		}))
	);

	const secantLine = $derived({
		x1: xx(active.a),
		y1: yy(active.F(active.a)),
		x2: xx(active.b),
		y2: yy(active.F(active.b))
	});
</script>

<figure class="slopes my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="原函数 {active.FText} 在 {num(active.a, 2)} 到 {num(
				active.b,
				2
			)} 之间：{n} 条切线的斜率平均是 {num(mean, 4)}，两端割线斜率是 {num(
				secant,
				4
			)}，两者相差 {num(gap, 4)}"
		>
			<path d={curve} class="anti" />

			<!-- the fan of tangents: each one's slope is f at that input -->
			{#each ticks as tick, i (i)}
				<line x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} class="tick" />
				{#if n <= 16}
					<circle cx={tick.cx} cy={tick.cy} r="1.9" class="dot" />
				{/if}
			{/each}

			<!-- total rise over total run -->
			<line
				x1={secantLine.x1}
				y1={secantLine.y1}
				x2={secantLine.x2}
				y2={secantLine.y2}
				class="secant"
			/>
			<circle cx={secantLine.x1} cy={secantLine.y1} r="3" class="end" />
			<circle cx={secantLine.x2} cy={secantLine.y2} r="3" class="end" />

			<!-- the formula itself lives in the readout: some of these are far too long for the frame -->
			<text x={PAD.l - 4} y={PAD.t - 6} class="lab">原函数 F</text>
			<text x={W - PAD.r} y={PAD.t - 6} class="lab faint" text-anchor="end">
				蓝线 = 切线 · 橙虚线 = 两端割线
			</text>
			<text x={PAD.l - 4} y={H - 16} class="lab faint">
				{active.xName} 轴 {num(active.a, 2)} … {num(active.b, 2)}
			</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				{n} 条切线
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				纵轴 {num(lo, 2)} … {num(hi, 2)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				{n} 条切线，斜率加起来 ÷ {n}<br />
				<span class="mono accent">{num(mean)}</span>
			</p>
			<p class="line verdict">
				两端连线：升高 <span class="mono">{num(rise)}</span> ÷ 水平
				<span class="mono">{num(run, 4)}</span><br />
				= <span class="mono accent">{num(secant)}</span><br />
				<span class="faint">还差 {num(gap)}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>n</span>
					<span>切线斜率平均</span>
					<span>割线斜率</span>
				</div>
				{#each SAMPLE_COUNTS as c (c)}
					{const m = $derived(meanTangentSlope(active, c))}
					<div class={['row', { now: c === n }]}>
						<span class="mono">{c}</span>
						<span class="mono">{num(m, 4)}</span>
						<span class="mono">{num(secant, 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				切线越密，它们的平均斜率就越贴住那条割线——「平均斜率」和「总升高 ÷ 总水平」本来就是一句话。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			这条曲线是原函数 F = {active.FText}；它在每一点的切线斜率，正好就是 f = {active.fText}
		</li>
		<li>
			{n} 条切线的斜率平均 = <span class="mono">{num(mean)}</span>；两端连起来的割线斜率 =
			<span class="mono">{num(secant)}</span>，差 {num(gap)}
		</li>
		<li class={Math.abs(gap) < 0.002 ? 'tone-good' : 'tone-wait'}>
			{Math.abs(gap) < 0.002
				? '两者相等：f 的平均值，就是 F 在这段区间上的平均斜率'
				: `切线再密一点，平均斜率就再靠近割线 ${num(Math.abs(gap))}`}
		</li>
		<li class="dim">
			而 f 的平均值又是「面积 ÷ 宽度」——所以面积和斜率是同一个数的两种算法（第 11 章的基本定理）
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>画 {n} 条切线</span>
			<input
				type="range"
				min="0"
				max={SAMPLE_COUNTS.length - 1}
				step="1"
				value={countIndex}
				aria-label="切线的条数"
				oninput={(e) => (countIndex = Number(e.currentTarget.value))}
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
	.slopes {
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

	.anti {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 2;
	}

	.tick {
		stroke: var(--plot-blue);
		stroke-width: 1.4;
		opacity: 0.6;
	}

	.dot {
		fill: var(--plot-blue);
	}

	/* the single line whose slope is the average of all those ticks */
	.secant {
		stroke: var(--accent);
		stroke-width: 1.6;
		stroke-dasharray: 6 3;
	}

	.end {
		fill: var(--accent);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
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
