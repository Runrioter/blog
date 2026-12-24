<script lang="ts">
	/**
	 * Chapter 2 of the calculus series, second half: the derivative is itself a
	 * function.
	 *
	 * The top band is a distance curve s(t) with the tangent at one point; the
	 * bottom band is what you get by doing the speedometer's arithmetic — one real
	 * nudge dt, then rise over run — at *every* input and connecting the answers.
	 * Dragging the point walks both bands together, which is the whole claim: the
	 * height of the lower curve at t is the slope of the upper one there.
	 *
	 * |x| makes the limit matter rather than decorate: its slope graph is a step
	 * with a gap, so the two branches never agree and s′ has no value at 0. The
	 * smoothed corner keeps a derivative everywhere yet swings from −1 to +1 over a
	 * hair's width — the kink may be invisible under a magnifier without being gone.
	 */
	import { calcCurves, forwardRatio } from '#lib/curves.ts';

	let {
		preset = 'cube',
		t = 1,
		caption = ''
	}: { preset?: string; t?: number; caption?: string } = $props();

	const CURVES = calcCurves;

	/** The nudge a computer would actually use to measure slopes. */
	const DT = 0.001;

	/** Opening state, seeded through a closure (a bare prop read into `$state(...)`
	 *  only captures its first value — Svelte warns about that). */
	const seed = () => ({ id: preset, at: preset === 'cube' ? Math.max(0, t) : 0 });
	let curveId = $state(seed().id);
	let at = $state(seed().at);

	const curve = $derived(CURVES.find((c) => c.id === curveId) ?? CURVES[0]);

	const W = 340;
	const PAD = { l: 38, r: 12, t: 16, b: 26 };
	const TOP_H = 150;
	const GAP = 46;
	const BOT_H = 116;
	const H = PAD.t + TOP_H + GAP + BOT_H + PAD.b;
	const TOP_TOP = PAD.t;
	const BOT_TOP = PAD.t + TOP_H + GAP;

	const ax = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - curve.xmin)) / span;
	const ay = (v: number) => TOP_TOP + (TOP_H * (curve.ymax - v)) / yspan;
	const by = (v: number) => BOT_TOP + (BOT_H * (dRange.max - v)) / (dRange.max - dRange.min);

	const span = $derived(curve.xmax - curve.xmin);
	const yspan = $derived(curve.ymax - curve.ymin);

	/**
	 * Slope at one input: the closed form when there is one, otherwise a real
	 * difference quotient — away from a corner it reports ±1 however you measure.
	 */
	const slopeAt = (v: number) => (curve.df ? curve.df(v) : forwardRatio(curve.f, v, 1e-6));

	/** Vertical room the slope graph needs, sampled off those slopes. */
	const dRange = $derived(
		(() => {
			let lo = Infinity;
			let hi = -Infinity;
			for (let i = 0; i <= 120; i += 1) {
				const d = slopeAt(curve.xmin + (span * i) / 120);
				lo = Math.min(lo, d);
				hi = Math.max(hi, d);
			}
			const pad = Math.max((hi - lo) * 0.12, 0.15);
			return { min: lo - pad, max: hi + pad };
		})()
	);

	const fy = $derived(curve.f(at));
	const measured = $derived(forwardRatio(curve.f, at, DT));
	const exactSlope = $derived(curve.df ? curve.df(at) : null);

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits);
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6);
	}

	/** Canvas labels stay short: at most two decimals, no trailing zeros. */
	function short(v: number): string {
		return String(Math.round(v * 100) / 100);
	}

	const curvePath = () => {
		let d = '';
		for (let i = 0; i <= 140; i += 1) {
			const v = curve.xmin + (span * i) / 140;
			d += `${i === 0 ? 'M' : 'L'}${ax(v).toFixed(2)},${ay(curve.f(v)).toFixed(2)}`;
		}
		return d;
	};

	/**
	 * Slope graph, split at a corner: the two branches are drawn apart and each
	 * ends in an open circle, because there is no slope to plot between them.
	 */
	const slopePaths = () => {
		const cut = curve.corner;
		const parts: string[] = [];
		let from = curve.xmin;
		const stops = cut === undefined ? [curve.xmax] : [cut - 0.02, curve.xmax];
		for (const stop of stops) {
			let d = '';
			const steps = Math.max(8, Math.round((140 * (stop - from)) / span));
			for (let i = 0; i <= steps; i += 1) {
				const v = from + ((stop - from) * i) / steps;
				d += `${i === 0 ? 'M' : 'L'}${ax(v).toFixed(2)},${by(slopeAt(v)).toFixed(2)}`;
			}
			parts.push(d);
			from = stop + 0.04;
		}
		return parts;
	};

	/** Where the slope graph has a hole, mark both one-sided limits as open dots. */
	const gapDots = () => {
		if (curve.corner === undefined) return [];
		const c = curve.corner;
		return [
			{ x: ax(c), y: by(slopeAt(c - 0.2)), label: '左极限' },
			{ x: ax(c), y: by(slopeAt(c + 0.2)), label: '右极限' }
		];
	};

	/** Tangent through (at, s(at)) — a plain derived value, since markup cannot put
	 *  an {@const} directly inside an <svg>. */
	const tangentLine = $derived.by(() => {
		const slope = exactSlope ?? 0;
		const left = fy + slope * (curve.xmin - at);
		const right = fy + slope * (curve.xmax - at);
		return `${ax(curve.xmin)},${ay(left)} ${ax(curve.xmax)},${ay(right)}`;
	});

	/** At a corner there is no tangent: draw the two one-sided rays instead. */
	const rayLines = $derived.by(() => {
		const h = span / 120;
		const left = (curve.f(at) - curve.f(at - h)) / h;
		const right = (curve.f(at + h) - curve.f(at)) / h;
		return {
			left: `${ax(curve.xmin)},${ay(fy + left * (curve.xmin - at))} ${ax(at)},${ay(fy)}`,
			right: `${ax(at)},${ay(fy)} ${ax(curve.xmax)},${ay(fy + right * (curve.xmax - at))}`,
			labelY: TOP_TOP + TOP_H / 2
		};
	});

	function pick(id: string) {
		curveId = id;
		const next = CURVES.find((c) => c.id === id);
		if (!next) return;
		at = next.corner !== undefined || next.id === 'rounded' ? 0 : 1;
	}
