<script lang="ts">
	/**
	 * Chapter 5 of the calculus series, first half: why the derivative of a product has
	 * two terms.
	 *
	 * f(x) = g(x)·h(x) is read as a rectangle whose sides are functions — so both sides move
	 * when x is nudged, and the gained area comes in three pieces: the strip from the right
	 * side moving (「左 d 右」), the strip from the left side moving (「右 d 左」), and the little
	 * corner where they meet. `#lib/compound.ts` splits Δ exactly into those three, so the
	 * corner is a real area on screen whose share of the total dies with dx — chapter 3's rule
	 * again, now explaining why no third term survives the limit.
	 */
	import { NUDGE_STEPS, productPairs, productProbe, type PairPreset } from '#lib/compound.ts';

	let { pair = productPairs[0], caption = '' }: { pair?: PairPreset; caption?: string } = $props();

	const PAIRS = productPairs;

	/** Opening state, seeded through a closure (a bare prop read into `$state(...)` only
	 *  captures its first value — Svelte warns about that). */
	const seed = () => ({ at: pair.x, step: NUDGE_STEPS.indexOf(0.01), id: pair.id });
	let at = $state(seed().at);
	let stepIndex = $state(seed().step);
	let pairId = $state(seed().id);

	const active = $derived(PAIRS.find((p) => p.id === pairId) ?? PAIRS[0]);
	const dX = $derived(NUDGE_STEPS[stepIndex]);
	const probe = $derived(productProbe(active.left, active.right, at, dX));

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function signed(v: number, digits = 6): string {
		const t = num(Math.abs(v), digits);
		return v < 0 ? `−${t}` : `+${t}`;
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6).replace('-', '−');
	}

	function pick(next: PairPreset) {
		pairId = next.id;
		at = next.x; // each pair has an x where both sides are clearly moving
	}

	/* --- geometry ---------------------------------------------------------- */
	const W = 290;
	const H = 240;
	const PAD = { l: 34, r: 16, t: 18, b: 30 };

	/** The nudged side lengths: each strip is the gap between a size and its nudged twin. */
	const afterW = $derived(active.left.f(at + probe.dx));
	const afterH = $derived(active.right.f(at + probe.dx));

	/** One shared ruler for both axes (auto-zoomed to the current sizes), so the picture stays a
	 *  true rectangle instead of a dot in the corner when x² would otherwise dominate. */
	const room = $derived(Math.max(afterW, afterH, 0.6) * 1.2);
	const unit = $derived(Math.min((W - PAD.l - PAD.r) / room, (H - PAD.t - PAD.b) / room));
	const ax = (v: number) => PAD.l + v * unit;
	const ay = (v: number) => H - PAD.b - v * unit;

	/** Rectangle spanning both given sizes on each axis — so a shrinking side still draws the
	 *  piece it took away (the fill goes dashed red for that). */
	function area(xa: number, xb: number, ya: number, yb: number): string {
		const x0 = Math.min(xa, xb);
		const x1 = Math.max(xa, xb);
		const y0 = Math.min(ya, yb);
		const y1 = Math.max(ya, yb);
		return `M${ax(x0)},${ay(y1)} L${ax(x1)},${ay(y1)} L${ax(x1)},${ay(y0)} L${ax(x0)},${ay(y0)} Z`;
	}
</script>

