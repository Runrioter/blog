<script lang="ts">
	/**
	 * Chapter 5 of the calculus series, second half: the chain rule as a nudge handed
	 * down three number lines.
	 *
	 * f(x) = g(h(x)) is read as a machine train — line 1 holds x, line 2 holds h(x), line 3
	 * holds g(h(x)). Nudge line 1 by dx and each line receives a nudge of its own; the whole
	 * point is that the *ratios* multiply exactly (`#lib/compound.ts` builds both sides so the
	 * identity is visible, not asserted): Δf ÷ dx = (Δh ÷ dx) · (Δf ÷ Δh). The right panel makes
	 * that concrete — a hollow ring marks the product of the two sensitivities and it lands on
	 * the measured total every time.
	 *
	 * Swapping inner and outer (`sin(x²)` vs `(sin x)²`) is the other half of the lesson: same
	 * two functions, different order, different derivative — which is exactly what "外层导数仍然
	 * 吃没被改过的内层" is protecting.
	 */
	import { NUDGE_STEPS, chainPairs, chainProbe, type ChainPair } from '#lib/compound.ts';

	let {
		pair = chainPairs[0],
		x = 1,
		caption = ''
	}: { pair?: ChainPair; x?: number; caption?: string } = $props();

	const PAIRS = chainPairs;
	/** The input window the three lines are scaled to. */
	const LO = -1.5;
	const HI = 2.4;

	/** Opening state, seeded through a closure (a bare prop read into `$state(...)` only
	 *  captures its first value — Svelte warns about that). */
	const seed = () => ({
		at: Math.min(HI, Math.max(LO, x)),
		step: NUDGE_STEPS.indexOf(0.01),
		id: pair.id
	});
	let at = $state(seed().at);
	let stepIndex = $state(seed().step);
	let pairId = $state(seed().id);

	const active = $derived(PAIRS.find((p) => p.id === pairId) ?? PAIRS[0]);
	const dX = $derived(NUDGE_STEPS[stepIndex]);
	const probe = $derived(chainProbe(active.inner, active.outer, at, dX));

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6).replace('-', '−');
	}

	function pick(next: ChainPair) {
		pairId = next.id;
		at = Math.min(HI, Math.max(LO, next.x)); // each composition has its teaching input
	}

	/* --- left panel: three number lines ----------------------------------- */
	const W = 320;
	const H = 244;
	const PAD = { l: 16, r: 16, t: 16, b: 22 };
	const ROW = 74;

	/** Each line gets its own fixed ruler, measured over the input window above and printed. */
	function extent(fn: (v: number) => number): [number, number] {
		let lo = Infinity;
		let hi = -Infinity;
		for (let i = 0; i <= 120; i += 1) {
			const v = fn(LO + ((HI - LO) * i) / 120);
			lo = Math.min(lo, v);
			hi = Math.max(hi, v);
		}
		const pad = Math.max((hi - lo) * 0.08, 0.05);
		return [lo - pad, hi + pad];
	}

	const win1 = $derived(extent((v) => v));
	const win2 = $derived(extent(active.inner.f));
	const win3 = $derived(extent((v) => active.outer.f(active.inner.f(v))));

	const spanX = W - PAD.l - PAD.r;
	/** Project a value onto one line's ruler. */
	const px = (v: number, win: [number, number]) =>
		PAD.l + (spanX * (v - win[0])) / (win[1] - win[0]);

	const lines = $derived([
		{
			id: 'in',
			label: '第 1 条：x（输入）',
			win: win1,
			before: probe.x,
			after: probe.x + probe.dx,
			change: probe.dx,
			note: `推 dx = ${trim(probe.dx)}`
		},
		{
			id: 'mid',
			label: `第 2 条：h = ${active.inner.name}`,
			win: win2,
			before: probe.midValue,
			after: probe.midValue + probe.midChange,
			change: probe.midChange,
			note: `动了 Δh = ${num(probe.midChange, 6)}`
		},
		{
			id: 'out',
			label: `第 3 条：f = ${active.name}`,
			win: win3,
			before: probe.outValue,
			after: probe.outValue + probe.outChange,
			change: probe.outChange,
			note: `动了 Δf = ${num(probe.outChange, 6)}`
		}
	]);

	/* --- right panel: sensitivity gauges ---------------------------------- */
	const G = { w: 300, h: 244, l: 12, r: 14, t: 26, b: 24 };
	/** Shared ruler for all three gauges, wide enough for the current numbers and printed. */
	const gmax = $derived(
		Math.max(
			1.2,
			Math.abs(probe.midRatio),
			Math.abs(probe.outerRatio),
			Math.abs(probe.totalRatio),
			Math.abs(probe.innerLimit),
			Math.abs(probe.outerLimit),
			Math.abs(probe.limit)
		) * 1.15
	);
	const gx = (v: number) => G.l + ((G.w - G.l - G.r) / 2) * (1 + v / gmax);

	const gauges = $derived([
		{
			id: 'g1',
			label: '敏感度₁ ＝ Δh ÷ dx',
			value: probe.midRatio,
			limit: probe.innerLimit,
			limitLabel: `${active.inner.dName}`
		},
		{
			id: 'g2',
			label: '敏感度₂ ＝ Δf ÷ Δh',
			value: probe.outerRatio,
			limit: probe.outerLimit,
			limitLabel: `外层导数，吃 h = ${num(probe.midValue, 3)}`
		},
		{
			id: 'g3',
			label: '整条链 ＝ Δf ÷ dx',
			value: probe.totalRatio,
			limit: probe.limit,
			limitLabel: '两者相乘的极限'
		}
	]);
