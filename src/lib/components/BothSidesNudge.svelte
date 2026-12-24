<script lang="ts">
	/**
	 * Chapter 7 of the calculus series, second half: what "take the derivative of both sides" is a
	 * derivative *of*.
	 *
	 * Both sides of a relation are functions of two inputs, so a step (dx, dy) moves each value by its
	 * own linear amount. Staying on the curve means those two amounts must match — write that down and
	 * dy ÷ dx falls out as −Fx ÷ Fy, with no need to solve for y first. Presets are chosen so the
	 * reader can watch chapter 5's product rule show up (sin(x)·y² = x), see a hyperbola, and then meet
	 * e^y = x, which is where ln's derivative came from. Because every preset happens to have a drawable
	 * branch, the figure can also measure that branch directly and admit the two answers agree — the
	 * strongest evidence that the recipe was never guessing.
	 */
	import { NUDGE_STEPS, RELATIONS, clampedStep, sidesProbe, type Relation } from '#lib/implicit.ts';

	let { relation = RELATIONS[0], caption = '' }: { relation?: Relation; caption?: string } =
		$props();

	const LIST = RELATIONS;

	const seed = () => ({ id: relation.id, x: relation.at.x, step: NUDGE_STEPS.indexOf(0.02) });
	let relId = $state(seed().id);
	let atX = $state(seed().x);
	let stepIndex = $state(seed().step);

	const active = $derived(LIST.find((r) => r.id === relId) ?? LIST[0]);
	// clamp into the drawable window so a preset switch can never plot outside the branch
	const x = $derived(Math.min(active.domain[1] - 0.2, Math.max(active.domain[0] + 0.2, atX)));
	/** near the end of a curve there is no room for a whole step: take what fits and say so */
	const wanted = $derived(NUDGE_STEPS[stepIndex]);
	const dX = $derived(clampedStep(active, x, wanted));
	const short = $derived(Math.abs(dX - wanted) > 1e-9);
	const y = $derived(active.branch(x));
	const probe = $derived(sidesProbe(active, x, y, dX));

	/** where the curve really needs dy to land (only undefined if a step walked off the curve) */
	const dyEx = $derived(Number.isFinite(probe.dyExact) ? probe.dyExact : probe.dyLinear);

	function pick(next: Relation) {
		relId = next.id;
		atX = next.at.x; // each relation has a point worth starting at
	}

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function signed(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		return `${v < 0 ? '−' : '+'}${num(Math.abs(v), digits)}`;
	}

	/* --- left panel: the curve, drawn from the branch the recipe never used --------------- */
	const W = 320;
	const H = 250;
	const PAD = { l: 18, r: 14, t: 16, b: 28 };
	const lo = $derived(active.domain[0] + 0.25);
	const hi = $derived(active.domain[1] - 0.25);
	const yLo = $derived(Math.min(active.branch(lo), active.branch(hi), y) * 0.92 - 0.4);
	const yHi = $derived(Math.max(active.branch(lo), active.branch(hi), y) * 1.08 + 0.4);
	/** one ruler for both axes: a slope drawn with squashed axes would be a lie */
	const unit = $derived(
		Math.min((W - PAD.l - PAD.r) / (hi - lo), (H - PAD.t - PAD.b) / (yHi - yLo))
	);
	const cx = (v: number) => PAD.l + (W - PAD.l - PAD.r - unit * (hi - lo)) / 2 + (v - lo) * unit;
	const cy = (v: number) =>
		H - PAD.b - (H - PAD.t - PAD.b - unit * (yHi - yLo)) / 2 - (v - yLo) * unit;

	const curve = $derived.by(() => {
		const n = 150;
		let d = '';
		for (let i = 0; i <= n; i++) {
			const t = lo + ((hi - lo) * i) / n;
			d += `${i === 0 ? 'M' : 'L'}${cx(t).toFixed(2)},${cy(active.branch(t)).toFixed(2)}`;
		}
		return d;
	});
	/** the tangent the linear rule hands us, and where the curve really goes */
	const arm = $derived(Math.min(0.9, (hi - lo) / 4));
	const gap = $derived(dyEx - probe.dyLinear);

	/* --- right panel: treat dy as the input and watch the gap between the two sides ------- */
	const RW = 320;
	const RPAD = { l: 18, r: 14, t: 16, b: 28 };
	/** how far to look in dy: enough that both zeros of the gap are on canvas */
	const w = $derived(Math.max(Math.abs(probe.dyLinear), Math.abs(dyEx), 0.01) * 2.2);
	/** vertical span from the gap's own slope over that window */
	const gSpan = $derived(Math.max(Math.abs(active.fy(x, y)) * w, 1e-6) * 1.35);
	const ru = (v: number) => RPAD.l + ((RW - RPAD.l - RPAD.r) * (v + w)) / (2 * w);
	const rv = (v: number) => H - RPAD.b - ((H - RPAD.t - RPAD.b) * (v + gSpan)) / (2 * gSpan);
	/** F(x + dx, y + u): how far apart the two sides are after following dy = u */
	const gapCurve = $derived.by(() => {
		const n = 120;
		let d = '';
		for (let i = 0; i <= n; i++) {
			const u = -w + (2 * w * i) / n;
			d += `${i === 0 ? 'M' : 'L'}${ru(u).toFixed(2)},${rv(
				active.left(x + dX, y + u) - active.right(x + dX, y + u)
			).toFixed(2)}`;
		}
		return d;
	});
	/** the linear answer is a straight line in dy, and its zero *is* −Fx ÷ Fy · dx */
	const linEnds = $derived([-w, w].map((u) => ({ u, v: probe.fx * dX + active.fy(x, y) * u })));
