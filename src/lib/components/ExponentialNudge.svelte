<script lang="ts">
	/**
	 * Chapter 6 of the calculus series, first half: why an exponential's derivative is proportional
	 * to itself — and why nothing else about it depends on where you look.
	 *
	 * The source admits there is no picture for this chapter, so the argument is carried by numbers:
	 * a^(t+dt) = a^t · a^dt lets the current moment pull entirely out of the difference quotient,
	 * leaving Δ ÷ dt = 高度 × (a^dt − 1) ÷ dt. The right panel measures that second factor at five
	 * different moments and gets the same number every time, which is what 「proportional to itself」
	 * means before anyone writes a limit. `#lib/euler.ts` also returns the exact factorisation, so
	 * the middle statement is an identity on screen rather than a rounding agreement.
	 */
	import { BASES, NUDGE_STEPS, constantRows, growthProbe, type BasePreset } from '#lib/euler.ts';

	let { base = BASES[0], caption = '' }: { base?: BasePreset; caption?: string } = $props();

	const LIST = BASES;
	/** The moments the right panel measures at — deliberately spread across the curve. */
	const MOMENTS = [-2, -1, 0, 1, 2];

	/** Seeded through a closure: reading a prop straight into `$state(...)` only captures its
	 *  first value and Svelte warns about it. */
	const seed = () => ({ at: 1, step: NUDGE_STEPS.indexOf(0.01), id: base.id });
	let at = $state(seed().at);
	let stepIndex = $state(seed().step);
	let baseId = $state(seed().id);

	const active = $derived(LIST.find((b) => b.id === baseId) ?? LIST[0]);
	const dT = $derived(NUDGE_STEPS[stepIndex]);
	const probe = $derived(growthProbe(active.a, at, dT));
	const rows = $derived(constantRows(active.a, dT, MOMENTS));

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6).replace('-', '−');
	}

	function pick(next: BasePreset) {
		baseId = next.id;
	}

	/* --- geometry ---------------------------------------------------------- */
	const W = 300;
	const H = 240;
	const PAD = { l: 30, r: 14, t: 16, b: 30 };

	const TLO = -2;
	const THI = 3;
	/** The curve fills its panel whatever the base: this is a shape, not a shared axis. */
	const yMax = $derived(Math.max(Math.pow(active.a, THI), 2) * 1.06);
	const cx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - TLO)) / (THI - TLO);
	const cy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * v) / yMax;

	const curve = $derived(byPoints((t) => Math.pow(active.a, t)));

	function byPoints(f: (t: number) => number): string {
		const n = 140;
		let d = '';
		for (let i = 0; i <= n; i++) {
			const t = TLO + ((THI - TLO) * i) / n;
			d += `${i === 0 ? 'M' : 'L'}${cx(t).toFixed(2)},${cy(f(t)).toFixed(2)}`;
		}
		return d;
	}

	/** The secant through the point and its nudged twin — what 「推一下」 actually draws. */
	const secant = $derived.by(() => {
		const slope = probe.ratio;
		const span = 1.05;
		const a = at - span;
		const b = at + span;
		return `M${cx(a).toFixed(2)},${cy(probe.height + slope * (a - at)).toFixed(2)} L${cx(b).toFixed(
			2
		)},${cy(probe.height + slope * (b - at)).toFixed(2)}`;
	});

	/* right panel: the same constant measured at several moments */
	const RW = 300;
	const RPAD = { l: 40, r: 12, t: 34, b: 34 };
	const barRoom = $derived(Math.max(probe.constant, probe.limit, 0.4) * 1.2);
	const byUnit = $derived((H - RPAD.t - RPAD.b) / barRoom);
	const by = (v: number) => H - RPAD.b - v * byUnit;
	const slot = $derived((RW - RPAD.l - RPAD.r) / MOMENTS.length);
</script>

