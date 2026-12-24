<script lang="ts">
	/**
	 * Chapter 10, first half: one hole, two curves, the same nudge.
	 *
	 * At a hole both the numerator and the denominator are 0, so neither fraction part can be evaluated
	 * there — but each of them *leaves* 0 at its own rate. This figure keeps that rate on screen: two
	 * stacked plots sharing one x-axis, the measured increment for a real nudge dx (the bar) sitting next
	 * to the increment its tangent predicts (the tick), and one amber guide showing that both triangles
	 * stand on exactly the same base dx. That shared base is the whole of L'Hôpital's rule: divide the two
	 * increments and dx cancels, leaving nothing but a ratio of two slopes.
	 *
	 * Everything is measured (`probe` in `#lib/hopital.ts`) so the reader can watch the measured ratio walk
	 * onto the slope ratio instead of being told it does.
	 */
	import { DX_STEPS, NUDGE_PRESETS, probe, type RatioPreset } from '#lib/hopital.ts';

	let { preset = NUDGE_PRESETS[0], caption = '' }: { preset?: RatioPreset; caption?: string } =
		$props();

	const LIST = NUDGE_PRESETS;
	/** rows of the little table, both sides of the hole */
	const TABLE_STEPS = [0.5, 0.1, 0.02, 0.005];

	// defaults are the row the article quotes: dx = 0.1 on sin(πx) ÷ (x² − 1) at x = 1
	const seed = () => ({ id: preset.id, mag: DX_STEPS.indexOf(0.1), sign: 1 });
	let fnId = $state(seed().id);
	let magIndex = $state(seed().mag);
	let sign = $state(seed().sign);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const magnitude = $derived(DX_STEPS[magIndex]);
	const dx = $derived(sign * magnitude);
	const p = $derived(probe(active, dx));
	const slopeNum = $derived(p.slopes ? p.slopes.num : NaN);
	const slopeDen = $derived(p.slopes ? p.slopes.den : NaN);
	const gap = $derived(
		p.ratioMeasured !== null && p.ratioSlopes !== null
			? Math.abs(p.ratioMeasured - p.ratioSlopes)
			: NaN
	);

	function pick(next: RatioPreset) {
		fnId = next.id;
	}

	function num(v: number | null | undefined, digits = 6): string {
		if (v === null || v === undefined || !Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/* --- the two stacked plots --------------------------------------------------------------- */
	const W = 340;
	const H = 288;
	const PAD = { l: 16, r: 12, t: 14, b: 24 };
	const GAP = 26;
	const TOP = { y0: PAD.t, y1: PAD.t + 100 };
	const BOT = { y0: PAD.t + 100 + GAP, y1: H - PAD.b };
	const span = $derived(active.span);

	/** x scale shared by both panels, so the amber guide is one straight line through them */
	const xx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - (active.at - span))) / (2 * span);

	/** each panel scales to its own curve, but always keeps 0 and the tangent inside view */
	function bounds(fn: (x: number) => number, linear: number) {
		let lo = Math.min(0, linear);
		let hi = Math.max(0, linear);
		for (let i = 0; i <= 120; i++) {
			const t = active.at - span + (2 * span * i) / 120;
			const v = fn(t);
			if (!Number.isFinite(v)) continue;
			lo = Math.min(lo, v);
			hi = Math.max(hi, v);
		}
		const pad = (hi - lo) * 0.14 || 1;
		return { lo: lo - pad, hi: hi + pad };
	}

	const numBox = $derived(bounds(active.num[0].f, p.numLinear));
	const denBox = $derived(bounds(active.den[0].f, p.denLinear));
	const ny = (v: number) =>
		TOP.y1 - ((TOP.y1 - TOP.y0) * (v - numBox.lo)) / (numBox.hi - numBox.lo);
	const gy = (v: number) =>
		BOT.y1 - ((BOT.y1 - BOT.y0) * (v - denBox.lo)) / (denBox.hi - denBox.lo);

	function path(fn: (x: number) => number, sy: (v: number) => number): string {
		let out = '';
		for (let i = 0; i <= 160; i++) {
			const t = active.at - span + (2 * span * i) / 160;
			const v = fn(t);
			if (!Number.isFinite(v)) continue;
			out += `${out === '' ? 'M' : 'L'}${xx(t).toFixed(2)},${sy(v).toFixed(2)}`;
		}
		return out;
	}

	const numCurve = $derived(path(active.num[0].f, ny));
	const denCurve = $derived(path(active.den[0].f, gy));
	/** the tangent at the hole, drawn across the whole window: this is what a slope *is* here */
	const numTangent = $derived(
		`M${xx(active.at - span).toFixed(2)},${ny(slopeNum * -span).toFixed(2)}L${xx(
			active.at + span
		).toFixed(2)},${ny(slopeNum * span).toFixed(2)}`
	);
	/** where the "shared base dx" caption sits, clamped so its own text never leaves the viewBox */
	const baseLabelX = $derived(
		Math.min(Math.max((xx(active.at) + xx(active.at + dx)) / 2, PAD.l + 58), W - PAD.r - 58)
	);

	const denTangent = $derived(
		`M${xx(active.at - span).toFixed(2)},${gy(slopeDen * -span).toFixed(2)}L${xx(
			active.at + span
		).toFixed(2)},${gy(slopeDen * span).toFixed(2)}`
	);
