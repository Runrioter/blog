<script lang="ts">
	/**
	 * Chapter 7 of the calculus series, first half: a relation is a *landscape*, and implicit
	 * differentiation is the rule for how one step across that landscape changes its height.
	 *
	 * x² + y² = 25 is not the graph of a function, so there is no output to nudge. The way out is to
	 * name the left-hand side S(x, y) — a function of two inputs, i.e. terrain — and notice that the
	 * circle is one contour line of it. Concentric circles are the level sets: walking along one keeps
	 * S at 25, walking off it changes S. The linear rule from chapter 2 generalises verbatim to
	 * dS ≈ 2x·dx + 2y·dy, and demanding dS = 0 is exactly the condition that a step stays on the
	 * contour — which is the tangent line. `#lib/implicit.ts` also returns the true ΔS so the figure
	 * can show what the linear rule leaves out: dx² + dy², no more and no less.
	 */
	import { RELATIONS, gapProbe } from '#lib/implicit.ts';

	let { caption = '' }: { caption?: string } = $props();

	const CIRCLE = RELATIONS[0];
	/** Level sets to draw: S = 9, 16, 25, 36 — the topographic map of x² + y². */
	const LEVELS = [9, 16, 25, 36];

	/** start with a step that clearly leaves the contour; 「沿切线走」 is the payoff */
	const seed = () => ({ x: 3, phi: 0, length: 0.6 });
	/** Where on the circle we stand, and which way we step. Seeded through a closure so Svelte does
	 *  not warn about reading a prop into `$state`. */
	let atX = $state(seed().x);
	let phi = $state(seed().phi);
	let length = $state(seed().length);

	// the drawn contour is the circle S = 25, so a standing x fixes y on the upper half
	const x = $derived(Math.min(4.9, Math.max(-4.9, atX)));
	const point = $derived({ x, y: Math.sqrt(25 - x * x) });
	const dX = $derived(length * Math.cos(phi));
	const dY = $derived(length * Math.sin(phi));
	const probe = $derived(gapProbe(CIRCLE, point.x, point.y, dX, dY));
	/** dy ÷ dx that keeps S unchanged to first order — the tangent's slope. */
	const tangentSlope = $derived(-point.x / point.y);
	const onTangent = $derived(Math.abs(probe.linear) < 0.005 && length > 0.01);
	const tangentPhi = $derived(Math.atan2(tangentSlope, 1));

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function signed(v: number, digits = 4): string {
		return `${v < 0 ? '−' : '+'}${num(Math.abs(v), digits)}`;
	}

	/** Bars grow from the centre in both directions, scaled by whichever change is larger. */
	function barStyle(v: number): string {
		const scale = Math.max(Math.abs(probe.linear), Math.abs(probe.delta), 0.02);
		const half = (Math.min(Math.abs(v) / scale, 1) * 50).toFixed(2);
		return v >= 0
			? `left: 50%; width: ${half}%`
			: `left: ${(50 - Number(half)).toFixed(2)}%; width: ${half}%`;
	}

	/* --- geometry: one shared ruler, so the step's direction is truthful ---------------- */
	const W = 320;
	const H = 250;
	const PAD = { l: 16, r: 14, t: 16, b: 26 };
	/** Fit x ∈ [−6.2, 6.2] and y ∈ [−1.4, 6.4] with a single unit — angles must stay angles. */
	const spanX = 12.4;
	const spanY = 7.8;
	const unit = $derived(Math.min((W - PAD.l - PAD.r) / spanX, (H - PAD.t - PAD.b) / spanY));
	const ox = $derived(PAD.l + (W - PAD.l - PAD.r) / 2); // x = 0
	const oy = $derived(H - PAD.b - unit * 1.4); // y = −1.4 sits on the bottom edge
	const mx = (v: number) => ox + v * unit;
	const my = (v: number) => oy - v * unit;

	function circlePath(r: number): string {
		const n = 96;
		let d = '';
		for (let i = 0; i <= n; i++) {
			const a = (Math.PI * 2 * i) / n;
			d += `${i === 0 ? 'M' : 'L'}${mx(r * Math.cos(a)).toFixed(2)},${my(r * Math.sin(a)).toFixed(2)}`;
		}
		return `${d}Z`;
	}