<figure class="expnudge my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="曲线 y = {active.name}：在 t = {num(at, 2)} 处高度为 {num(
				probe.height,
				3
			)}，橙色割线是推 dt = {trim(dT)} 之后量到的斜率 {num(probe.ratio, 4)}"
		>
			<defs>
				<clipPath id="en-curve">
					<rect
						x={PAD.l}
						y={RPAD.t - 22}
						width={W - PAD.l - PAD.r}
						height={H - PAD.b - RPAD.t + 24}
					/>
				</clipPath>
			</defs>
			<line x1={PAD.l} y1={cy(0)} x2={W - PAD.r} y2={cy(0)} class="axis" />
			<text x={W - PAD.r} y={H - 6} class="lab faint" text-anchor="end">
				t 从 {num(TLO, 1)} 到 {num(THI, 1)}，最高到 {num(yMax, 2)}
			</text>

			<g clip-path="url(#en-curve)">
				<path d={curve} class="curve" />
				<!-- the height, so 「斜率」 and 「高度」 can be compared by eye -->
				<line x1={cx(at)} y1={cy(0)} x2={cx(at)} y2={cy(probe.height)} class="height" />
				<path d={secant} class="secant" />
			</g>
			<circle cx={cx(at)} cy={cy(probe.height)} r="3.6" class="dot" />

			<!-- top-left corner: the curve always enters from the lower left, so this stays ink-free -->
			<text x={PAD.l + 2} y={PAD.t + 4} class="lab accent">
				高度 = {num(probe.height, 4)}
			</text>
			<text x={PAD.l + 2} y={PAD.t + 18} class="lab slope">
				斜率 = {num(probe.ratio, 4)}
			</text>
		</svg>

		<svg
			viewBox="0 0 {RW} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="把同一个 dt 用在五个不同时刻上，量到的常数都是 {num(
				probe.constant,
				6
			)}，与极限 ln a = {num(probe.limit, 6)} 只差一点"
		>
			<line x1={RPAD.l} y1={by(0)} x2={RW - RPAD.r} y2={by(0)} class="axis" />
			<!-- where the constant lands once dt is squeezed to nothing -->
			<line x1={RPAD.l} y1={by(probe.limit)} x2={RW - RPAD.r} y2={by(probe.limit)} class="limit" />
			<text x={RW - RPAD.r} y={by(probe.limit) - 5} class="lab limit-lab" text-anchor="end">
				极限 = {num(probe.limit, 6)}（也就是 ln a）
			</text>

			{#each rows as row, i (row.t)}
				{const x = $derived(RPAD.l + slot * i + slot * 0.2)}
				{const w = $derived(slot * 0.6)}
				<rect {x} y={by(row.constant)} width={w} height={by(0) - by(row.constant)} class="bar" />
				<text x={x + w / 2} y={H - RPAD.b + 14} class="lab faint" text-anchor="middle">
					t = {num(row.t, 0)}
				</text>
			{/each}
			<!-- short labels: this panel is 300 units wide, and a longer title spills past its edge -->
			<!-- baseline at 18: this font's CJK ascent is ~0.97em, so a title at PAD.t - 6 clips the top -->
			<text x={RPAD.l} y={RPAD.t - 16} class="lab"> 同一个 dt，五个时刻 </text>
			<text x={RW - RPAD.r} y={RPAD.t - 6} class="lab accent" text-anchor="end">
				每一根都是 {num(probe.constant, 6)}
			</text>
			<text x={RPAD.l} y={H - 6} class="lab faint"> 柱子 = Δ ÷（dt × 高度） </text>
		</svg>
	</div>

	<ol class="statements my-3">
		<li>
			a = {num(active.a, 4)}，t = {num(at, 3)}，dt = {trim(dT)} ⇒ 高度 a^t = {num(
				probe.height,
				6
			)}，推一下 Δ = {num(probe.delta, 6)}
		</li>
		<li class="tone-good">
			Δ = 高度 × (a^dt − 1) = {num(probe.height, 6)} × {num(probe.constant * dT, 8)} =
			{num(probe.factored, 6)} —— 恒等式：t 整个被提到了括号外面
		</li>
		<li>
			Δ ÷ dt = {num(probe.ratio, 4)}（量到的斜率）→ 趋近值 a^t · ln a = {num(
				probe.slopeLimit,
				4
			)}：斜率与高度成正比，比例系数与时刻无关
		</li>
		<li class="tone-junk">
			括号里那一坨 (a^dt − 1) ÷ dt = {num(probe.constant, 6)} → 极限 ln a = {num(
				probe.limit,
				6
			)}{active.id === 'be' ? ' —— 这正是 e 的定义：常数是 1' : ''}
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>t = {num(at, 3)}</span>
			<input
				type="range"
				min="-2"
				max="3"
				step="0.01"
				value={at}
				aria-label="当前时刻 t"
				oninput={(e) => (at = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>dt = {trim(dT)}</span>
			<input
				type="range"
				min="0"
				max={NUDGE_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="推一下的大小 dt"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as b (b.id)}
			<button class={['ctrl', { on: b.id === baseId }]} onclick={() => pick(b)} title={b.note}>
				{b.name}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.expnudge {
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

	/* the height, so a reader can compare 斜率 and 高度 without leaving the figure */
	.height {
		stroke: var(--fg-muted);
		stroke-width: 1.6;
	}

	.secant {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.8;
	}

	.dot {
		fill: var(--accent);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.bar {
		fill: color-mix(in oklab, var(--plot-blue) 40%, transparent);
		stroke: var(--plot-blue);
		stroke-width: 1;
	}

	.limit {
		stroke: var(--red);
		stroke-width: 1.2;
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

	.faint {
		fill: var(--fg-faint);
		font-size: 9.5px;
	}

	.accent {
		fill: var(--plot-blue);
	}

	.slope {
		fill: var(--accent);
	}

	.limit-lab {
		fill: var(--red);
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

	/* the series' own statement tones: accent for the good news, red for the discarded term */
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
