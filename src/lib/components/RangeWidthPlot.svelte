<script lang="ts">
	/**
	 * Chapter 9's main figure: how wide the outputs spread, plotted against how wide the window is.
	 *
	 * The (ε, δ) definition is usually drawn as a rectangle around a point on a graph, which hides the
	 * one thing the source actually argues: look at *all* the heights a window produces and ask whether
	 * that pile can be squeezed as thin as you like. This plot is exactly that question — x is the
	 * window δ, y is the measured spread W(δ), both on log axes so "shrinks in proportion" is a straight
	 * line of slope 1. Two curves fall (the fillable holes, W = 12δ and ≈ (2÷3)δ), one sits perfectly
	 * flat at 1 (the jump: chapter 2's corner measured from a new side), and one climbs (1 ÷ x + x,
	 * whose window has no top height at all). Only the falling ones are allowed to write lim.
	 *
	 * Nothing here needs a guessed limit, which is why it can veto one: if W refuses to drop below 2ε,
	 * no band of half-width ε can ever hold the window's outputs, whoever the candidate L is.
	 */
	import {
		DELTA_STEPS,
		EPS_RULER,
		RANGE_PRESETS,
		maxDeltaForWidth,
		spread,
		widthRatio,
		type RangePreset
	} from '#lib/ranges.ts';

	let { preset = RANGE_PRESETS[0], caption = '' }: { preset?: RangePreset; caption?: string } =
		$props();

	const LIST = RANGE_PRESETS;

	const seed = () => ({ id: preset.id, d: DELTA_STEPS.indexOf(0.05), eps: EPS_RULER.indexOf(0.2) });
	let fnId = $state(seed().id);
	let deltaIndex = $state(seed().d);
	let epsIndex = $state(seed().eps);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const delta = $derived(DELTA_STEPS[deltaIndex]);
	const epsilon = $derived(EPS_RULER[epsIndex]);
	const budget = $derived(2 * epsilon);
	const here = $derived(spread(active, delta));
	const room = $derived(maxDeltaForWidth(active, epsilon));
	// halving the window is the sharpest single question to ask a curve
	const ratio = $derived(widthRatio(active, delta));
	const tightest = $derived(spread(active, DELTA_STEPS[DELTA_STEPS.length - 1]));
	/** the same yardstick as the win condition: how does W compare with the demanded width 2ε */
	const barPct = $derived(Math.min(here.width / budget, 1.6) * 62.5);

	function pick(next: RangePreset) {
		fnId = next.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return v > 0 ? '无界' : '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/* --- log-log stage ---------------------------------------------------------------------- */
	const W = 340;
	const H = 250;
	const PAD = { l: 40, r: 12, t: 18, b: 34 };
	// the decades both axes cover: δ from 5e-4 to 0.6, W from 1e-3 to 30 (the plot's own honest frame)
	const D_MIN = 5e-4;
	const D_MAX = 0.6;
	const V_MIN = 1e-3;
	const V_MAX = 30;
	const lx = (v: number) =>
		PAD.l +
		((W - PAD.l - PAD.r) * (Math.log10(v) - Math.log10(D_MIN))) /
			(Math.log10(D_MAX) - Math.log10(D_MIN));
	const ly = (v: number) =>
		H -
		PAD.b -
		((H - PAD.t - PAD.b) * (Math.log10(Math.min(Math.max(v, V_MIN), V_MAX)) - Math.log10(V_MIN))) /
			(Math.log10(V_MAX) - Math.log10(V_MIN));

	const DECADES_D = [0.5, 0.05, 0.005];
	const DECADES_V = [10, 1, 0.1, 0.01];

	/** one log-spaced polyline per preset; the picked one is drawn bold and blue */
	function curveFor(p: RangePreset): string {
		let d = '';
		for (let i = 0; i <= 60; i++) {
			const ex = Math.log10(D_MIN) + ((Math.log10(D_MAX) - Math.log10(D_MIN)) * i) / 60;
			const step = 10 ** ex;
			if (step > p.deltaMax || step < D_MIN) continue;
			const v = spread(p, step).width;
			if (!Number.isFinite(v) || v <= 0) continue;
			d += `${d === '' ? 'M' : 'L'}${lx(step).toFixed(2)},${ly(v).toFixed(2)}`;
		}
		return d;
	}
	const paths = $derived(
		LIST.map((p) => ({ id: p.id, d: curveFor(p), edgesOnly: p.edgesOnly === true }))
	);
</script>

<figure class="rangeplot my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="宽度曲线图：横轴是窗口 δ（对数，{num(D_MIN, 4)} 到 {num(
				D_MAX,
				2
			)}），纵轴是窗口里所有输出张开的宽度 W（对数）。{active.name} 在 δ = {num(
				delta,
				4
			)} 处张开 {num(here.width, 6)}；容得下的标准是 W ≤ 2ε = {num(budget, 4)}，{room === 0
				? '这条曲线永远压不下去'
				: `最宽的赢法是 δ ≈ ${num(room, 6)}`}。"
		>
			<defs>
				<clipPath id="range-clip">
					<rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
				</clipPath>
			</defs>

			<!-- the ruler: a demanded band is 2ε wide, and a curve has to end up under it -->
			{#each DECADES_V as v (v)}
				<line x1={PAD.l} y1={ly(v)} x2={W - PAD.r} y2={ly(v)} class="grid" />
				<text x={PAD.l - 4} y={ly(v) + 3} class="tick" text-anchor="end">
					{v >= 1 ? v.toFixed(0) : v.toFixed(2)}
				</text>
			{/each}
			{#each DECADES_D as d (d)}
				<line x1={lx(d)} y1={PAD.t} x2={lx(d)} y2={H - PAD.b} class="grid" />
				<text x={lx(d)} y={H - PAD.b + 12} class="tick" text-anchor="middle">
					δ {d}
				</text>
			{/each}

			<g clip-path="url(#range-clip)">
				{#each paths as p (p.id)}
					<path
						d={p.d}
						class="width"
						class:off={p.id !== fnId}
						class:loose={p.edgesOnly}
						class:bold={p.id === fnId}
					/>
				{/each}
			</g>

			<!-- what the opponent demands, in the same units as the plot -->
			<line x1={PAD.l} y1={ly(budget)} x2={W - PAD.r} y2={ly(budget)} class="budget" />
			<text x={W - PAD.r} y={ly(budget) - 4} class="lab budget-lab" text-anchor="end">
				2ε = {num(budget, 4)}
			</text>

			<!-- where we are standing -->
			<line x1={lx(delta)} y1={PAD.t} x2={lx(delta)} y2={H - PAD.b} class="wall" />
			{#if Number.isFinite(here.width) && here.width > 0}
				<circle cx={lx(delta)} cy={ly(here.width)} r="3.8" class="dot" />
			{/if}

			<text x={PAD.l + 2} y={PAD.t - 6} class="lab"> W(δ)：窗口里输出的张开宽度 </text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				只有往下走的曲线才配写 lim · 灰线是另外三条
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				<span class="tag">窗口</span> <span class="mono">δ = {num(delta, 4)}</span> ⇒ 输出横跨
				<span class="mono accent-text">{num(here.min, 6)} … {num(here.max, 6)}</span>
			</p>
			<p class="line">
				<span class="tag">张开</span> <span class="mono">W = {num(here.width, 6)}</span>
				{#if active.edgesOnly}（只量了两个端点：窗口内部根本没有最大高度）{/if}
			</p>
			<div class="gauge">
				<div class="track">
					<i class="need" style="left: 62.5%"></i>
					<b class="fill" class:bad={here.width > budget} style="width: {barPct.toFixed(1)}%"></b>
				</div>
				<p class="verdict {room === 0 ? 'tone-junk' : 'tone-good'}">
					{room === 0
						? `压不下去：连 δ = ${num(DELTA_STEPS[DELTA_STEPS.length - 1], 4)} 都还有 W = ${num(tightest.width, 4)}`
						: room >= active.deltaMax
							? `ε = ${num(epsilon, 4)} 相当宽松：图上给得出的窗口全都容得下`
							: `要 W ≤ 2ε = ${num(budget, 4)}，最宽的赢法是 δ ≈ ${num(room, 6)}`}
				</p>
			</div>
			<p class="hint">
				把窗口折一半：宽度变成原来的 <span class="mono">{num(ratio, 3)}×</span> ——
				{ratio > 1.5
					? '跟着窗口一起缩，要多小有多小'
					: ratio > 0.9
						? '一动不动：这个洞两边的输出永远隔着这么远'
						: '反而更开：窗口里越窄越没有顶'}
			</p>
			<p class="hint faint">
				{active.behaves}。曲线只画到 δ = {num(D_MIN, 4)}：再往下就是第 8
				章说的那道浮点地板，量到的不是函数。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			横轴是窗口的一半 δ（对数），纵轴是把 |x − a| ≤ δ 里所有输出摊开的宽度
			W——定义问的就是这条线会不会掉到 0
		</li>
		<li>
			{active.name}：{active.behaves}；δ = {num(delta, 4)} 时 W = {num(here.width, 6)}
		</li>
		<li class={room === 0 ? 'tone-junk' : 'tone-good'}>
			{room === 0
				? `对方要 2ε = ${num(budget, 4)}：这条曲线在任何窗口里都不肯低于它，所以「有极限」这句话直接被否掉`
				: room >= active.deltaMax
					? `对方要的 2ε = ${num(budget, 4)} 比整段图还宽，直接过关——真正的考验是他往更小里出`
					: `对方要 2ε = ${num(budget, 4)}：把窗口收到 δ ≈ ${num(room, 6)} 就容得下，而且这个 ε 再小也照样有解`}
		</li>
		<li class="dim">
			注意这条判据里没有出现 L —— 宽度是一个候选极限都逃不掉的必要条件：它不肯缩，就轮不到谈高度
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>δ = {num(delta, 4)}</span>
			<input
				type="range"
				min="0"
				max={DELTA_STEPS.length - 1}
				step="1"
				value={deltaIndex}
				aria-label="窗口的一半 delta"
				oninput={(e) => (deltaIndex = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>ε = {num(epsilon, 4)}（带宽 2ε）</span>
			<input
				type="range"
				min="0"
				max={EPS_RULER.length - 1}
				step="1"
				value={epsIndex}
				aria-label="对方要求的容差 epsilon"
				oninput={(e) => (epsIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as p (p.id)}
			<button class="ctrl" class:on={p.id === fnId} onclick={() => pick(p)} title={p.note}>
				{p.name}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.rangeplot {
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

	.grid {
		stroke: color-mix(in oklab, var(--fg) 12%, transparent);
		stroke-width: 1;
	}

	.width {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2.2;
	}

	.width.off {
		stroke: color-mix(in oklab, var(--fg) 32%, transparent);
		stroke-width: 1.4;
	}

	.width.loose {
		stroke-dasharray: 5 3;
	}

	.width.bold {
		stroke: var(--plot-blue);
	}

	.budget {
		stroke: var(--accent);
		stroke-width: 1.4;
		stroke-dasharray: 5 3;
	}

	.budget-lab {
		fill: var(--accent);
	}

	.wall {
		stroke: var(--plot-amber);
		stroke-width: 1.4;
	}

	.dot {
		fill: var(--bg-panel);
		stroke: var(--plot-amber);
		stroke-width: 2.2;
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 10.5px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.tick {
		fill: var(--fg-faint);
		font-family: var(--font-mono);
		font-size: 9.5px;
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
		line-height: 1.6;
		color: var(--fg-muted);
		overflow-wrap: anywhere;
	}

	.mono {
		font-family: var(--font-mono);
	}

	.accent-text {
		color: var(--plot-blue);
	}

	.tag {
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.gauge {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		margin-top: 0.15rem;
	}

	.track {
		position: relative;
		height: 0.75rem;
		border-radius: 0.2rem;
		background: color-mix(in oklab, var(--fg) 8%, transparent);
	}

	/* the bar has to end left of this mark, which is exactly where W equals the demanded 2ε */
	.need {
		position: absolute;
		top: -3px;
		bottom: -3px;
		width: 2px;
		background: var(--accent);
	}

	.fill {
		position: absolute;
		top: 2px;
		bottom: 2px;
		left: 0;
		border-radius: 0.15rem;
		background: color-mix(in oklab, var(--plot-blue) 60%, transparent);
	}

	.fill.bad {
		background: color-mix(in oklab, var(--red) 70%, transparent);
	}

	.verdict {
		margin: 0;
		font-size: 0.76rem;
		line-height: 1.55;
	}

	.tone-good {
		color: var(--accent);
	}

	.tone-junk {
		color: var(--red);
	}

	.hint {
		margin: 0;
		font-size: 0.72rem;
		line-height: 1.6;
		color: var(--fg-muted);
	}

	.hint.faint {
		color: var(--fg-faint);
		fill: var(--fg-faint);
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
