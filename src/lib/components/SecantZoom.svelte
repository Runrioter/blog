<script lang="ts">
	/**
	 * Chapter 2 of the calculus series: a secant line pivoting into a tangent.
	 *
	 * A rate of change needs two points, yet velocity at a moment wants one —
	 * that is the paradox this chapter names. The way out is the two-step move:
	 * take a *real*, finite dt (0.01, 0.001), compute the secant's rise over run,
	 * and ask what that ratio approaches as dt shrinks. Here the second point
	 * slides along with the dt slider while the right panel zooms in by the same
	 * factor — an isotropic window whose half width is 3·dt — so you watch two
	 * things happen at once: the curve straightens out, and the secant stops
	 * being distinguishable from the tangent it approaches.
	 *
	 * The two non-smooth presets are the reason "whatever it approaches" is not
	 * just decoration: a corner never straightens, and its left and right slopes
	 * disagree forever, so no slope exists at that point.
	 */
	import { calcCurves, forwardRatio, oneSided } from '#lib/curves.ts';

	let {
		preset = 'cube',
		t = 2,
		caption = ''
	}: { preset?: string; t?: number; caption?: string } = $props();

	/** The shared chapter table — same curves the slope-graph demo draws. */
	const CURVES = calcCurves;

	/** dt choices, coarse → fine; the slider is an index so arrows reach both ends. */
	const DTS = [0.5, 0.25, 0.1, 0.05, 0.01, 0.001];

	/** Opening point, seeded through a closure (a bare prop read into `$state(...)`
	 *  would only capture its first value — Svelte warns about that). */
	/** Opening state, seeded through a closure (a bare prop read into `$state(...)`
	 *  only captures its first value — Svelte warns about that). */
	const seed = () => ({ id: preset, at: preset === 'corner' ? 0 : Math.max(0, t) });
	let curveId = $state(seed().id);
	let at = $state(seed().at);
	let dti = $state(4);

	const curve = $derived(CURVES.find((c) => c.id === curveId) ?? CURVES[0]);
	const dt = $derived(DTS[dti]);
	/** At a corner the only honest question is the two one-sided slopes; the slack
	 *  covers the position slider's 0.1 quantisation. */
	const atCorner = $derived(curve.corner !== undefined && Math.abs(at - curve.corner) < 1e-6);

	const W = 320;
	const H = 240;
	const PAD = { l: 36, r: 12, t: 16, b: 26 };
	const ZW = 300;
	/** Ruler geometry for the zoom panel (a plain derived value: {@const} cannot sit
	 *  directly inside an <svg>). */
	const zoomRuler = $derived(ruler());

	const ax = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - curve.xmin)) / span;
	const ay = (v: number) => PAD.t + ((H - PAD.t - PAD.b) * (curve.ymax - v)) / yspan;

	/* Zoom panel: identical px-per-unit on both axes, so a slope measured in pixels
	 * on screen is the real slope. */
	const zpx = $derived(ZW / (6 * dt));
	const axz = (v: number) => (at - 3 * dt - v) * -zpx;
	const ayz = (v: number) => H / 2 - (v - fy) * zpx;

	/** Rise over run of the secant through (t, s(t)) and (t + dt, s(t + dt)). */
	const rise = $derived(curve.f(at + dt) - curve.f(at));
	const secantSlope = $derived(forwardRatio(curve.f, at, dt));
	const exactSlope = $derived(curve.df ? curve.df(at) : null);

	const fy = $derived(curve.f(at));
	const span = $derived(curve.xmax - curve.xmin);
	const yspan = $derived(curve.ymax - curve.ymin);

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits);
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6);
	}

	const curvePath = () => {
		let d = '';
		for (let i = 0; i <= 140; i += 1) {
			const v = curve.xmin + (span * i) / 140;
			d += `${i === 0 ? 'M' : 'L'}${ax(v).toFixed(2)},${ay(curve.f(v)).toFixed(2)}`;
		}
		return d;
	};

	/** A line of the given slope through (at, fy), drawn across the whole panel. */
	const lineOver = (
		slope: number,
		from: number,
		to: number,
		px: (v: number) => number,
		py: (v: number) => number
	) => `${px(from)},${py(fy + slope * (from - at))} ${px(to)},${py(fy + slope * (to - at))}`;

	const secantLine = $derived(lineOver(secantSlope, curve.xmin, curve.xmax, ax, ay));
	const tangentLine = $derived(
		exactSlope === null ? '' : lineOver(exactSlope, curve.xmin, curve.xmax, ax, ay)
	);

	/** Zoom window: half width 3·dt around the point, y scaled identically. */
	const zCurvePath = () => {
		let d = '';
		for (let i = 0; i <= 120; i += 1) {
			const v = at - 3 * dt + (6 * dt * i) / 120;
			d += `${i === 0 ? 'M' : 'L'}${axz(v).toFixed(2)},${ayz(curve.f(v)).toFixed(2)}`;
		}
		return d;
	};
	const zoomSecant = $derived(lineOver(secantSlope, at - 3 * dt, at + 3 * dt, axz, ayz));
	const zoomTangent = $derived(
		exactSlope === null ? '' : lineOver(exactSlope, at - 3 * dt, at + 3 * dt, axz, ayz)
	);

	/** One-sided slopes off the curve itself — a corner is exactly where they never meet. */
	const sides = $derived(oneSided(curve.f, at, dt));

	/** Ruler on the zoom panel: over 90 px of run the line climbs slope·90 px. */
	function ruler() {
		// Isotropic scaling means the pixel ratio IS the slope. Size the triangle so
		// its longer leg fills the room (a steep line then reads as a near-vertical
		// segment, which is exactly what it is) — never by squashing one axis.
		const room = H * 0.32;
		const slope = Math.abs(secantSlope) < 1e-4 ? 1e-4 : secantSlope;
		const run = Math.abs(slope) <= 1 ? room : room / Math.abs(slope);
		return { x0: ZW - PAD.r - Math.max(run, 4), y: H - 18, run, risePx: run * slope };
	}

	function pick(id: string) {
		curveId = id;
		const next = CURVES.find((c) => c.id === id);
		if (!next) return;
		// park the point on something worth looking at for this curve
		at = next.corner !== undefined ? 0 : Math.min(2, next.xmax - 0.4);
	}
