<script lang="ts">
	/**
	 * Chapter 3 of the calculus series, second half: 1/x without the power rule.
	 *
	 * 1/x asks "what times x makes 1", so it draws itself as a rectangle of area 1 —
	 * width x, height 1/x. Widen it by dx and a column is bolted on the right; to hand
	 * that area straight back, a row comes off the top. The two pieces are disjoint and
	 * their areas are equal to the last digit (both are dx/(x+dx), see `reciprocalNudge`),
	 * so the picture *is* the equation: ratio = −1/(x(x+dx)) → −1/x².
	 *
	 * The left panel keeps one px-per-unit on both axes, otherwise "these two areas are
	 * equal" would be a claim about the drawing rather than about the maths — which also
	 * means the strips themselves become hairlines once dx is tiny. That is what the
	 * right panel is for: the same two pieces cut out and re-laid at one shared height,
	 * where equal width can only mean equal area.
	 */
	import { NUDGE_STEPS, reciprocalNudge } from '#lib/power-rule.ts';

	let { x = 2, caption = '' }: { x?: number; caption?: string } = $props();

	const SIDES = [1, 2, 3];

	/** Opening state, seeded through a closure (a bare prop read into `$state(...)`
	 *  only captures its first value — Svelte warns about that). */
	const seed = () => ({
		side: Math.min(4, Math.max(0.5, x)),
		step: NUDGE_STEPS.indexOf(0.01)
	});
	let side = $state(seed().side);
	let stepIndex = $state(seed().step);

	const dx = $derived(NUDGE_STEPS[stepIndex]);
	const nudge = $derived(reciprocalNudge(side, dx));

	/** A readout that mixes 「−1 ÷ x²」 with "-0.25" reads like two different signs. */
	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6).replace('-', '−');
	}

	function short(v: number): string {
		return String(Math.round(v * 100) / 100);
	}

	function setSide(value: number) {
		side = Math.min(4, Math.max(0.5, value));
	}

	/* --- left panel: the area-1 rectangle, one scale for both axes -------- */
	const W = 320;
	const H = 220;
	const PAD = { l: 26, r: 34, t: 16, b: 28 };

	/** Whatever x is, the nudged rectangle plus its unit-square twin must fit. */
	const cu = $derived(
		Math.min((W - PAD.l - PAD.r) / (side + dx + 0.3), (H - PAD.t - PAD.b) / (nudge.height + 0.3))
	);
	const oy = H - PAD.b;
	const rx = (v: number) => PAD.l + v * cu;
	const ry = (v: number) => oy - v * cu;

	/* --- right panel: the two pieces, re-laid at one shared height -------- */
	const GW = 300;
	const GH = 220;
	const BAR = { l: 16, top: 58, h: 30, gap: 34, w: GW - 110 };

	/** Same px-per-area for both bars, so equal width really means equal area; the
	 *  spare column on the right is where each bar's own value is written. */
	const areaPx = $derived(BAR.w / Math.max(nudge.gain, nudge.loss, 1e-9));
</script>