</script>

<figure class="hopnudge my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="分子 {active.num[0].text} 与分母 {active.den[0]
				.text} 在 {active.variable} = {active.atText} 处同时为 0。推 dx = {num(
				dx,
				3
			)} 时量到的比值 {num(p.ratioMeasured, 4)}，两条切线斜率之比 {num(p.ratioSlopes, 4)}"
		>
			<!-- a slope line leaves the window almost immediately, so each panel clips its own ink -->
			<defs>
				<clipPath id="hop-nudge-top">
					<rect x="0" y={TOP.y0 - 4} width={W} height={TOP.y1 - TOP.y0 + 8} />
				</clipPath>
				<clipPath id="hop-nudge-bottom">
					<rect x="0" y={BOT.y0 - 4} width={W} height={BOT.y1 - BOT.y0 + 8} />
				</clipPath>
			</defs>

			<!-- numerator panel -->
			<line x1={PAD.l} y1={ny(0)} x2={W - PAD.r} y2={ny(0)} class="axis" />
			<path d={numTangent} class="tangent" clip-path="url(#hop-nudge-top)" />
			<path d={numCurve} class="curve" />
			<circle cx={xx(active.at)} cy={ny(0)} r="3.4" class="hole" />

			<!-- measured increment vs what the tangent predicts -->
			<line
				x1={xx(active.at + dx)}
				y1={ny(0)}
				x2={xx(active.at + dx)}
				y2={ny(p.numInc)}
				class="bar"
			/>
			<circle cx={xx(active.at + dx)} cy={ny(p.numLinear)} r="3.2" class="pred" />
			<circle cx={xx(active.at + dx)} cy={ny(p.numInc)} r="3.2" class="dot" />

			<!-- denominator panel -->
			<line x1={PAD.l} y1={gy(0)} x2={W - PAD.r} y2={gy(0)} class="axis" />
			<path d={denTangent} class="tangent" clip-path="url(#hop-nudge-bottom)" />
			<path d={denCurve} class="curve-b" />
			<circle cx={xx(active.at)} cy={gy(0)} r="3.4" class="hole" />
			<line
				x1={xx(active.at + dx)}
				y1={gy(0)}
				x2={xx(active.at + dx)}
				y2={gy(p.denInc)}
				class="bar"
			/>
			<circle cx={xx(active.at + dx)} cy={gy(p.denLinear)} r="3.2" class="pred" />
			<circle cx={xx(active.at + dx)} cy={gy(p.denInc)} r="3.2" class="dot-b" />

			<!-- the base both triangles stand on: one line through both panels -->
			<line x1={xx(active.at)} y1={TOP.y0} x2={xx(active.at)} y2={BOT.y1} class="wall" />
			<line
				x1={xx(active.at)}
				y1={BOT.y1 + 7}
				x2={xx(active.at + dx)}
				y2={BOT.y1 + 7}
				class="base"
			/>

			<text x={PAD.l + 2} y={TOP.y0 + 3} class="lab">
				分子 {active.num[0].text}
			</text>
			<text x={W - PAD.r} y={TOP.y0 + 3} class="lab faint" text-anchor="end">
				切线斜率 {num(slopeNum, 4)}
			</text>
			<text x={PAD.l + 2} y={BOT.y0 - 8} class="lab">
				分母 {active.den[0].text}
			</text>
			<text x={W - PAD.r} y={BOT.y0 - 8} class="lab faint" text-anchor="end">
				切线斜率 {num(slopeDen, 4)}
			</text>
			<!-- keep the caption off both edges, however small or negative the nudge is -->
			<text x={baseLabelX} y={BOT.y1 + 20} class="lab amber" text-anchor="middle">
				同一条底边 dx = {num(dx, 3)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				此刻 <span class="mono">dx = {num(dx, 4)}</span><br />
				分子离开 0：<span class="mono accent">{num(p.numInc)}</span>
				<span class="faint">（切线说 {num(p.numLinear)}）</span><br />
				分母离开 0：<span class="mono accent">{num(p.denInc)}</span>
				<span class="faint">（切线说 {num(p.denLinear)}）</span>
			</p>
			<p class="line verdict">
				量到的比 <span class="mono">{num(p.ratioMeasured, 6)}</span> · 斜率之比
				<span class="mono">{num(p.ratioSlopes, 6)}</span><br />
				<span class="faint">还差 {num(gap)}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>|dx|</span>
					<span>从右推</span>
					<span>从左推</span>
				</div>
				{#each TABLE_STEPS as m (m)}
					{const r = $derived(probe(active, m))}
					{const l = $derived(probe(active, -m))}
					<div class={['row', { now: m === magnitude }]}>
						<span class="mono">{num(m, 3)}</span>
						<span class="mono">{num(r.ratioMeasured, 6)}</span>
						<span class="mono">{num(l.ratioMeasured, 6)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				两列一起走向同一个数，而那个数就是右上角的斜率之比——分子分母各带着一个 dx，除一除就没了。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			在 {active.variable} = {active.atText} 上，{active.num[0].text} 与 {active.den[0].text} 都等于 0
			—— 原式的比值在这一点是 0 ÷ 0，图上留下一个洞
		</li>
		<li>
			推 dx = {num(dx, 3)}：分子实到 {num(p.numInc)}、切线预测 {num(p.numLinear)}；分母实到
			{num(p.denInc)}、切线预测 {num(p.denLinear)}——dx 越小，圆点越贴住方块
		</li>
		<li class="tone-good">
			分子 = {num(slopeNum, 4)} · dx，分母 = {num(slopeDen, 4)} · dx：同一个 dx 一约，剩下
			{num(p.ratioSlopes, 6)}；此刻量到的比值差 {num(gap)}
		</li>
		<li class="dim">
			洛必达做的不是「把 {active.variable} = {active.atText} 代进去」，而是问两件事：它们在洞上各自以多快的速度离开
			0
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>|dx| = {num(magnitude, 3)}</span>
			<input
				type="range"
				min="0"
				max={DX_STEPS.length - 1}
				step="1"
				value={magIndex}
				aria-label="那一推的大小 dx"
				oninput={(e) => (magIndex = Number(e.currentTarget.value))}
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
				{item.ratio}
			</button>
		{/each}
		<button class={['ctrl side', { on: sign < 0 }]} onclick={() => (sign = -1)}>从左边推</button>
		<button class={['ctrl side', { on: sign > 0 }]} onclick={() => (sign = 1)}>从右边推</button>
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.hopnudge {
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

	.curve {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.curve-b {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
	}

	/* the tangent at the hole — a slope, drawn as the line the curve looks like up close */
	.tangent {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.1;
		stroke-dasharray: 4 3;
	}

	.hole {
		fill: var(--bg-panel);
		stroke: var(--fg-muted);
		stroke-width: 1.6;
	}

	/* the nudge, spanning both panels */
	.wall {
		stroke: var(--plot-amber);
		stroke-width: 1.2;
		stroke-dasharray: 3 2;
	}

	.bar {
		stroke: var(--plot-amber);
		stroke-width: 3;
		opacity: 0.75;
	}

	.base {
		stroke: var(--plot-amber);
		stroke-width: 2;
	}

	.pred {
		fill: none;
		stroke: var(--fg-muted);
		stroke-width: 1.4;
	}

	.dot,
	.dot-b {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.dot-b {
		fill: var(--accent);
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
