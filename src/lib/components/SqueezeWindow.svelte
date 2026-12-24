<script lang="ts">
	/**
	 * Chapter 9's second figure: the definition's rectangle, drawn honestly — including the part every
	 * textbook glosses over, that a symmetric window gives an **asymmetric** interval of outputs.
	 *
	 * Push the window |x − a| ≤ δ and measure both edges against the alleged limit. For chapter 8's
	 * quotient g(x) = ((2+x)³ − 8) ÷ x the graph is 12 + 6x + x², so at ±δ the two edges sit 6δ + δ² above
	 * 12 and 6δ − δ² below it: never equal, always the right-hand one binding. Solving "right edge touches
	 * the band" is exactly where √(9 + ε) − 3 came from — the closed form chapter 8 quoted without proof.
	 *
	 * The button at the bottom lights up the hole itself (f(0) = 500). Nothing measurable moves: the
	 * window's spread, both edges and the verdict are all computed with that input excluded, which is
	 * what "0 < |x − a|" buys. The point is drawn off-scale on purpose — no y-domain here will ever be
	 * wide enough for it, and that is the whole joke.
	 */
	import {
		EPS_RULER,
		RANGE_PRESETS,
		fitsBand,
		maxDeltaForBand,
		spread,
		type RangePreset
	} from '#lib/ranges.ts';

	const LIST = RANGE_PRESETS.filter((p) => p.id !== 'reciprocal');

	let { preset = RANGE_PRESETS[0], caption = '' }: { preset?: RangePreset; caption?: string } =
		$props();

	/** one knob for the window, on a fine log ladder so "one notch smaller" always exists */
	const WINDOWS = [0.4, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];

	// defaults are the row the article quotes: δ = 0.02 puts the edges +0.120400 above and −0.119600 below
	const seed = () => ({ id: preset.id, eps: EPS_RULER.indexOf(0.1), at: WINDOWS.indexOf(0.02) });
	let fnId = $state(seed().id);
	let epsIndex = $state(seed().eps);
	let winIndex = $state(seed().at);
	/** filling the hole with a value, to prove the definition never looks at that input */
	let filled = $state(false);
	const FILL = 500;

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const delta = $derived(WINDOWS[winIndex]);
	const epsilon = $derived(EPS_RULER[epsIndex]);
	const s = $derived(spread(active, delta));
	const ok = $derived(fitsBand(active, delta, epsilon));
	/** strict yardstick: inside the band, not merely narrower than 2ε — see `maxDeltaForBand` */
	const room = $derived(maxDeltaForBand(active, epsilon));

	function pick(next: RangePreset) {
		fnId = next.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/* --- the rectangle picture --------------------------------------------------------------- */
	const W = 330;
	const H = 250;
	const PAD = { l: 16, r: 14, t: 18, b: 30 };
	/** how far left and right of a we look: a little past the widest window the slider offers */
	const half = $derived(active.deltaMax * 1.18);
	const xMin = $derived(active.at - half);
	const xMax = $derived(active.at + half);

	/** the curve's own heights over the drawn x-range, plus the demanded band so nothing is cropped */
	const frame = $derived.by(() => {
		let lo = active.limit === null ? 0 : active.limit - epsilon;
		let hi = active.limit === null ? 1 : active.limit + epsilon;
		for (let i = 0; i <= 240; i++) {
			const x = xMin + ((xMax - xMin) * i) / 240;
			if (Math.abs(x - active.at) < 1e-7) continue;
			const v = active.f(x);
			if (!Number.isFinite(v)) continue;
			if (v < lo) lo = v;
			if (v > hi) hi = v;
		}
		const pad = (hi - lo) * 0.08 || 1;
		return { lo: lo - pad, hi: hi + pad };
	});
	const px = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - xMin)) / (xMax - xMin);
	const py = (v: number) =>
		H - PAD.b - ((H - PAD.t - PAD.b) * (v - frame.lo)) / (frame.hi - frame.lo);

	const curve = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 260; i++) {
			const x = xMin + ((xMax - xMin) * i) / 260;
			if (Math.abs(x - active.at) < 1e-7) continue;
			const v = active.f(x);
			if (!Number.isFinite(v)) continue;
			d += `${d === '' ? 'M' : 'L'}${px(x).toFixed(2)},${py(v).toFixed(2)}`;
		}
		return d;
	});

	/** labels for the two measured edges, nudged apart when the window is tiny */
	const yTop = $derived(py(s.max));
	const yBottom = $derived(py(s.min));
	const bump = $derived(Math.abs(yTop - yBottom) < 13 ? (yTop <= yBottom ? -7 : 7) : 0);
</script>

