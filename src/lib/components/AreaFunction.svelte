<script lang="ts">
	/**
	 * The other half of calculus chapter 1: the area function.
	 *
	 * A(x) is defined as the area under a curve from 0 to x — that is all we
	 * assume we know about it. Nudging the right end by dx adds a sliver dA, and
	 * the sliver is almost a rectangle of height f(x), so dA/dx ≈ f(x). The zoom
	 * panel stretches only the horizontal axis, so what you see there is the real
	 * gap between the sliver and the rectangle that stands in for it: shrink dx
	 * and the ratio dA/dx walks onto f(x). That is the fundamental theorem
	 * arriving before anybody has said the word "limit".
	 */
	let { x = 3, caption = '' }: { x?: number; caption?: string } = $props();

	type Curve = {
		id: string;
		button: string;
		/** Plain-text form of f(t), for prose and readouts (no LaTeX in props). */
		name: string;
		/** Closed form of A(x) = ∫₀ˣ f, used to state the exact numbers. */
		closedForm: string;
		f: (t: number) => number;
		F: (v: number) => number;
		xmax: number;
		ymax: number;
	};

	const CURVES: Curve[] = [
		{
			id: 'square',
			button: 'f(t) = t²',
			name: 't²',
			closedForm: 'x³ ÷ 3',
			f: (t) => t * t,
			F: (v) => (v * v * v) / 3,
			xmax: 3,
			ymax: 9.6
		},
		{
			id: 'ramp',
			button: 'f(t) = 2t',
			name: '2t',
			closedForm: 'x²',
			f: (t) => 2 * t,
			F: (v) => v * v,
			xmax: 3,
			ymax: 7.2
		},
		{
			id: 'flat',
			button: 'f(t) = 4',
			name: '4',
			closedForm: '4x',
			f: () => 4,
			F: (v) => 4 * v,
			xmax: 3,
			ymax: 4.8
		}
	];

	/** dx choices, coarse → fine; the slider is an index so arrows reach both ends. */
	const DX = [0.5, 0.25, 0.1, 0.05, 0.01, 0.001];

	/** Opening right endpoint, seeded through a closure (a bare prop read into
	 *  `$state(...)` would only ever capture its first value — Svelte warns). */
	const seed = () => Math.max(0, Math.min(CURVES[0].xmax, x));

	let curveId = $state('square');
	let at = $state(seed());
	let dxi = $state(4);

	const curve = $derived(CURVES.find((c) => c.id === curveId) ?? CURVES[0]);
	const dx = $derived(DX[dxi]);
	/** A little head-room past xmax so a strip parked at the far end still fits. */
	const view = $derived(curve.xmax + 0.6);

	const W = 320;
	const H = 240;
	const PAD = { l: 34, r: 12, t: 16, b: 28 };
	/** Zoom panel: same strip with the x axis stretched to the whole box. */
	const ZW = 300;

	const ax = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * v) / view;
	const ay = (h: number) => H - PAD.b - ((H - PAD.t - PAD.b) * h) / curve.ymax;

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits);
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6);
	}

	const fx = $derived(curve.f(at));
	const area = $derived(curve.F(at));
	const dA = $derived(curve.F(at + dx) - curve.F(at));
	/** The whole point: this ratio is what walks onto f(x) as dx shrinks. */
	const ratio = $derived(dA / dx);
	const diff = $derived(Math.abs(ratio - fx));
	/** A constant curve trades a sliver for an identical rectangle — no error at all. */
	const matches = $derived(diff <= 1e-9 * Math.max(1, Math.abs(fx)));

	const curvePath = () => {
		let d = '';
		for (let i = 0; i <= 120; i += 1) {
			const t = (view * i) / 120;
			d += `${i === 0 ? 'M' : 'L'}${ax(t).toFixed(2)},${ay(curve.f(t)).toFixed(2)}`;
		}
		return d;
	};

	/** A(x): everything under the curve from 0 to x. */
	const areaPath = () => {
		let d = `M${ax(0).toFixed(2)},${ay(0).toFixed(2)}`;
		for (let i = 0; i <= 80; i += 1) {
			const t = (at * i) / 80;
			d += `L${ax(t).toFixed(2)},${ay(curve.f(t)).toFixed(2)}`;
		}
		return `${d}L${ax(at).toFixed(2)},${ay(0).toFixed(2)}Z`;
	};

	/** The sliver dA, between the curve and the axis, from x to x + dx. */
	const sliverPath = () => {
		let d = `M${ax(at).toFixed(2)},${ay(0).toFixed(2)}`;
		for (let i = 0; i <= 16; i += 1) {
			const t = at + (dx * i) / 16;
			d += `L${ax(t).toFixed(2)},${ay(curve.f(t)).toFixed(2)}`;
		}
		return `${d}L${ax(at + dx).toFixed(2)},${ay(0).toFixed(2)}Z`;
	};

	/* Zoom panel geometry: x stretched to fill, y kept honest around f(x). */
	const zoom = $derived.by(() => {
		const right = curve.f(at + dx);
		const lo = Math.min(fx, right);
		const hi = Math.max(fx, right);
		const pad = Math.max((hi - lo) * 0.35, fx * 0.02, 1e-9);
		const y0 = lo - pad;
		const y1 = hi + pad;
		const zx = (t: number) => ((t - at) / dx) * (ZW - PAD.r);
		const zy = (h: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (h - y0)) / (y1 - y0);
		let arc = `M${zx(at).toFixed(2)},${zy(fx).toFixed(2)}`;
		for (let i = 1; i <= 40; i += 1) {
			const t = at + (dx * i) / 40;
			arc += `L${zx(t).toFixed(2)},${zy(curve.f(t)).toFixed(2)}`;
		}
		const gap = `${arc}L${zx(at + dx).toFixed(2)},${zy(fx).toFixed(2)}L${zx(at).toFixed(2)},${zy(fx).toFixed(2)}Z`;
		return { zx, zy, arc, gap, baseline: zy(fx), rightEdge: ZW - PAD.r };
	});

	function pickCurve(id: string) {
		curveId = id;
		const next = CURVES.find((c) => c.id === id);
		if (next && at > next.xmax) at = next.xmax;
	}
