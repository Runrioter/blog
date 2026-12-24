<script lang="ts">
	/**
	 * Chapter 12, first half: the average of a continuous variable is the area divided by the width.
	 *
	 * Two things happen in the same picture. The dots are the discrete average everybody already knows —
	 * n heights added up and divided by n — and they converge as n grows. The dashed amber box is the same
	 * area shaken flat: same area, same width, so its height *must* be area ÷ width. The discrete average
	 * walks onto that height, which is why the integral is the right generalisation of a sum.
	 *
	 * Sampling is at the middle of each slice, so the correspondence is exact rather than approximate:
	 * (1/n)·Σ f(xᵢ) = (Σ f(xᵢ)·dx) ÷ (n·dx) = (rectangle sum) ÷ (width).
	 */
	import {
		AVERAGE_PRESETS,
		SAMPLE_COUNTS,
		flattened,
		sampleAverage,
		sampleError,
		sampleInputs,
		signedArea,
		width,
		type AveragePreset
	} from '#lib/average.ts';

	let { preset = AVERAGE_PRESETS[0], caption = '' }: { preset?: AveragePreset; caption?: string } =
		$props();

	const LIST = AVERAGE_PRESETS;

	// defaults are the numbers the article quotes: sin x on [0, π], 8 samples
	const seed = () => ({ id: preset.id, n: SAMPLE_COUNTS.indexOf(8) });
	let fnId = $state(seed().id);
	let countIndex = $state(seed().n);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const n = $derived(SAMPLE_COUNTS[countIndex]);
	const flat = $derived(flattened(active));
	const discrete = $derived(sampleAverage(active, n));
	const gap = $derived(sampleError(active, n));
	const area = $derived(signedArea(active));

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

	const rawLo = $derived(Math.min(active.yMin, ...samples()));
	const rawHi = $derived(Math.max(active.yMax, ...samples()));
	const air = $derived((rawHi - rawLo) * 0.06);
	const lo = $derived(rawLo - air);
	const hi = $derived(rawHi + air);
	const yy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - lo)) / (hi - lo);
	const zero = $derived(yy(0));

	function samples(): number[] {
		const out: number[] = [];
		for (let i = 0; i <= 160; i++) out.push(active.f(active.a + (span * i) / 160));
		return out;
	}

	const curve = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 200; i++) {
			const t = active.a + (span * i) / 200;
			d += `${i === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(active.f(t)).toFixed(2)}`;
		}
		return d;
	});

	/** the area itself, closed along the axis so a dip below it is still the right shape */
	const areaShape = $derived.by(() => {
		const pts: string[] = [`${xx(active.a).toFixed(2)},${zero.toFixed(2)}`];
		for (let i = 0; i <= 160; i++) {
			const t = active.a + (span * i) / 160;
			pts.push(`${xx(t).toFixed(2)},${yy(active.f(t)).toFixed(2)}`);
		}
		pts.push(`${xx(active.b).toFixed(2)},${zero.toFixed(2)}`);
		return pts.join(' ');
	});

	const dots = $derived(
		sampleInputs(active, n).map((t) => ({ x: xx(t), y: yy(active.f(t)), v: active.f(t) }))
	);
	/** a forest of guide lines stops being readable past a couple of dozen samples */
	const showGuides = $derived(n <= 16);
</script>

