<script lang="ts">
	/**
	 * Chapter 6 of the calculus series, second half: hunting for the one base whose growth constant is
	 * exactly 1 — and finding out that every other base is just a horizontal rescaling of it.
	 *
	 * The right panel plots the constant (a^dt − 1) ÷ dt as dt → 0 against the base, so e is simply
	 * where that curve crosses the line 1; the left panel then draws a^t together with e^(ln a · t),
	 * which sit on top of each other for every base. That is the source's 「多久长到 2」 observation
	 * (base e needs ln 2 ≈ 0.6931 time units) turned into something draggable, and it is what makes
	 * (a^t)' = a^t · ln a a chain-rule corollary rather than a new rule — chapter 5 doing its job.
	 */
	import {
		BASES,
		E,
		LN2,
		NUDGE_STEPS,
		constantCurve,
		growTime,
		growthProbe,
		type BasePreset
	} from '#lib/euler.ts';

	let { base = BASES[1], caption = '' }: { base?: BasePreset; caption?: string } = $props();

	const LIST = BASES;
	/** How far the two panels look along t and along the base axis. */
	const TLO = -2;
	const THI = 3;
	const A_LO = 1.05;
	const A_HI = 10.5;

	const seed = () => ({ a: base.a, step: NUDGE_STEPS.indexOf(0.01) });
	let aBase = $state(seed().a);
	let stepIndex = $state(seed().step);

	const dT = $derived(NUDGE_STEPS[stepIndex]);
	const probe = $derived(growthProbe(aBase, 0, dT));
	/** Where the base reaches height 2 — for base e this is exactly its own constant. */
	const toTwo = $derived(growTime(aBase, 2));
	const nearE = $derived(probe.offOne < 0.01);

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6).replace('-', '−');
	}

	function pick(next: BasePreset) {
		aBase = next.a;
	}

	/* --- left panel: a^t and e^(ln a · t) on top of each other ------------------ */
	const W = 300;
	const H = 240;
	const PAD = { l: 30, r: 14, t: 16, b: 30 };
	const yMax = $derived(Math.max(Math.pow(aBase, THI), 2) * 1.08);
	const cx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - TLO)) / (THI - TLO);
	const cy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * v) / yMax;

	function curve(f: (t: number) => number): string {
		const n = 140;
		let d = '';
		for (let i = 0; i <= n; i++) {
			const t = TLO + ((THI - TLO) * i) / n;
			d += `${i === 0 ? 'M' : 'L'}${cx(t).toFixed(2)},${cy(f(t)).toFixed(2)}`;
		}
		return d;
	}

	/** A base barely above 1 needs a very long time to reach 2 — then only the readout speaks. */
	const onScreen = $derived(toTwo <= THI);
	const solid = $derived(curve((t) => Math.pow(aBase, t)));
	const dashed = $derived(curve((t) => Math.pow(E, probe.limit * t)));

	/* --- right panel: the constant as a function of the base ------------------- */
	const RW = 300;
	const RPAD = { l: 34, r: 14, t: 30, b: 34 };
	const C_HI = 2.6;
	const rx = (v: number) => RPAD.l + ((RW - RPAD.l - RPAD.r) * (v - A_LO)) / (A_HI - A_LO);
	const ry = (v: number) => H - RPAD.b - ((H - RPAD.t - RPAD.b) * v) / C_HI;
	const trail = $derived(constantCurve(A_LO, A_HI, 160));
	const pathC = $derived(
		trail
			.map((p, i) => `${i === 0 ? 'M' : 'L'}${rx(p.a).toFixed(2)},${ry(p.value).toFixed(2)}`)
			.join(' ')
	);
</script>