</script>

<figure class="secant my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="曲线 s = {curve.name}，割线穿过 t = {trim(at)} 与 t + dt = {trim(at + dt)} 两点"
		>
			<line x1={PAD.l} y1={ay(0)} x2={W - PAD.r} y2={ay(0)} class="axis" />
			<line x1={ax(0)} y1={PAD.t} x2={ax(0)} y2={H - PAD.b} class="axis" />
			<path d={curvePath()} class="graph" />
			{#if tangentLine}
				<polyline points={tangentLine} class="tangent" />
			{/if}
			<polyline points={secantLine} class="secant" />
			<g class="rise-run">
				<line x1={ax(at)} y1={ay(fy)} x2={ax(at + dt)} y2={ay(fy)} class="run" />
				<line
					x1={ax(at + dt)}
					y1={ay(fy)}
					x2={ax(at + dt)}
					y2={ay(curve.f(at + dt))}
					class="rise"
				/>
			</g>
			<circle cx={ax(at)} cy={ay(fy)} r="4" class="dot" />
			<circle cx={ax(at + dt)} cy={ay(curve.f(at + dt))} r="4" class="dot dot-alt" />
			<text x={PAD.l + 4} y={PAD.t + 8} class="ticklabel">s = {curve.name}</text>
			<text x={W - PAD.r - 2} y={ay(0) - 6} class="ticklabel" text-anchor="end">
				{curve.variable}
			</text>
		</svg>

		<svg
			viewBox="0 0 {ZW} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="等比放大后的局部：视野宽 6 dt，曲线越来越像直线"
		>
			<path d={zCurvePath()} class="graph" />
			{#if zoomTangent}
				<polyline points={zoomTangent} class="tangent" />
			{/if}
			<polyline points={zoomSecant} class="secant" />
			<circle cx={axz(at)} cy={ayz(fy)} r="4" class="dot" />
			<g class="ruler">
				<line
					x1={zoomRuler.x0}
					y1={zoomRuler.y}
					x2={zoomRuler.x0 + zoomRuler.run}
					y2={zoomRuler.y}
				/>
				<line
					x1={zoomRuler.x0 + zoomRuler.run}
					y1={zoomRuler.y}
					x2={zoomRuler.x0 + zoomRuler.run}
					y2={Math.max(PAD.t, zoomRuler.y - zoomRuler.risePx)}
				/>
			</g>
			<text x={6} y={H - 6} class="ticklabel">放大：视野宽 6 dt = {trim(6 * dt)}</text>
			<!-- the ruler is honest only because both axes share one px-per-unit -->
			<text x={zoomRuler.x0 - 5} y={zoomRuler.y - 8} class="ticklabel" text-anchor="end">
				横 {num(zoomRuler.run, 1)} px ⇒ 纵 {num(zoomRuler.risePx, 1)} px
			</text>
		</svg>
	</div>

	<ul class="statements my-3 flex flex-col gap-1">
		<li>
			s({trim(at)}) = {trim(fy)}，s({trim(at + dt)}) = {trim(curve.f(at + dt))}
		</li>
		<li>
			割线斜率 = Δs ÷ dt = {trim(rise)} ÷ {trim(dt)} = <strong>{num(secantSlope)}</strong>
		</li>
		{#if atCorner && curve.corner !== undefined}
			<li class="tone-bad">
				这一点是尖角：左边斜率 <strong>{trim(sides.left)}</strong>、右边斜率
				<strong>{trim(sides.right)}</strong>，两个方向永远不肯汇合 ⇒ 导数不存在。
			</li>
			<li>把视野再缩小十倍也一样：这条曲线在这里永远不会变直。</li>
		{:else if exactSlope !== null}
			<li>
				切线斜率（精确）{curve.dfName} = <strong>{trim(exactSlope)}</strong>
			</li>
			<li>
				两者相差 {num(Math.abs(secantSlope - exactSlope))} —— dt 越小，割线越贴住它要趋近的那条切线。
			</li>
		{/if}
	</ul>

	<div class="controls">
		<label class="slider">
			<span>{curve.variable} = {trim(at)}</span>
			<input
				type="range"
				min={curve.xmin + 0.1}
				max={curve.xmax - 0.1}
				step="0.1"
				value={Math.min(Math.max(at, curve.xmin + 0.1), curve.xmax - 0.1)}
				aria-label="取点的横坐标"
				oninput={(e) => (at = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>dt = {trim(dt)}</span>
			<input
				type="range"
				min="0"
				max={DTS.length - 1}
				step="1"
				value={dti}
				aria-label="dt 大小，从 0.5 到 0.001"
				oninput={(e) => (dti = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each CURVES as c (c.id)}
			<button class={['ctrl', { on: c.id === curveId }]} onclick={() => pick(c.id)}>
				{c.button}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.secant {
		max-width: 42rem;
		margin-left: auto;
		margin-right: auto;
	}

	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 0.5rem;
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		padding: 0.5rem;
		background: var(--bg-panel);
	}

	.graph {
		fill: none;
		stroke: var(--fg);
		stroke-width: 2;
	}

	/* the secant through two points, and the tangent it approaches */
	.secant {
		stroke: var(--accent);
		stroke-width: 1.8;
		fill: none;
	}

	.tangent {
		stroke: var(--fg-faint);
		stroke-width: 1.4;
		stroke-dasharray: 6 5;
		fill: none;
	}

	.run,
	.rise {
		stroke: var(--red);
		stroke-width: 1.2;
		opacity: 0.8;
	}

	.dot {
		fill: var(--accent);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.dot-alt {
		fill: var(--red);
	}

	.ruler line {
		stroke: var(--fg-muted);
		stroke-width: 1.4;
	}

	.axis {
		stroke: var(--fg-faint);
		stroke-width: 1.2;
		opacity: 0.8;
	}

	/* a paper-coloured halo so readouts stay legible where they cross a line */
	.ticklabel {
		fill: var(--fg-faint);
		stroke: var(--bg-panel);
		stroke-width: 3;
		paint-order: stroke fill;
		font-family: var(--font-mono);
		font-size: 11px;
	}

	.statements {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		line-height: 1.55;
		color: var(--fg-muted);
		padding-left: 1.1rem;
	}

	.tone-bad {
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