<figure class="productrect my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="矩形：宽为 {active.left.name} = {num(probe.leftValue, 3)}，高为 {active.right
				.name} = {num(probe.rightValue, 3)}；推 dx 后多出两条边（顶上与右边）和中间一个小角"
		>
			<line x1={ax(0)} y1={ay(0)} x2={W - PAD.r + 6} y2={ay(0)} class="axis" />
			<line x1={ax(0)} y1={ay(0)} x2={ax(0)} y2={PAD.t - 8} class="axis" />

			<path d={area(0, probe.leftValue, 0, probe.rightValue)} class="base" />
			<!-- 左 d 右 — the band the height's move paints along the top edge -->
			<path
				d={area(0, probe.leftValue, probe.rightValue, afterH)}
				class={probe.leftDRight >= 0 ? 'gain' : 'loss'}
			/>
			<!-- 右 d 左 — the band the width's move paints along the right edge -->
			<path
				d={area(probe.leftValue, afterW, 0, probe.rightValue)}
				class={probe.rightDLeft >= 0 ? 'gain2' : 'loss'}
			/>
			<!-- the corner: the area both moves together are responsible for -->
			<path d={area(probe.leftValue, afterW, probe.rightValue, afterH)} class="corner" />
			<!-- the nudged outline, so the two strips read as one new rectangle -->
			<path d={area(0, afterW, 0, afterH)} class="after" />

			<!-- left-aligned at the origin: a short side would push a centred label off-canvas -->
			<text x={ax(0) + 4} y={H - PAD.b + 15} class="lab">
				宽 {active.left.name} = {num(probe.leftValue, 4)}
			</text>
			<!-- inside the original rectangle: a label above its top edge would sit on the band it names -->
			<text x={ax(0) + 4} y={ay(Math.min(probe.rightValue, afterH)) + 16} class="lab">
				高 {active.right.name} = {num(probe.rightValue, 4)}
			</text>

			<!-- the corner is a few pixels wide; name it from the free corner of the panel -->
			<line
				x1={W - PAD.r - 2}
				y1={PAD.t + 2}
				x2={ax(Math.max(probe.leftValue, afterW))}
				y2={ay(Math.max(probe.rightValue, afterH))}
				class="leader"
			/>
			<text x={W - PAD.r - 2} y={PAD.t + 2} class="lab corner-lab" text-anchor="end">
				角 = d g · d h（那块红）
			</text>
			<!-- the two strips keep their ledger colours; naming them here would only smear ink -->
			<text x={W - PAD.r} y={H - 6} class="lab faint" text-anchor="end">
				两轴同一把尺（随当前值缩放）
			</text>
		</svg>

		<ul class="ledger">
			<li>
				<span class="key key-height"></span>左 d 右（高在长）· {active.left.name} × d({active.right
					.name}) =
				<strong>{num(probe.leftDRight, 6)}</strong>
			</li>
			<li>
				<span class="key key-width"></span>右 d 左（宽在长）· {active.right.name} × d({active.left
					.name}) =
				<strong>{num(probe.rightDLeft, 6)}</strong>
			</li>
			<li>
				<span class="key corner-key"></span>那个角 · d g × d h =
				<strong>{num(probe.corner, 8)}</strong>
				<small>占 Δ 的 {num(probe.junkShare, 3)}%</small>
			</li>
			<li class="sum">
				三块相加 ＝ 真实变化 Δ = <strong>{num(probe.total, 6)}</strong>
				<small>恒等式，不是近似</small>
			</li>
			<li class="hint">
				两条边各自动了多少：d g = {signed(probe.leftChange)}，d h = {signed(probe.rightChange)}
			</li>
		</ul>
	</div>

	<ol class="statements my-3">
		<li>
			左边 g = {active.left.name} = {num(probe.leftValue, 4)}（导数 {active.left.dName} =
			{num(active.left.d(at), 4)}）｜右边 h = {active.right.name} = {num(probe.rightValue, 4)}（导数
			{active.right.dName} = {num(active.right.d(at), 4)}）
		</li>
		<li>
			推一下 dx = {trim(dX)}：顶上那条 {num(probe.leftDRight, 6)} ＋ 右边那条 {num(
				probe.rightDLeft,
				6
			)} ＋ 那个角 {num(probe.corner, 8)} ＝ Δ = {num(probe.total, 6)}
		</li>
		<li class="tone-good">
			Δ ÷ dx = {num(probe.ratio, 4)} → 趋近值 g·h′ + h·g′ = {num(
				probe.limit,
				4
			)}（也就是「{active.as}」的导数）
		</li>
		<li class="tone-junk">
			那个角带着 dx²：除以 dx 之后还剩一个 dx，于是跟着一起去 0 —— 留下的正好是两条边。
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>x = {num(at, 3)}</span>
			<input
				type="range"
				min="0.3"
				max="2.6"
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
	.productrect {
		max-width: 46rem;
		margin-left: auto;
		margin-right: auto;

		/* the caption calls these 蓝 and 橙, so they borrow the diagram hues rather than --link */
		--band-h: var(--plot-blue);
		--band-w: var(--plot-amber);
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

	.base {
		fill: color-mix(in oklab, var(--fg) 6%, transparent);
		stroke: var(--fg-muted);
		stroke-width: 1.4;
	}

	/* the two first-order strips — each keeps its own hue so the ledger matches the drawing */
	.gain {
		fill: color-mix(in oklab, var(--band-h) 40%, transparent);
		stroke: var(--band-h);
		stroke-width: 1;
	}

	.gain2 {
		fill: color-mix(in oklab, var(--band-w) 34%, transparent);
		stroke: var(--band-w);
		stroke-width: 1;
	}

	/* a side that shrank takes area away */
	.loss {
		fill: color-mix(in oklab, var(--red) 26%, transparent);
		stroke: var(--red);
		stroke-width: 1;
		stroke-dasharray: 3 2;
	}

	.corner {
		fill: var(--red);
		stroke: var(--red);
		stroke-width: 0.8;
	}

	.after {
		fill: none;
		stroke: var(--fg-muted);
		stroke-width: 1;
		stroke-dasharray: 4 3;
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 10.5px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.lab.corner-lab {
		fill: var(--red);
	}

	.leader {
		stroke: var(--red);
		stroke-width: 0.8;
		stroke-dasharray: 2 3;
	}

	.lab.faint {
		fill: var(--fg-faint);
	}

	.ledger {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		line-height: 1.6;
		color: var(--fg-muted);
		list-style: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.ledger strong {
		color: var(--fg);
	}

	.ledger small {
		display: block;
		color: var(--fg-faint);
		font-size: 0.72rem;
	}

	.ledger .sum {
		border-top: 1px dashed var(--border);
		padding-top: 0.35rem;
	}

	.ledger .hint {
		color: var(--fg-faint);
		font-size: 0.74rem;
	}

	.key {
		display: inline-block;
		width: 0.7rem;
		height: 0.7rem;
		margin-right: 0.35rem;
		vertical-align: -1px;
		border-radius: 2px;
	}

	.key-height {
		background: var(--band-h);
	}

	.key-width {
		background: var(--band-w);
	}

	.corner-key {
		background: var(--red);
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