<figure class="findeuler my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="蓝色实线是 y = a^t（a = {num(
				aBase,
				3
			)}），红色虚线是 e 的 (ln a) t 次方，两条完全重合；底数长到高度 2 需要 t = {num(toTwo, 4)}"
		>
			<defs>
				<clipPath id="fe-curve">
					<rect x={PAD.l} y={PAD.t - 4} width={W - PAD.l - PAD.r} height={H - PAD.b - PAD.t + 6} />
				</clipPath>
			</defs>
			<line x1={PAD.l} y1={cy(0)} x2={W - PAD.r} y2={cy(0)} class="axis" />
			<!-- the height the source asks about: 「多久长到 2」 -->
			<line x1={PAD.l} y1={cy(2)} x2={W - PAD.r} y2={cy(2)} class="target" />

			<g clip-path="url(#fe-curve)">
				<path d={solid} class="curve" />
				<path d={dashed} class="twin" />
				{#if onScreen}
					<line x1={cx(toTwo)} y1={cy(0)} x2={cx(toTwo)} y2={cy(2)} class="guide" />
					<circle cx={cx(toTwo)} cy={cy(2)} r="3.6" class="dot" />
				{/if}
			</g>

			<!-- top-left: the curve always climbs away to the upper right, so this corner stays free -->
			<text x={PAD.l + 2} y={PAD.t + 4} class="lab twin-lab"> e^(ln a · t) 与 a^t 重合 </text>
			<text x={PAD.l + 2} y={PAD.t + 18} class="lab accent">
				ln a = {num(probe.limit, 6)}
			</text>
			<text x={W - PAD.r} y={H - 6} class="lab faint" text-anchor="end">
				{onScreen ? `长到高度 2 需要 t = ${num(toTwo, 6)}` : '要到高度 2：t 已经超出画面'}
			</text>
			<text x={PAD.l + 2} y={cy(2) - 5} class="lab faint"> 高度 2 </text>
		</svg>

		<svg
			viewBox="0 0 {RW} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="常数是底数的函数：曲线 ln a，水平虚线是常数 1，竖直虚线是 e = 2.718；当前底数 {num(
				aBase,
				3
			)} 的常数为 {num(probe.limit, 4)}"
		>
			<line x1={RPAD.l} y1={ry(0)} x2={RW - RPAD.r} y2={ry(0)} class="axis" />
			<!-- the line we are hunting: a constant of exactly 1 means slope = height -->
			<line x1={RPAD.l} y1={ry(1)} x2={RW - RPAD.r} y2={ry(1)} class="one" />
			<!-- under the line at the far right: at the left end the ln curve sits right on top of it -->
			<text x={RW - RPAD.r} y={ry(1) + 13} class="lab one-lab" text-anchor="end">
				常数 = 1：斜率就是高度
			</text>
			<!-- and the base that reaches it -->
			<line x1={rx(E)} y1={ry(0)} x2={rx(E)} y2={ry(C_HI * 0.92)} class="guide" />
			<text x={rx(E) + 4} y={ry(C_HI * 0.92) + 10} class="lab one-lab">
				e = {num(E, 6)}…
			</text>

			<path d={pathC} class="curve" />
			<line x1={rx(aBase)} y1={ry(0)} x2={rx(aBase)} y2={ry(probe.limit)} class="cursor" />
			<circle cx={rx(aBase)} cy={ry(probe.limit)} r="3.8" class="dot" />
			<!-- where the demo's preset bases sit on this curve -->
			{#each LIST as b (b.id)}
				<circle cx={rx(b.a)} cy={ry(Math.log(b.a))} r="1.9" class="tick" />
			{/each}

			<text x={RPAD.l} y={RPAD.t - 16} class="lab"> 那个常数，作为底数的函数 </text>
			<text x={RPAD.l + 2} y={RPAD.t - 4} class="lab accent">
				此刻 ln a = {num(probe.limit, 6)}
			</text>
			<text x={RPAD.l} y={H - 6} class="lab faint">
				底数从 {num(A_LO, 2)} 到 {num(A_HI, 1)}；ln e = 1，ln 2 = {num(LN2, 4)}
			</text>
		</svg>
	</div>

	<ol class="statements my-3">
		<li>
			底数 a = {num(aBase, 4)}：量到的常数 (a^dt − 1) ÷ dt = {num(probe.constant, 6)}（dt = {trim(
				dT
			)}）→ 极限 ln a =
			{num(probe.limit, 6)}
		</li>
		<li>
			斜率 = 高度 × 那个常数。要让斜率正好等于高度，常数必须是 1 —— 此刻 |ln a − 1| = {num(
				probe.offOne,
				6
			)}
		</li>
		{#if nearE}
			<li class="tone-good">
				差不到 0.01 了：你正站在 e = 2.718281828… 上 —— 唯一一个导数等于自己的底数
			</li>
		{:else}
			<li class="tone-junk">
				把底数滑杆往 {probe.limit < 1 ? '右' : '左'}拖，一直拖到常数为 1：那个位置就是 e
			</li>
		{/if}
		<li class="tone-good">
			换底只是水平缩放：a^t = e^({num(probe.limit, 6)}·t) ⇒ (a^t)′ = ln a · a^t —— 第 5
			章的链式法则，一步到位
		</li>
		<li>
			e^t 长到高度 2 要 t = ln 2 = {num(LN2, 6)}；底数 {num(aBase, 3)} 长到 2 要 ln 2 ÷ ln a = {num(
				toTwo,
				6
			)} —— 同一个常数，两种问法
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>底数 a = {num(aBase, 4)}</span>
			<input
				type="range"
				min={A_LO}
				max={A_HI}
				step="0.001"
				value={aBase}
				aria-label="指数函数的底数 a"
				oninput={(e) => (aBase = Number(e.currentTarget.value))}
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
			<button
				class="ctrl"
				class:on={Math.abs(b.a - aBase) < 1e-9}
				onclick={() => pick(b)}
				title={b.note}
			>
				{b.name}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.findeuler {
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

	/* the e-form of the same function, drawn over the base-a curve to prove they coincide */
	.twin {
		fill: none;
		stroke: var(--red);
		stroke-width: 1.6;
		stroke-dasharray: 5 4;
	}

	.target,
	.one {
		stroke: var(--fg-muted);
		stroke-width: 1;
		stroke-dasharray: 4 3;
	}

	.one {
		stroke: var(--red);
	}

	.guide {
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}

	.cursor {
		stroke: var(--accent);
		stroke-width: 1.2;
	}

	.dot {
		fill: var(--accent);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.tick {
		fill: var(--fg-faint);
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

	.twin-lab,
	.one-lab {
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