<figure class="puddle my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="面积为 1 的长方形，宽 {short(side)}、高 {num(nudge.height, 3)}；宽加到 {trim(
				side + dx
			)} 之后，右边多出一竖条（橙），顶上必须削掉一横条（红）"
		>
			<!-- the reference: whatever happens, this much area is on the table -->
			<rect x={rx(0)} y={ry(1)} width={cu} height={cu} class="unit" />
			<text x={rx(0.04)} y={ry(0.06)} class="lab faint">面积 = 1</text>

			<!-- the rectangle before the nudge -->
			<rect
				x={rx(0)}
				y={ry(nudge.height)}
				width={cu * side}
				height={cu * nudge.height}
				class="core"
			/>
			<!-- what the nudge bolts on: width dx at the new height -->
			<rect
				x={rx(side)}
				y={ry(nudge.nudged)}
				width={cu * dx}
				height={cu * nudge.nudged}
				class="gain"
			/>
			<!-- what has to come off the top: the old width times |drop| -->
			<rect
				x={rx(0)}
				y={ry(nudge.height)}
				width={cu * side}
				height={cu * -nudge.drop}
				class="loss"
			/>
			<!-- the rectangle after the nudge, still exactly one unit of area -->
			<rect
				x={rx(0)}
				y={ry(nudge.nudged)}
				width={cu * (side + dx)}
				height={cu * nudge.nudged}
				class="target"
			/>

			<line x1={PAD.l} y1={oy} x2={rx(side + dx) + 10} y2={oy} class="axis" />
			<line x1={PAD.l} y1={ry(Math.max(1, nudge.height)) - 8} x2={PAD.l} y2={oy} class="axis" />

			<g class="dim">
				<line x1={rx(0)} y1={oy + 8} x2={rx(side)} y2={oy + 8} />
				<text x={rx(side / 2)} y={oy + 19} text-anchor="middle">x = {short(side)}</text>
				<line x1={rx(side)} y1={oy + 8} x2={rx(side + dx)} y2={oy + 8} />
				<text x={rx(side + dx) + 3} y={oy + 19}>dx</text>
			</g>
			<text x={rx(0) + 4} y={ry(nudge.height) + 15} class="lab">
				高 = {num(nudge.height, 3)}
			</text>
			<text x={rx(side + dx) + 4} y={ry(nudge.nudged) + 4} class="lab accent">
				{num(nudge.nudged, 4)}
			</text>
		</svg>

		<svg
			viewBox="0 0 {GW} {GH}"
			class="block h-auto w-full"
			role="img"
			aria-label="把两块剪开、按同一个高度重摆：橙色竖条与红色横条一样宽，所以一样大，各是 {num(
				nudge.gain,
				6
			)}"
		>
			<text x={BAR.l} y={26} class="lab">两块各自剪开，摆成同一个高度</text>

			<rect x={BAR.l} y={BAR.top} width={nudge.gain * areaPx} height={BAR.h} class="gain" />
			<text x={BAR.l + 4} y={BAR.top - 8} class="lab">竖条：dx × 新高</text>
			<text x={BAR.l + nudge.gain * areaPx + 6} y={BAR.top + BAR.h / 2 + 4} class="lab accent">
				{num(nudge.gain, 6)}
			</text>

			<rect
				x={BAR.l}
				y={BAR.top + BAR.h + BAR.gap}
				width={nudge.loss * areaPx}
				height={BAR.h}
				class="loss"
			/>
			<text x={BAR.l + 4} y={BAR.top + BAR.h + BAR.gap - 8} class="lab">
				横条：旧宽 × |d(1/x)|
			</text>
			<text
				x={BAR.l + nudge.loss * areaPx + 6}
				y={BAR.top + BAR.h + BAR.gap + BAR.h / 2 + 4}
				class="lab loss-label"
			>
				{num(nudge.loss, 6)}
			</text>

			<!-- equal width is the whole argument, so draw the seam -->
			<line
				x1={BAR.l + nudge.gain * areaPx}
				y1={BAR.top - 16}
				x2={BAR.l + nudge.gain * areaPx}
				y2={BAR.top + 2 * BAR.h + BAR.gap + 10}
				class="seam"
			/>
			<text x={BAR.l} y={GH - 34} class="lab">等高 ⇒ 一样宽就是一样大</text>
			<text x={BAR.l} y={GH - 16} class="lab faint">
				两块都正好是 dx ÷ (x + dx) = {num(nudge.gain, 6)}
			</text>
		</svg>
	</div>

	<ol class="statements my-3">
		<li>
			面积锁死在 1：宽 x = {short(side)} ⇒ 高 1 ÷ x = <strong>{num(nudge.height, 4)}</strong>
		</li>
		<li>
			宽推到 x + dx = {trim(side + dx)} ⇒ 高掉到 {num(nudge.nudged, 6)}，也就是 d(1/x) =
			<strong>{num(nudge.drop, 6)}</strong>
		</li>
		<li class="tone-good">
			右边多出来的一竖条 {num(nudge.gain, 6)} ＝ 顶上必须削掉的一横条 {num(
				nudge.loss,
				6
			)}：两个数一位不差
		</li>
		<li>
			d(1/x) ÷ dx = <strong>{num(nudge.ratio, 5)}</strong> → 趋近值 −1 ÷ x² =
			{num(nudge.limit, 4)}<br />（幂法则那边走 x⁻¹ → −1 · x⁻²，落回同一个数）
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>x = {short(side)}</span>
			<input
				type="range"
				min="0.5"
				max="4"
				step="0.1"
				value={side}
				aria-label="长方形的宽 x"
				oninput={(e) => setSide(Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>dx = {trim(dx)}</span>
			<input
				type="range"
				min="0"
				max={NUDGE_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="宽度的一推 dx"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each SIDES as s (s)}
			<button class={['ctrl', { on: side === s }]} onclick={() => (side = s)}>x = {s}</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.puddle {
		max-width: 46rem;
		margin-left: auto;
		margin-right: auto;
	}

	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 0.5rem;
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		padding: 0.5rem;
		background: var(--bg-panel);
	}

	.unit {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}

	.core {
		fill: color-mix(in oklab, var(--fg) 10%, transparent);
		stroke: var(--fg);
		stroke-width: 1.4;
	}

	/* the nudge adds this column … */
	.gain {
		fill: color-mix(in oklab, var(--accent) 55%, transparent);
		stroke: var(--accent);
		stroke-width: 1.2;
	}

	/* … and exactly this much has to come off the top */
	.loss {
		fill: color-mix(in oklab, var(--red) 55%, transparent);
		stroke: var(--red);
		stroke-width: 1.2;
	}

	.target {
		fill: none;
		stroke: var(--fg);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}

	.seam {
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}

	.axis {
		stroke: var(--fg-faint);
		stroke-width: 1.2;
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 11px;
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

	.loss-label {
		fill: var(--red);
		font-family: var(--font-mono);
		font-size: 11px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.dim line {
		stroke: var(--fg-faint);
		stroke-width: 1;
	}

	.dim text {
		fill: var(--fg-faint);
		font-family: var(--font-mono);
		font-size: 10px;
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