</script>

<figure class="slopecurve my-10">
	<div class="board">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="上：s = {curve.name} 与其在 {trim(at)} 处的切线；下：逐点斜率连成的 s′ 曲线"
		>
			<!-- ── top band: the function itself ─────────────────────────── -->
			<line x1={PAD.l} y1={ay(0)} x2={W - PAD.r} y2={ay(0)} class="axis" />
			<path d={curvePath()} class="graph" />
			{#if exactSlope !== null}
				<polyline points={tangentLine} class="tangent" />
			{:else}
				<polyline points={rayLines.left} class="tangent-left" />
				<polyline points={rayLines.right} class="tangent-right" />
			{/if}
			<text x={PAD.l + 4} y={TOP_TOP + 10} class="ticklabel">s = {curve.name}</text>

			<!-- ── bottom band: the slope at every input ───────────────────── -->
			<line x1={PAD.l} y1={by(0)} x2={W - PAD.r} y2={by(0)} class="axis" />
			{#each slopePaths() as d (d)}
				<path {d} class="slope" />
			{/each}
			{#each gapDots() as dot (dot.label)}
				<circle cx={dot.x} cy={dot.y} r="4" class="gap-dot" />
			{/each}
			<text x={PAD.l + 4} y={BOT_TOP + 10} class="ticklabel">
				s′（每个 {curve.variable} 处的 Δs ÷ dt）
			</text>

			<!-- ── the shared rule that ties the two bands together ────────── -->
			<line x1={ax(at)} y1={TOP_TOP} x2={ax(at)} y2={BOT_TOP + BOT_H} class="rule" />
			<circle cx={ax(at)} cy={ay(fy)} r="4" class="dot" />
			{#if exactSlope !== null}
				<circle cx={ax(at)} cy={by(exactSlope)} r="4.5" class="dot dot-slope" />
				<text x={ax(at) + 7} y={by(exactSlope) - 6} class="ticklabel label-strong">
					{short(exactSlope)}
				</text>
			{:else}
				<text x={ax(at) + 7} y={rayLines.labelY} class="ticklabel label-strong">尖点</text>
			{/if}
			<text x={W - PAD.r - 2} y={H - 8} class="ticklabel" text-anchor="end">{curve.variable}</text>
		</svg>
	</div>

	<ul class="statements my-3 flex flex-col gap-1">
		<li>
			s({trim(at)}) = {num(fy, 6)}，s({trim(at + DT)}) = {num(curve.f(at + DT), 6)}（dt =
			{trim(DT)}）
		</li>
		<li>
			电脑这么量：Δs ÷ dt = <strong>{num(measured, 6)}</strong>
		</li>
		{#if exactSlope !== null}
			<li>
				逐点连起来就是下面那条曲线 {curve.dfName}，此刻 s′({trim(at)}) =
				<strong>{trim(exactSlope)}</strong> —— 上图的斜率，下图的高度。
			</li>
			{#if curve.id === 'cube' && Math.abs(at) < 1e-9}
				<li class="tone-good">
					斜率恰好是 0：车在 t = 0「没在动」吗？0 → 0.1 秒之间它确实走了 {trim(0.1 ** 3)} m，只是相对
					0.1 秒来说小得可以（平均 {num(0.1 ** 3 / 0.1, 4)} m/s）。
				</li>
			{:else if curve.id === 'rounded'}
				<li class="tone-good">
					磨圆的尖角处处有导数：斜率从 {num(slopeAt(curve.xmin))} 一路换到
					{num(slopeAt(curve.xmax))}，只是在 0 附近换得极快。
				</li>
			{:else}
				<li class="tone-good">
					把 {curve.variable} 拖一拖：上图的切线一斜，下图的红点立刻跟着上下走。
				</li>
			{/if}
		{:else}
			<li class="tone-bad">
				下面这条曲线在 0 处<strong>断成两截</strong>：左支恒为 {trim(slopeAt(curve.xmin))}、右支恒为
				{trim(slopeAt(curve.xmax))}，中间那个空心点上没有值 ⇒ s′(0) 不存在。
			</li>
			<li>这就是为什么导数定义为「比值趋近的值」，而不是某一次具体的 Δs ÷ dt。</li>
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
		<div class="flex flex-wrap items-center gap-2 self-end">
			{#each CURVES as c (c.id)}
				<button class={['ctrl', { on: c.id === curveId }]} onclick={() => pick(c.id)}>
					{c.button}
				</button>
			{/each}
		</div>
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.slopecurve {
		max-width: 34rem;
		margin-left: auto;
		margin-right: auto;
	}

	/* one svg, two bands: the shared x axis must line up exactly */
	.board {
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

	.tangent {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.8;
	}

	.tangent-left,
	.tangent-right {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.8;
		stroke-dasharray: 7 4;
	}

	.slope {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2.2;
	}

	.gap-dot {
		fill: var(--bg-panel);
		stroke: var(--accent);
		stroke-width: 1.8;
	}

	.rule {
		stroke: var(--fg-faint);
		stroke-width: 1.2;
		stroke-dasharray: 3 4;
	}

	.axis {
		stroke: var(--fg-faint);
		stroke-width: 1.2;
		opacity: 0.85;
	}

	.dot {
		fill: var(--accent);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.dot-slope {
		fill: var(--red);
	}

	/* same knockout halo as the secant demo: labels may sit on top of a curve */
	.ticklabel {
		fill: var(--fg-faint);
		stroke: var(--bg-panel);
		stroke-width: 3;
		paint-order: stroke fill;
		font-family: var(--font-mono);
		font-size: 11px;
	}

	.label-strong {
		fill: var(--fg-muted);
		font-weight: 700;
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

	.tone-bad {
		color: var(--red);
	}

	.controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0.4rem 1rem;
		align-items: end;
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