</script>

<figure class="areafn my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="曲线 f(t) = {curve.name} 下的面积 A({trim(at)})，右端被推动 dx = {trim(
				dx
			)} 后多出一条 dA"
		>
			{#each [1, 2, 3] as k (k)}
				<line x1={ax(k)} y1={PAD.t} x2={ax(k)} y2={H - PAD.b} class="grid" />
			{/each}
			<path d={areaPath()} class="area" />
			<path d={sliverPath()} class="sliver" />
			<!-- the rectangle standing in for the sliver: height f(x), width dx -->
			<rect
				x={ax(at)}
				y={ay(fx)}
				width={Math.max(0.6, ax(at + dx) - ax(at))}
				height={ay(0) - ay(fx)}
				class="standin"
			/>
			<path d={curvePath()} class="graph" />
			<line x1={ax(0)} y1={ay(0)} x2={ax(view)} y2={ay(0)} class="axis" />
			<line x1={ax(0)} y1={ay(0)} x2={ax(0)} y2={PAD.t} class="axis" />
			<line x1={ax(at)} y1={ay(0)} x2={ax(at)} y2={ay(fx)} class="guide" />
			<circle cx={ax(at)} cy={ay(fx)} r="3.5" class="dot" />
			{#if at > 0.75}
				<text x={ax(at / 2)} y={ay(0) - 12} class="ticklabel" text-anchor="middle">
					A({trim(at)})
				</text>
			{/if}
			<!-- top-left is the one corner no preset's curve ever reaches -->
			<text x={ax(0) + 6} y={PAD.t + 6} class="ticklabel">f(t) = {curve.name}</text>
			{#each [1, 2, 3] as k (k)}
				<text x={ax(k)} y={H - 10} class="ticklabel" text-anchor="middle">{k}</text>
			{/each}
		</svg>

		<svg
			viewBox="0 0 {ZW} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="条带放大：横轴拉宽后，真实的曲边条带与高为 f(x) 的矩形之间的缝隙"
		>
			<path d={zoom.gap} class="gap" />
			<line x1="0" y1={zoom.baseline} x2={zoom.rightEdge} y2={zoom.baseline} class="standin-line" />
			<path d={zoom.arc} class="graph" />
			<text x={6} y={PAD.t + 6} class="ticklabel">放大：只拉宽横轴，纵轴不动</text>
			<text x={zoom.rightEdge - 4} y={H - 10} class="ticklabel" text-anchor="end">
				x 到 x + dx（{trim(dx)}）
			</text>
			<!-- every preset is non-decreasing, so the gap sits above the line and the label goes below -->
			<text x={6} y={zoom.baseline + 16} class="ticklabel">矩形高 f(x) = {trim(fx)}</text>
		</svg>
	</div>

	<ul class="statements my-3 flex flex-col gap-1">
		<li>
			面积函数 A(x) = {curve.closedForm}，右端点 x = {trim(at)} ⇒ A({trim(at)}) =
			<strong>{num(area)}</strong>
		</li>
		<li>曲线在 x = {trim(at)} 处的高度 f(x) = <strong>{trim(fx)}</strong></li>
		<li>dA = A({trim(at + dx)}) − A({trim(at)}) = <strong>{num(dA, 6)}</strong></li>
		<li>矩形代替它：f(x)·dx = {trim(fx)} × {trim(dx)} = {num(fx * dx, 6)}</li>
		{#if matches}
			<li class="tone-good">
				dA ÷ dx = <strong>{num(ratio)}</strong>，不偏不倚就是 f(x)——常函数的条带本来就是矩形。
			</li>
		{:else if fx !== 0}
			<li>
				dA ÷ dx = <strong>{num(ratio)}</strong>，与 f(x) = {trim(fx)} 差
				{((diff / Math.abs(fx)) * 100).toFixed(2)}%
			</li>
		{:else}
			<li>
				dA ÷ dx = <strong>{num(ratio, 6)}</strong>，而 f(0) = 0，差 {num(diff, 6)}（把 dx
				调小它就贴住 0）
			</li>
		{/if}
	</ul>

	<div class="controls">
		<label class="slider">
			<span>右端点 x = {trim(at)}</span>
			<input
				type="range"
				min="0"
				max={curve.xmax}
				step="0.25"
				value={Math.min(at, curve.xmax)}
				aria-label="面积函数的右端点 x"
				oninput={(e) => (at = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>推动量 dx = {trim(dx)}</span>
			<input
				type="range"
				min="0"
				max={DX.length - 1}
				step="1"
				value={dxi}
				aria-label="dx 大小，从 0.5 到 0.001"
				oninput={(e) => (dxi = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each CURVES as c (c.id)}
			<button class={['ctrl', { on: c.id === curveId }]} onclick={() => pickCurve(c.id)}>
				{c.button}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.areafn {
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

	.grid {
		stroke: var(--border-soft);
		stroke-width: 1;
		opacity: 0.6;
	}

	.area {
		fill: color-mix(in oklab, var(--accent) 18%, transparent);
		stroke: none;
	}

	.sliver {
		fill: color-mix(in oklab, var(--red) 55%, transparent);
		stroke: none;
	}

	/* Height f(x), width dx: the rectangle the sliver is being traded for. */
	.standin {
		fill: none;
		stroke: var(--fg);
		stroke-width: 1.3;
		stroke-dasharray: 5 4;
	}

	.gap {
		fill: var(--red);
		opacity: 0.35;
		stroke: none;
	}

	.standin-line {
		stroke: var(--fg);
		stroke-width: 1.3;
		stroke-dasharray: 5 4;
	}

	.graph {
		fill: none;
		stroke: var(--fg);
		stroke-width: 2;
	}

	.axis,
	.guide {
		stroke: var(--fg-faint);
		stroke-width: 1.2;
	}

	.guide {
		stroke-dasharray: 3 3;
	}

	.dot {
		fill: var(--accent);
	}

	.ticklabel {
		fill: var(--fg-faint);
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