</script>

<figure class="levelset my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="x² + y² 的等高线图：同心圆分别是 S = 9、16、25、36。当前点 ({num(
				point.x,
				2
			)}, {num(point.y, 2)}) 在 S = 25 那一圈上，橙色箭头是推 (dx, dy) = ({num(dX, 2)}, {num(
				dY,
				2
			)})，蓝色虚线是等高线的切线"
		>
			<!-- the terrain: same value all along each ring -->
			{#each LEVELS as lv (lv)}
				<path d={circlePath(Math.sqrt(lv))} class={lv === 25 ? 'level hot' : 'level'} />
			{/each}
			<line x1={mx(-6.2)} y1={my(0)} x2={mx(6.2)} y2={my(0)} class="axis" />
			<line x1={mx(0)} y1={my(-1.4)} x2={mx(0)} y2={my(6.3)} class="axis" />

			<!-- dS = 0 is a line, not the circle: draw it so the difference is visible -->
			<line
				x1={mx(point.x - 3.4)}
				y1={my(point.y - tangentSlope * 3.4)}
				x2={mx(point.x + 3.4)}
				y2={my(point.y + tangentSlope * 3.4)}
				class="tangent"
			/>

			<!-- the step itself, at true scale -->
			<line
				x1={mx(point.x)}
				y1={my(point.y)}
				x2={mx(point.x + dX)}
				y2={my(point.y + dY)}
				class="step"
			/>
			<circle cx={mx(point.x + dX)} cy={my(point.y + dY)} r="3" class="dot step-dot" />
			<circle cx={mx(point.x)} cy={my(point.y)} r="3.6" class="dot" />

			<!-- corner columns: labels that chase the point drift off-canvas at steep angles -->
			<text x={PAD.l + 2} y={PAD.t + 4} class="lab"> S = x² + y² 的等高线 </text>
			<text x={PAD.l + 2} y={PAD.t + 17} class="lab faint"> 每一圈上 S 都一样：9、16、25、36 </text>
			<text x={W - PAD.r} y={H - 16} class="lab accent" text-anchor="end">
				S = {num(point.x * point.x + point.y * point.y, 4)}（x = {num(point.x, 2)} 这一点）
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				两轴同一把尺 ⇒ 箭头方向是真的
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				线性那一套：<span class="mono">
					{CIRCLE.fxName}·dx + {CIRCLE.fyName}·dy = {signed(probe.linear, 6)}
				</span>
			</p>
			<p class="line tone-junk">
				真实 ΔS = <span class="mono">{signed(probe.delta, 6)}</span>，漏掉的正好是 dx² + dy² =
				<span class="mono">{num(dX * dX + dY * dY, 6)}</span>
			</p>
			<p class="line {onTangent ? 'tone-good' : 'dim'}">
				{onTangent
					? '线性部分是 0：这一步沿切线走，留在等高线上只漏掉二阶那一点'
					: '想让 S 不变，就得让线性部分为 0 —— 把方向转到切线上试试'}
			</p>
			<p class="line">
				dS = 0 ⇔ 2x·dx + 2y·dy = 0 ⇔ dy ÷ dx = −x ÷ y = <span class="mono accent">
					{num(tangentSlope, 4)}
				</span>
			</p>
			<div class="bars">
				<div class="barrow">
					<span class="tag">线性</span>
					<div class="track">
						<i class="zero" style="left: 50%"></i>
						<b class="fill lin" style={barStyle(probe.linear)}></b>
					</div>
					<span class="val mono">{num(probe.linear, 4)}</span>
				</div>
				<div class="barrow">
					<span class="tag">真实</span>
					<div class="track">
						<i class="zero" style="left: 50%"></i>
						<b class="fill real" style={barStyle(probe.delta)}></b>
					</div>
					<span class="val mono">{num(probe.delta, 4)}</span>
				</div>
			</div>
			<p class="hint">
				两条长短几乎一样的条子，就是第 2
				章那句「近似但对小步越来越真」——只不过现在推的方向可以随便挑。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			站在 ({num(point.x, 4)}, {num(point.y, 4)})：这一圈的 S = 25，而 x² + y² = {num(
				point.x * point.x + point.y * point.y,
				4
			)}
		</li>
		<li>
			推一步 (dx, dy) = ({num(dX, 4)}, {num(dY, 4)})：线性预测 ΔS ≈ {num(point.x * 2, 0)}·dx +
			{num(point.y * 2, 0)}·dy = {signed(probe.linear, 6)}
		</li>
		<li class="tone-junk">
			真实变化 ΔS = {signed(probe.delta, 6)}，与线性预测差 {signed(probe.residue, 6)} = dx² + dy² —— 第
			3 章那个「二阶小量」换了个地方出现
		</li>
		<li class="tone-good">
			把方向转到切线上（dy ÷ dx = {num(tangentSlope, 4)}），线性部分就成
			0：这就是「隐函数求导」全部的秘密
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>站在 x = {num(x, 3)}</span>
			<input
				type="range"
				min="-4.9"
				max="4.9"
				step="0.01"
				value={x}
				aria-label="在圆上的位置"
				oninput={(e) => (atX = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>方向 φ = {(phi * 57.29578).toFixed(1)}°</span>
			<input
				type="range"
				min="-3.1416"
				max="3.1416"
				step="0.005"
				value={phi}
				aria-label="推这一步的方向"
				oninput={(e) => (phi = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>步长 = {num(length, 3)}</span>
			<input
				type="range"
				min="0.05"
				max="1.6"
				step="0.05"
				value={length}
				aria-label="推这一步的长度"
				oninput={(e) => (length = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		<button class={['ctrl', { on: onTangent }]} onclick={() => (phi = tangentPhi)}>沿切线走</button>
		<button
			class="ctrl"
			onclick={() => {
				phi = Math.atan2(point.y, point.x);
			}}
		>
			沿半径向外
		</button>
		<button class="ctrl" onclick={() => (atX = seed().x)}>回到 (3, 4)</button>
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.levelset {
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

	.level {
		fill: none;
		stroke: color-mix(in oklab, var(--plot-blue) 34%, transparent);
		stroke-width: 1;
	}

	/* the curve we actually care about — the level set S = 25 */
	.hot {
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.tangent {
		stroke: var(--fg-muted);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}

	.step {
		stroke: var(--accent);
		stroke-width: 2;
	}

	.dot {
		fill: var(--accent);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.step-dot {
		fill: var(--red);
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

	.accent {
		fill: var(--plot-blue);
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

	.dim {
		color: var(--fg-faint);
	}

	.tone-junk {
		color: var(--red);
	}

	.tone-good {
		color: var(--accent);
	}

	.bars {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		margin-top: 0.25rem;
	}

	.barrow {
		display: grid;
		grid-template-columns: 2.6rem 1fr 4.2rem;
		align-items: center;
		gap: 0.4rem;
	}

	.tag {
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.track {
		position: relative;
		height: 0.75rem;
		border-radius: 0.2rem;
		background: color-mix(in oklab, var(--fg) 8%, transparent);
	}

	.zero {
		position: absolute;
		top: -1px;
		bottom: -1px;
		width: 1px;
		background: var(--fg-faint);
	}

	.fill {
		position: absolute;
		top: 2px;
		bottom: 2px;
		border-radius: 0.15rem;
	}

	.lin {
		background: color-mix(in oklab, var(--plot-blue) 70%, transparent);
	}

	.real {
		background: color-mix(in oklab, var(--accent) 65%, transparent);
	}

	.val {
		font-size: 0.72rem;
		color: var(--fg-muted);
		text-align: right;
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
