<script lang="ts">
	/**
	 * Chapter 11, first half: the speedometer-only problem, solved by rectangles.
	 *
	 * A constant velocity would make distance a single multiplication — which is exactly the area of one
	 * rectangle. So pretend the velocity is constant on each slice, add the rectangles up, and watch the
	 * sum walk onto the area as the slices get thinner. Two rules are offered because their errors behave
	 * differently and both behaviours are visible here: the left rule's error quarters when n doubles on
	 * this parabola (its two ends agree), while the midpoint rule is exact on a straight line and half as
	 * wrong on a parabola. Nothing is hard-coded: `exact` comes from the antiderivative in `#lib/integral.ts`.
	 */
	import {
		COUNTS,
		INTEGRAL_PRESETS,
		errorRatio,
		exact,
		riemann,
		type IntegralPreset,
		type Rule
	} from '#lib/integral.ts';

	let {
		preset = INTEGRAL_PRESETS[0],
		caption = ''
	}: { preset?: IntegralPreset; caption?: string } = $props();

	const LIST = INTEGRAL_PRESETS;

	// defaults are the numbers the article quotes: the car, 8 slices, left edges
	const seed = () => ({ id: preset.id, n: COUNTS.indexOf(8), rule: 'left' as Rule });
	let fnId = $state(seed().id);
	let countIndex = $state(seed().n);
	let rule = $state<Rule>(seed().rule);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const n = $derived(COUNTS[countIndex]);
	const dt = $derived((active.b - active.a) / n);
	const sum = $derived(riemann(active, n, rule));
	const want = $derived(exact(active));
	const gap = $derived(sum - want);
	const ratio = $derived(errorRatio(active, n, rule));

	function pick(item: IntegralPreset) {
		fnId = item.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 252;
	const PAD = { l: 30, r: 14, t: 18, b: 30 };
	const span = $derived(active.b - active.a);
	const rawLo = $derived(Math.min(0, ...sampled()));
	const rawHi = $derived(Math.max(active.yMax, ...sampled()));
	/** a little air above and below: a curve that ends exactly at its maximum would ride the frame edge */
	const air = $derived((rawHi - rawLo) * 0.08);
	const lo = $derived(rawLo - air);
	const hi = $derived(rawHi + air);

	function sampled(): number[] {
		const out: number[] = [];
		for (let i = 0; i <= 120; i++) out.push(active.v(active.a + (span * i) / 120));
		return out;
	}

	const xx = (t: number) => PAD.l + ((W - PAD.l - PAD.r) * (t - active.a)) / span;
	const yy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - lo)) / (hi - lo);
	const zero = $derived(yy(0));

	/** one rectangle per slice, sampled the way the chosen rule says */
	const bars = $derived.by(() => {
		const out: { x: number; y: number; w: number; h: number; up: boolean }[] = [];
		for (let i = 0; i < n; i++) {
			const edge = active.a + i * dt;
			const height = active.v(rule === 'left' ? edge : edge + dt / 2);
			const top = yy(height);
			out.push({
				x: xx(edge),
				y: Math.min(top, zero),
				w: Math.max(xx(edge + dt) - xx(edge) - 0.4, 0.6),
				h: Math.abs(top - zero),
				up: height >= 0
			});
		}
		return out;
	});

	const curve = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 200; i++) {
			const t = active.a + (span * i) / 200;
			d += `${i === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(active.v(t)).toFixed(2)}`;
		}
		return d;
	});
</script>

<figure class="riemann my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="速度 {active.vText} 在 {active.a} 到 {active.b} 之间被切成 {n} 段，每段按{rule ===
			'left'
				? '左端点'
				: '中点'}取高度画成矩形；矩形面积和 {num(sum, 4)}，真实面积 {num(want, 4)}"
		>
			<line x1={PAD.l} y1={zero} x2={W - PAD.r} y2={zero} class="axis" />
			{#each bars as bar (bar.x)}
				<rect
					x={bar.x}
					y={bar.y}
					width={bar.w}
					height={bar.h}
					class={['bar', { neg: !bar.up }]}
					opacity={n > 32 ? 0.55 : 0.4}
				/>
			{/each}
			<path d={curve} class="curve" />

			<text x={PAD.l - 4} y={PAD.t - 4} class="lab">{active.label}</text>
			<text x={PAD.l - 4} y={PAD.t + 9} class="lab faint">
				每段宽 dt = {num(dt, 4)} · 取{rule === 'left' ? '左端点' : '中点'}高度
			</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				t 轴 {num(active.a, 1)} … {num(active.b, 1)}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				纵轴 {num(lo, 2)} … {num(hi, 2)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				<span class="mono accent">{n}</span> 个矩形，每个宽
				<span class="mono">{num(dt, 4)}</span><br />
				面积和 <span class="mono">{num(sum)}</span>
			</p>
			<p class="line verdict">
				真值 <span class="mono">{num(want)}</span><br />
				<span class="faint">
					差 {num(gap)}（{gap < 0 ? '少了' : '多了'}）
				</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>n</span>
					<span>面积和</span>
					<span>误差</span>
				</div>
				{#each COUNTS as c (c)}
					{const s = $derived(riemann(active, c, rule))}
					<div class={['row', { now: c === n }]}>
						<span class="mono">{c}</span>
						<span class="mono">{num(s, 4)}</span>
						<span class="mono">{num(s - want, 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				{Number.isFinite(ratio)
					? `n 再翻一倍，误差大约变成现在的 1 ÷ ${num(ratio, 2)}。`
					: '误差已经小到这台机器量不出来了——再细的矩形只是在和浮点数较劲。'}
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			速度不是常量，所以「速度 × 时间」不能直接用；但把它切成 {n} 段、每段假装是常量，就能一段一段乘起来
		</li>
		<li>
			现在每段宽 dt = {num(dt, 4)}，面积和 = <span class="mono">{num(sum)}</span>；把 dt
			压小，矩形变薄变多， 和就往 <span class="mono">{num(want)}</span> 靠
		</li>
		<li class={Math.abs(gap) < 0.01 ? 'tone-good' : 'tone-wait'}>
			差 {num(gap)}：{Math.abs(gap) < 0.01
				? '已经贴到小数点后两位——这就是「面积等于路程」的样子'
				: `还有 ${num(Math.abs(gap))} 没补上，因为矩形不是曲线`}
		</li>
		<li class="dim">
			单位也顺带对上了：横轴是秒、纵轴是米每秒，矩形面积 = 米——面积在这里不是比喻，就是路程
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>切成 {n} 段（dt = {num(dt, 4)}）</span>
			<input
				type="range"
				min="0"
				max={COUNTS.length - 1}
				step="1"
				value={countIndex}
				aria-label="切成的段数"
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
		<button class={['ctrl side', { on: rule === 'left' }]} onclick={() => (rule = 'left')}>
			左端点
		</button>
		<button class={['ctrl side', { on: rule === 'mid' }]} onclick={() => (rule = 'mid')}>
			中点
		</button>
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.riemann {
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

	/* the approximation: a stack of constants standing in for a changing velocity */
	.bar {
		fill: var(--plot-blue);
		stroke: var(--plot-blue);
		stroke-width: 0.6;
	}

	.bar.neg {
		fill: var(--red);
		stroke: var(--red);
	}

	/* the truth */
	.curve {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 2;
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