<figure class="squeeze my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="{active.name} 在 x = {num(active.at, 0)} 处：把窗口收到 |x − a| ≤ {num(
				delta,
				4
			)}，窗口里的输出横跨 {num(s.min, 6)} … {num(s.max, 6)}{active.limit !== null
				? `；离 ${num(active.limit, 4)} 上沿 +${num(s.above, 6)}、下沿 −${num(Math.abs(s.below), 6)}，要求的带宽是 ±${num(epsilon, 4)}，${ok ? '装得下' : '装不下'}`
				: '；这里没有一条中线能装下它'}"
		>
			<defs>
				<clipPath id="squeeze-clip">
					<rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
				</clipPath>
			</defs>

			{#if active.limit !== null}
				<!-- what the definition demands: a band of half-width ε around L -->
				<g clip-path="url(#squeeze-clip)">
					<rect
						x={PAD.l}
						y={py(active.limit + epsilon)}
						width={W - PAD.l - PAD.r}
						height={Math.abs(py(active.limit + epsilon) - py(active.limit - epsilon))}
						class="band"
					/>
				</g>
				<line x1={PAD.l} y1={py(active.limit)} x2={W - PAD.r} y2={py(active.limit)} class="mid" />
			{/if}

			<!-- the window we are allowed to choose, drawn around a (the input itself excluded) -->
			<rect
				x={px(active.at - delta)}
				y={PAD.t}
				width={Math.max(px(active.at + delta) - px(active.at - delta), 1)}
				height={H - PAD.t - PAD.b}
				class="window"
			/>

			<g clip-path="url(#squeeze-clip)">
				<path d={curve} class="curve" />
				<!-- the two heights that actually decide everything -->
				<line x1={px(active.at - delta)} y1={yTop} x2={W - PAD.r} y2={yTop} class="edge" />
				<line x1={px(active.at - delta)} y1={yBottom} x2={W - PAD.r} y2={yBottom} class="edge" />
			</g>

			<!-- the input we are approaching, and whether its value has been filled in -->
			<line x1={px(active.at)} y1={PAD.t} x2={px(active.at)} y2={H - PAD.b} class="axis" />
			{#if active.limit !== null && !filled}
				<circle cx={px(active.at)} cy={py(active.limit)} r="3.6" class="hole" />
			{:else if filled}
				<g>
					<line
						x1={px(active.at)}
						y1={PAD.t + 8}
						x2={px(active.at)}
						y2={PAD.t + 2}
						class="fill-mark"
					/>
					<circle cx={px(active.at)} cy={PAD.t + 10} r="3.6" class="lit" />
				</g>
			{:else}
				<circle cx={px(active.at)} cy={py((s.min + s.max) / 2)} r="3.2" class="hole" />
			{/if}

			<text x={PAD.l + 2} y={PAD.t + 4} class="lab">{active.name}</text>
			{#if active.limit !== null}
				<text x={W - PAD.r} y={PAD.t + 4} class="lab target" text-anchor="end">
					中线 {num(active.limit, 4)} · 带宽 ±{num(epsilon, 4)}
				</text>
			{:else}
				<text x={W - PAD.r} y={PAD.t + 4} class="lab tone" text-anchor="end">
					没有中线：上下沿永远隔着 {num(s.width, 4)}
				</text>
			{/if}
			{#if active.limit !== null}
				<text x={W - PAD.r} y={yTop + bump - 3} class="lab edge-lab" text-anchor="end">
					上沿离中线 +{num(s.above, 6)}
				</text>
				<text x={W - PAD.r} y={yBottom + bump + 9} class="lab edge-lab" text-anchor="end">
					下沿离中线 −{num(Math.abs(s.below), 6)}
				</text>
			{:else}
				<text x={W - PAD.r} y={yTop - 3} class="lab edge-lab" text-anchor="end">
					最高 {num(s.max, 4)}
				</text>
				<text x={W - PAD.r} y={yBottom + 9} class="lab edge-lab" text-anchor="end">
					最低 {num(s.min, 4)}
				</text>
			{/if}
			<text x={PAD.l + 2} y={H - 16} class="lab faint">
				橙框 = |x − a| ≤ {num(delta, 4)}（a 本身不算）
			</text>
			{#if filled}
				<text x={PAD.l + 2} y={H - 4} class="lab faint">
					洞上那个点现在等于 {FILL}，在图外很远的地方
				</text>
			{:else}
				<text x={PAD.l + 2} y={H - 4} class="lab faint">
					x 轴：{num(xMin, 2)} … {num(xMax, 2)} · 空心圈是它没有定义的地方
				</text>
			{/if}
		</svg>

		<div class="readout">
			<p class="line">
				<span class="tag">窗口</span>
				<span class="mono">|x − {num(active.at, 0)}| ≤ {num(delta, 4)}</span>
				⇒ 输出横跨 <span class="mono accent-text">{num(s.min, 6)} … {num(s.max, 6)}</span>
			</p>
			<p class="line">
				<span class="tag">张开</span> <span class="mono">W = {num(s.width, 6)}</span>
				{#if active.widthClosedForm}
					<span class="faint-text">
						量到的——和代数给的 {num(active.widthClosedForm(delta), 6)} 一致
					</span>
				{/if}
			</p>
			<p class="line">
				<span class="tag">两边</span>
				{active.limit === null
					? `上沿 ${num(s.max, 6)}、下沿 ${num(s.min, 6)}：中间没有一条线站得住`
					: `离中线分别 +${num(s.above, 6)} 与 −${num(Math.abs(s.below), 6)} —— 两边不一样远`}
			</p>
			<p class="verdict {ok ? 'tone-good' : 'tone-junk'}">
				{active.limit === null
					? `带宽 ${num(2 * epsilon, 4)} 也救不了它：W 恒等于 ${num(s.width, 4)}`
					: ok
						? `装得下：较远的那条边离中线 ${num(Math.max(s.above, Math.abs(s.below)), 6)}，没越过 ±${num(epsilon, 4)}`
						: `装不下：把窗口再缩一格，最宽能赢的是 δ ≈ ${num(room, 6)}`}
			</p>
			<p class="hint">
				{active.limit === null
					? '于是没有哪个 L 配得上「极限」两个字——这一步甚至不需要先猜出 L。'
					: `一直是较远的那条边在卡（这一次是${s.above >= s.below ? '上' : '下'}沿）：令它正好等于 ε，解出来的就是第 8 章那条闭式 δ = √(9 + ε) − 3`}
			</p>
			<p class="hint faint">
				{filled
					? `现在 f(${num(active.at, 0)}) = ${FILL}：上面每一个数字都没变。定义写的是 0 < |x − a|，它从不看那一点。`
					: '按下面的按钮，把那个没有定义的输入填上一个数——所有读数都不会动。'}
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			先只挑一个窗口：|x − {num(active.at, 0)}| ≤ {num(delta, 4)}，其中 {num(active.at, 0)} 本身不算（这就是定义里那句
			0 &lt; |x − a|）
		</li>
		<li>
			把这个窗口能产生的所有高度摊开：{num(s.min, 6)} … {num(s.max, 6)}，宽 W = {num(s.width, 6)}
		</li>
		<li class={ok ? 'tone-good' : 'tone-junk'}>
			{active.limit === null
				? `窗口再小，这两条沿也隔着 ${num(s.width, 4)}：任何 ±ε 带子都有输不进去的时候`
				: `两条离中线的距离是 +${num(s.above, 6)} 与 −${num(Math.abs(s.below), 6)}：${ok ? `都进了 ±${num(epsilon, 4)} 的带子` : '较远那条还在带子外'} —— 窗口是对称的，输出区间从来不是`}
		</li>
		<li class="dim">
			「对任意 ε 存在
			δ」在这种图上就是一句工程话：把橙框压到能塞进蓝带为止——压得动就叫极限存在，压不动就不存在
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>窗口的一半 δ = {num(delta, 4)}</span>
			<input
				type="range"
				min="0"
				max={WINDOWS.length - 1}
				step="1"
				value={winIndex}
				aria-label="窗口的一半 delta"
				oninput={(e) => (winIndex = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>带宽的一半 ε = {num(epsilon, 4)}</span>
			<input
				type="range"
				min="0"
				max={EPS_RULER.length - 1}
				step="1"
				value={epsIndex}
				aria-label="带子的半径 epsilon"
				oninput={(e) => (epsIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as p (p.id)}
			<button class={['ctrl', { on: p.id === fnId }]} onclick={() => pick(p)} title={p.note}>
				{p.name}
			</button>
		{/each}
		<button class={['ctrl fill-btn', { on: filled }]} onclick={() => (filled = !filled)}>
			{filled ? `把 f(${num(active.at, 0)}) 重新拿掉` : `定义 f(${num(active.at, 0)}) = ${FILL}`}
		</button>
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.squeeze {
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
		stroke-width: 2.2;
	}

	/* the demanded band, and the mid-line L */
	.band {
		fill: color-mix(in oklab, var(--plot-blue) 14%, transparent);
	}

	.mid {
		stroke: var(--plot-blue);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}

	/* our window in the input direction */
	.window {
		fill: color-mix(in oklab, var(--plot-amber) 22%, transparent);
	}

	.edge {
		stroke: var(--plot-amber);
		stroke-width: 1.4;
		stroke-dasharray: 5 3;
	}

	.hole {
		fill: var(--bg-panel);
		stroke: var(--red);
		stroke-width: 2;
	}

	/* the filled-in point, parked at the top edge because no frame holds FILL */
	.fill-mark {
		stroke: var(--red);
		stroke-width: 1.4;
	}

	.lit {
		fill: var(--red);
		stroke: var(--bg-panel);
		stroke-width: 1.6;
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

	.target {
		fill: var(--plot-blue);
	}

	.edge-lab {
		fill: var(--plot-amber);
	}

	.tone {
		fill: var(--red);
	}

	.readout {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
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

	.accent-text {
		color: var(--plot-blue);
	}

	.tag {
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.faint-text {
		display: block;
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.verdict {
		margin: 0;
		font-size: 0.76rem;
		line-height: 1.55;
	}

	.tone-good {
		color: var(--accent);
	}

	.tone-junk {
		color: var(--red);
	}

	.hint {
		margin: 0;
		font-size: 0.72rem;
		line-height: 1.6;
		color: var(--fg-muted);
	}

	.hint.faint {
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

	.dim {
		color: var(--fg-faint);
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

	.fill-btn {
		border-style: dashed;
	}
</style>