</script>

<figure class="bothsides my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="隐式曲线 {active.name} 能画出来的那一支：在 ({num(x, 2)}, {num(
				y,
				2
			)}) 处的蓝色实线是用 dy ÷ dx = {num(probe.slope, 4)} 画的切线，红点是推 dx = {num(
				dX,
				3
			)} 之后真正回到曲线上的位置"
		>
			<line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} class="axis" />
			<path d={curve} class="curve" />
			<line
				x1={cx(x - arm)}
				y1={cy(y - probe.slope * arm)}
				x2={cx(x + arm)}
				y2={cy(y + probe.slope * arm)}
				class="tangent"
			/>
			<circle cx={cx(x)} cy={cy(y)} r="3.6" class="dot" />
			<circle
				cx={cx(x + dX)}
				cy={cy(y + dyEx)}
				r="3.2"
				class="dot exact"
				style="display: {Number.isFinite(probe.dyExact) ? null : 'none'}"
			/>

			<text x={PAD.l + 2} y={PAD.t + 4} class="lab">
				{active.name}
			</text>
			<text x={PAD.l + 2} y={PAD.t + 17} class="lab faint"> 这一支是 y = …，但公式从没用它 </text>
			<text x={W - PAD.r} y={H - 16} class="lab accent" text-anchor="end">
				dy ÷ dx = {num(probe.slope, 6)}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				两轴同一把尺 · 空心圈才是真的回到曲线
			</text>
		</svg>

		<svg
			viewBox="0 0 {RW} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="把 dy 当输入：横轴是推 dy，纵轴是两边之差 F。蓝色曲线是真的差，橙色直线是线性预测，两个零点分别是 {signed(
				dyEx,
				6
			)} 与 {signed(probe.dyLinear, 6)}"
		>
			<line x1={RPAD.l} y1={rv(0)} x2={RW - RPAD.r} y2={rv(0)} class="axis" />
			<path d={gapCurve} class="curve" />
			<line
				x1={ru(linEnds[0].u)}
				y1={rv(linEnds[0].v)}
				x2={ru(linEnds[1].u)}
				y2={rv(linEnds[1].v)}
				class="tangent"
			/>
			<!-- the two zeros: what the line says, and what the curve really needs -->
			<circle cx={ru(probe.dyLinear)} cy={rv(0)} r="3.4" class="dot" />
			<circle
				cx={ru(dyEx)}
				cy={rv(0)}
				r="3.2"
				class="dot exact"
				style="display: {Number.isFinite(probe.dyExact) ? null : 'none'}"
			/>

			<text x={RPAD.l + 2} y={RPAD.t + 4} class="lab"> 横着推 dy，看两边的差 </text>
			<text x={RPAD.l + 2} y={RPAD.t + 17} class="lab faint">
				F = {active.leftName} − ({active.rightName})
			</text>
			<text x={RW - RPAD.r} y={H - 16} class="lab accent" text-anchor="end">
				直线的零点 dy = {signed(probe.dyLinear, 6)}
			</text>
			<text x={RW - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				真的零点 {signed(dyEx, 6)}，差 {signed(gap, 6)}
			</text>
		</svg>
	</div>

	<ol class="statements my-3">
		<li>
			{active.name}，此刻 x = {num(x, 4)} ⇒ y = {num(y, 4)}。两边的值都是 {num(probe.left, 6)}，推
			dx =
			{num(dX, 4)} 之后必须还是同一个数
		</li>
		<li>
			左边动了 {signed(probe.leftChange)}（线性：dx·{active.fxName} + dy·{active.fyName}），右边动了
			{signed(probe.rightChange)} —— 令两者相等就解出 dy
		</li>
		<li class="tone-good">
			dy ÷ dx = −({active.fxName}) ÷ ({active.fyName}) = {num(probe.slope, 6)}，也就是 {active.slopeName}
		</li>
		<li>
			能画出来的那一支自己求导得 {num(
				probe.branchSlope,
				6
			)}：两条路同一个答案，而隐式这套从头到尾没解过 y
		</li>
		<li class="tone-junk">
			右边那张图把 dy 当输入：直线（线性）的零点落在 {signed(probe.dyLinear, 6)}，真的曲线要 {signed(
				dyEx,
				6
			)} —— 差的那 {signed(gap, 6)} 又是二阶
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>x = {num(x, 3)}</span>
			<input
				type="range"
				min={active.domain[0] + 0.25}
				max={active.domain[1] - 0.25}
				step="0.005"
				value={x}
				aria-label="曲线上的位置 x"
				oninput={(e) => (atX = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>dx = {num(dX, 3)}{short ? '（曲线到头，只推得动这么多）' : ''}</span>
			<input
				type="range"
				min="0"
				max={NUDGE_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="推一步的大小 dx"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as r (r.id)}
			<button class={['ctrl', { on: r.id === relId }]} onclick={() => pick(r)} title={r.note}>
				{r.name}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.bothsides {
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

	.tangent {
		stroke: var(--accent);
		stroke-width: 1.8;
	}

	.dot {
		fill: var(--accent);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	/* where the curve really goes, versus where the tangent points */
	.exact {
		fill: none;
		stroke: var(--red);
		stroke-width: 1.8;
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

	.tone-junk {
		color: var(--red);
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