<figure class="sand my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="{active.fText} 在 {num(active.a, 2)} 到 {num(active.b, 2)} 之间：面积 {num(
				area,
				4
			)}，宽度 {num(flat.width, 4)}，摊平后的高 {num(flat.height, 4)}。{n} 个采样点的平均是 {num(
				discrete,
				4
			)}"
		>
			<polygon points={areaShape} class="area" />
			<!-- the same area, shaken flat: this box's height is the average by definition -->
			<rect
				x={xx(active.a)}
				y={Math.min(zero, yy(flat.height))}
				width={Math.max(xx(active.b) - xx(active.a), 1)}
				height={Math.abs(yy(flat.height) - zero)}
				class="flat"
			/>
			<line x1={PAD.l} y1={zero} x2={W - PAD.r} y2={zero} class="axis" />
			<path d={curve} class="curve" />
			<line
				x1={xx(active.a)}
				y1={yy(flat.height)}
				x2={xx(active.b)}
				y2={yy(flat.height)}
				class="mean"
			/>

			{#each dots as dot, i (i)}
				{#if showGuides}
					<line x1={dot.x} y1={zero} x2={dot.x} y2={dot.y} class="guide" />
				{/if}
				<circle cx={dot.x} cy={dot.y} r={n > 32 ? 1.6 : 2.4} class="dot" />
			{/each}

			<text x={PAD.l - 4} y={PAD.t - 6} class="lab">f = {active.fText}</text>
			<text x={W - PAD.r} y={PAD.t - 6} class="lab faint" text-anchor="end">
				橙框 = 同面积的矩形
			</text>
			<text x={W - PAD.r} y={yy(flat.height) - 5} class="lab amber" text-anchor="end">
				平均高 = {num(flat.height, 4)}
			</text>
			<text x={PAD.l - 4} y={H - 16} class="lab faint">
				{active.xName} 轴 {num(active.a, 2)} … {num(active.b, 2)}
			</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				{n} 个采样点
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				纵轴 {num(lo, 2)} … {num(hi, 2)}（{active.unit}）
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				{n} 个采样点的高度加起来 ÷ {n}<br />
				<span class="mono accent">{num(discrete)}</span>
			</p>
			<p class="line verdict">
				面积 ÷ 宽度 = <span class="mono">{num(area)}</span> ÷
				<span class="mono">{num(flat.width, 4)}</span><br />
				= <span class="mono accent">{num(flat.height)}</span><br />
				<span class="faint">还差 {num(gap)}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>n</span>
					<span>离散平均</span>
					<span>差</span>
				</div>
				{#each SAMPLE_COUNTS as c (c)}
					{const s = $derived(sampleAverage(active, c))}
					<div class={['row', { now: c === n }]}>
						<span class="mono">{c}</span>
						<span class="mono">{num(s, 4)}</span>
						<span class="mono">{num(s - flat.height, 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				采样越密，那个「加一加除以个数」的平均就越贴住「面积 ÷
				宽度」——连续变量的平均就是这么定义的。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			把 {num(active.a, 2)} 到 {num(active.b, 2)} 切成 {n} 段，每段中点取一个高度：这就是
			{n} 个数，平均 = 高度之和 ÷ {n}
		</li>
		<li>
			现在离散平均 = <span class="mono">{num(discrete)}</span>；而面积 ÷ 宽度 =
			<span class="mono">{num(flat.height)}</span>，差 {num(gap)}
		</li>
		<li class={Math.abs(gap) < 0.002 ? 'tone-good' : 'tone-wait'}>
			{Math.abs(gap) < 0.002
				? '已经贴上了：采样点一密，离散平均就收敛到积分 ÷ 宽度'
				: `还差 ${num(Math.abs(gap))}——采样点再密一点，这个差就再小一点`}
		</li>
		<li class="dim">
			橙色虚线框是把那块面积摊平：同面积、同宽度，所以它的高只能是「面积 ÷ 宽度」——这就是平均值
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>采样 {n} 个点</span>
			<input
				type="range"
				min="0"
				max={SAMPLE_COUNTS.length - 1}
				step="1"
				value={countIndex}
				aria-label="采样点的个数"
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
	.sand {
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

	/* the sand pile, shaken flat */
	.flat {
		fill: var(--plot-amber);
		fill-opacity: 0.07;
		stroke: var(--plot-amber);
		stroke-width: 1.4;
		stroke-dasharray: 5 3;
	}

	.curve {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.mean {
		stroke: var(--plot-amber);
		stroke-width: 1.6;
	}

	.guide {
		stroke: var(--fg-faint);
		stroke-width: 0.8;
		stroke-dasharray: 2 2;
	}

	.dot {
		fill: var(--fg);
		stroke: var(--bg-panel);
		stroke-width: 1;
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

	.amber {
		fill: var(--plot-amber);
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