</script>

<figure class="chainlines my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="三条数轴：x = {num(probe.x, 3)}，h = {active.inner.name} = {num(
				probe.midValue,
				3
			)}，f = {active.name} = {num(probe.outValue, 3)}；把 x 推 dx = {trim(probe.dx)}，中间动 {num(
				probe.midChange,
				4
			)}，底下动 {num(probe.outChange, 4)}"
		>
			{#each lines as line, i (line.id)}
				{const y = $derived(PAD.t + 26 + i * ROW)}
				<text x={PAD.l} y={y - 20} class="lab">
					{line.label}｜{num(line.before, 4)} → {num(line.after, 4)}
				</text>
				<line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} class="axis" />
				<text x={PAD.l} y={y + 13} class="lab faint">{num(line.win[0], 2)}</text>
				<text x={W - PAD.r} y={y + 13} class="lab faint" text-anchor="end">
					{num(line.win[1], 2)}
				</text>
				<!-- the nudge itself, thick enough to see even when it is tiny -->
				<line
					x1={px(line.before, line.win)}
					y1={y}
					x2={px(line.after, line.win)}
					y2={y}
					class="nudge"
				/>
				<circle cx={px(line.before, line.win)} cy={y} r="3.4" class="dot" />
				<circle cx={px(line.after, line.win)} cy={y} r="3.4" class="dot after" />
				<!-- a right-hand column: notes that chase their marker run off the panel -->
				<text x={W - PAD.r} y={y - 9} class="lab accent" text-anchor="end">
					{line.note}
				</text>
			{/each}
			<text x={PAD.l} y={H - 5} class="lab faint">
				每条轴的刻度是自己那把尺（两端数字就是它的范围）
			</text>
		</svg>

		<svg
			viewBox="0 0 {G.w} {G.h}"
			class="block h-auto w-full"
			role="img"
			aria-label="三根敏感度量尺：Δh÷dx = {num(probe.midRatio, 4)}，Δf÷Δh = {num(
				probe.outerRatio,
				4
			)}，整条链 Δf÷dx = {num(probe.totalRatio, 4)}，而空心圈（两者相乘）正好落在同一个位置"
		>
			<text x={G.l} y={14} class="lab">
				敏感度量尺（同一把尺 ±{num(gmax, 2)}）
			</text>
			{#each gauges as gauge, i (gauge.id)}
				{const y = $derived(G.t + 26 + i * 70)}
				<text x={G.l} y={y - 18} class="lab">{gauge.label}</text>
				<line x1={gx(0)} y1={y - 10} x2={gx(0)} y2={y + 10} class="zero" />
				<line x1={G.l} y1={y} x2={G.w - G.r} y2={y} class="axis" />
				<line x1={gx(0)} y1={y} x2={gx(gauge.value)} y2={y} class="bar" />
				<!-- where the ratio lands once dx → 0 -->
				<line x1={gx(gauge.limit)} y1={y - 9} x2={gx(gauge.limit)} y2={y + 9} class="target" />
				{#if gauge.id === 'g3'}
					<!-- the product of the two factors above: identical to the measured bar, by identity -->
					<circle cx={gx(probe.productOfRatios)} cy={y} r="5" class="ring" />
				{/if}
				<text
					x={gauge.value >= 0 ? gx(gauge.value) + 6 : gx(gauge.value) - 6}
					y={y - 6}
					class="lab accent"
					text-anchor={gx(gauge.value) > G.w - 74 ? 'end' : 'start'}
				>
					{num(gauge.value, 4)}
				</text>
				<text x={G.l} y={y + 20} class="lab faint">
					趋近 {gauge.limitLabel} = {num(gauge.limit, 4)}
				</text>
			{/each}
		</svg>
	</div>

	<ol class="statements my-3">
		<li>
			x = {num(probe.x, 3)} 推到 {num(probe.x + probe.dx, 3)} ⇒ 中间那条数轴从 {num(
				probe.midValue,
				4
			)} 动到 {num(probe.midValue + probe.midChange, 4)}
		</li>
		<li>
			敏感度₁ = Δh ÷ dx = {num(probe.midRatio, 4)} → 趋近值 {active.inner.dName} =
			{num(probe.innerLimit, 4)}
		</li>
		<li>
			敏感度₂ = Δf ÷ Δh = {num(probe.outerRatio, 4)} → 趋近值 {num(
				probe.outerLimit,
				4
			)}（外层导数吃的还是没被改过的 h）
		</li>
		<li class="tone-good">
			整条链 Δf ÷ dx = {num(probe.totalRatio, 4)} ＝ {num(probe.midRatio, 4)} × {num(
				probe.outerRatio,
				4
			)} → 趋近值 {num(probe.limit, 4)} ⇒ {active.note}
		</li>
		<li class="tone-junk">
			Δh 在分子分母各出现一次就约掉了 —— 「dh 相消」不是记号戏法，而是这一推真的被传了下去。
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>x = {num(at, 3)}</span>
			<input
				type="range"
				min={LO}
				max={HI}
				step="0.01"
				value={at}
				aria-label="当前输入 x"
				oninput={(e) => (at = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>dx = {trim(dX)}</span>
			<input
				type="range"
				min="0"
				max={NUDGE_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="推一下的大小 dx"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each PAIRS as p (p.id)}
			<button class={['ctrl', { on: p.id === pairId }]} onclick={() => pick(p)}>{p.name}</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.chainlines {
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

	.zero {
		stroke: var(--fg-muted);
		stroke-width: 1.2;
	}

	.nudge,
	.bar {
		stroke: var(--accent);
		stroke-width: 4;
		stroke-linecap: butt;
	}

	.target {
		stroke: var(--link);
		stroke-width: 1.6;
		stroke-dasharray: 3 2;
	}

	.ring {
		fill: none;
		stroke: var(--red);
		stroke-width: 1.6;
	}

	.dot {
		fill: var(--fg-muted);
	}

	.dot.after {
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

	.lab.accent {
		fill: var(--accent);
	}

	.lab.faint {
		fill: var(--fg-faint);
	}

	.statements {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		line-height: 1.55;
		color: var(--fg-muted);
		padding-left: 1.1rem;
	}

	.tone-good {
		color: var(--accent);
	}

	.tone-junk {
		color: var(--red);
	}

	.controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0.4rem 1rem;
	}

	.slider {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		font-family: var(--font-mono);
		font-size: 0.78rem;
		color: var(--fg-muted);
	}

	input[type='range'] {
		accent-color: var(--accent);
		width: 100%;
	}

	.ctrl {
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
		border: 1px solid var(--border);
		border-radius: 0.3rem;
		padding: 0.2rem 0.5rem;
		background: transparent;
		cursor: pointer;
	}

	.ctrl:hover {
		color: var(--fg);
		border-color: var(--accent);
	}

	.ctrl.on {
		color: var(--fg);
		border-color: var(--accent);
		background: var(--code-bg);
	}
</style>
