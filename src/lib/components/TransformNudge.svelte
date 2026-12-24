<script lang="ts">
	/**
	 * Chapter 16, first half: the derivative as a stretch factor.
	 *
	 * Two number lines, one scale. The top one holds a little cluster of five evenly spaced inputs; the
	 * bottom one holds where they land. If the images are twice as far apart, the derivative is 2 there; if
	 * they come out in the opposite order, it is negative; if they pile onto one point, it is 0.
	 *
	 * The hollow rings are where a *linear* map would put them — f(x₀) + f′(x₀)(t − x₀). Shrinking the
	 * cluster is what makes the filled dots land on the rings: the local behaviour becomes a constant
	 * stretch, which is what "the derivative at that input" means here.
	 */
	import {
		DELTAS,
		TRANSFORM_PRESETS,
		behaviour,
		clusterInputs,
		clusterOutputs,
		stretch,
		type TransformPreset
	} from '#lib/transform.ts';

	let {
		preset = TRANSFORM_PRESETS[0],
		caption = ''
	}: { preset?: TransformPreset; caption?: string } = $props();

	const LIST = TRANSFORM_PRESETS;

	// defaults are the numbers the article quotes: x² at 1, cluster half-width 0.2
	const seed = () => ({
		id: preset.id,
		delta: DELTAS.indexOf(0.2),
		// the preset's own starting input, as a slider position (x² at 1, sin at 0, 1 + 1÷x at φ)
		at: (preset.start - preset.xMin) / (preset.xMax - preset.xMin)
	});
	let fnId = $state(seed().id);
	let deltaIndex = $state(seed().delta);
	let at = $state(seed().at);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const delta = $derived(DELTAS[deltaIndex]);
	const x = $derived(active.xMin + (active.xMax - active.xMin) * at);
	const factor = $derived(stretch(active, x, delta));
	const exact = $derived(active.df(x));
	const inputs = $derived(clusterInputs(x, delta));
	const outputs = $derived(clusterOutputs(active, x, delta));
	const centre = $derived(active.f(x));
	const where = $derived(behaviour(factor));

	function pick(item: TransformPreset) {
		fnId = item.id;
		// each preset opens where its story is: x² at 1, sin at 0, 1 + 1÷x at φ, eˣ at 0
		at = (item.start - item.xMin) / (item.xMax - item.xMin);
	}

	function num(v: number, digits = 4): string {
		if (!Number.isFinite(v)) return '—';
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	const verdict = $derived.by(() => {
		if (where === 'collapse') return '塌成一点：这一带的输出全挤到同一个值上';
		if (where === 'flip') return '反向拉伸：输出被翻了个面，还拉长了';
		return where === 'stretch' ? '拉伸：输出比输入更分散' : '压缩：输出比输入更挤';
	});

	/* --- two number lines, one scale ---------------------------------------------------------- */
	const W = 340;
	const H = 250;
	const PAD = { l: 16, r: 16, t: 26, b: 30 };
	const IN_Y = 74;
	const OUT_Y = 186;
	/** the cluster's spacing on screen is fixed, so the picture does not change as δ shrinks */
	const STEP_PX = 19;
	const pxPerUnit = $derived(STEP_PX / delta);
	const cxIn = $derived((PAD.l + W - PAD.r) / 2);
	const cxOut = $derived((PAD.l + W - PAD.r) / 2);

	/** input dots: evenly spaced on screen, because that is what the cluster is */
	const inDots = $derived(inputs.map((t, i) => ({ x: cxIn + (i - 2) * STEP_PX, v: t })));
	/** output dots: same scale as the input line, so the spacing *is* the stretch factor */
	const outDots = $derived(outputs.map((v) => ({ x: cxOut + (v - centre) * pxPerUnit, v })));
	/** where a linear map would put each input */
	const predicted = $derived(inputs.map((t) => cxOut + active.df(x) * (t - x) * pxPerUnit));

	const clipped = (px: number) => Math.min(Math.max(px, PAD.l + 2), W - PAD.r - 2);
</script>

<figure class="my-10 transform">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="{active.label} 在 x = {num(x, 3)} 附近：把间距 {num(
				delta,
				3
			)} 的一小簇输入映过去，间距变成 {num(factor, 3)} 倍；导数是 {num(exact, 3)}"
		>
			<!-- input line -->
			<line x1={PAD.l} y1={IN_Y} x2={W - PAD.r} y2={IN_Y} class="axis" />
			{#each inDots as dot, i (i)}
				<circle cx={dot.x} cy={IN_Y} r="3.2" class="dot-in" />
			{/each}
			<!-- the cluster's width on the input side -->
			<line
				x1={cxIn - 2 * STEP_PX}
				y1={IN_Y + 16}
				x2={cxIn + 2 * STEP_PX}
				y2={IN_Y + 16}
				class="brace"
			/>
			<text x={cxIn} y={IN_Y + 30} class="lab faint" text-anchor="middle">
				间距 {num(delta, 3)}
			</text>
			<text x={PAD.l} y={IN_Y - 12} class="lab">输入 x</text>
			<text x={cxIn} y={IN_Y - 12} class="lab accent" text-anchor="middle">x₀ = {num(x, 3)}</text>

			<!-- the map itself: one thin line per input -->
			{#each inDots as dot, i (i)}
				<line x1={dot.x} y1={IN_Y + 4} x2={clipped(outDots[i].x)} y2={OUT_Y - 4} class="link" />
			{/each}

			<!-- output line -->
			<line x1={PAD.l} y1={OUT_Y} x2={W - PAD.r} y2={OUT_Y} class="axis" />
			{#each outDots as dot, i (i)}
				<circle cx={clipped(dot.x)} cy={OUT_Y} r="3.2" class="dot-out" />
				<circle cx={clipped(predicted[i])} cy={OUT_Y} r="4.6" class="ring" />
			{/each}
			<text x={PAD.l} y={OUT_Y + 26} class="lab">输出 f(x)</text>
			<text x={W - PAD.r} y={OUT_Y + 26} class="lab faint" text-anchor="end">
				空心圈 = 线性近似会落在哪
			</text>
			<text x={PAD.l} y={H - 8} class="lab faint"> 两条线同一把尺子 · 实心点 = 真实像 </text>
		</svg>

		<div class="readout">
			<p class="line">
				输入间距 <span class="mono">{num(delta, 3)}</span><br />
				输出间距 <span class="mono accent">{num(factor * delta, 4)}</span><br />
				比值 <span class="mono accent">{num(factor, 4)}</span>
			</p>
			<p class="line verdict">
				f′({num(x, 3)}) = <span class="mono">{num(exact, 4)}</span><br />
				<span class="faint">量到的比值还差 {num(factor - exact, 4)}</span>
			</p>
			<p class="line">{verdict}</p>
			<p class="hint">
				把 δ 调小：实心点会越来越贴住空心圈——「局部看起来像乘一个常数」，那个常数就是导数。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>换一个看法：函数把输入数轴映射到输出数轴，导数说的是「这一带被拉开或压扁了多少倍」</li>
		<li>
			现在 x₀ = {num(x, 3)}、δ = {num(delta, 3)}：输入间距 {num(delta, 3)}，输出间距
			{num(factor * delta, 4)}，比值 {num(factor, 4)}
		</li>
		<li class={Math.abs(factor - exact) < 0.05 ? 'tone-good' : 'tone-wait'}>
			导数是 {num(exact, 4)}，量到 {num(factor, 4)}——δ 越小两者越一致（差 {num(factor - exact, 4)}）
		</li>
		<li class="dim">
			负的导数 = 翻转后再拉伸；导数为 0 = 整个小簇塌成一点。斜率只是这个「拉伸倍数」在图上的样子
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>x₀ = {num(x, 3)}</span>
			<input
				type="range"
				min="0"
				max="100"
				step="1"
				value={Math.round(at * 100)}
				aria-label="输入的位置"
				oninput={(e) => (at = Number(e.currentTarget.value) / 100)}
			/>
		</label>
		<label class="slider">
			<span>δ = {num(delta, 3)}（这一簇有多宽）</span>
			<input
				type="range"
				min="0"
				max={DELTAS.length - 1}
				step="1"
				value={deltaIndex}
				aria-label="这一簇的宽度"
				oninput={(e) => (deltaIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as item (item.id)}
			<button
				class={['ctrl', { on: item.id === fnId }]}
				onclick={() => pick(item)}
				title={item.note}
			>
				{item.label}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.transform {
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
		stroke-width: 1.2;
	}

	.dot-in {
		fill: var(--fg-muted);
		stroke: var(--bg-panel);
		stroke-width: 1;
	}

	.dot-out {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
		stroke-width: 1;
	}

	/* where a linear map would land */
	.ring {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 1.3;
	}

	.link {
		stroke: var(--fg-faint);
		stroke-width: 0.7;
		opacity: 0.55;
	}

	.brace {
		stroke: var(--plot-blue);
		stroke-width: 1.2;
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 10px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.faint {
		fill: var(--fg-faint);
		font-size: 9px;
	}

	.accent {
		fill: var(--accent);
	}

	.readout {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.25rem 0.35rem;
	}

	.line {
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.7;
		color: var(--fg-muted);
		overflow-wrap: anywhere;
	}

	.verdict {
		border-left: 2px solid var(--accent-border);
		padding-left: 0.45rem;
	}

	.mono {
		font-family: var(--font-mono);
		color: var(--fg);
	}

	.line .accent {
		color: var(--accent);
	}

	.readout .faint {
		font-size: 0.7rem;
		color: var(--fg-faint);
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

	.tone-good {
		color: var(--accent);
	}

	.tone-wait {
		color: var(--fg-muted);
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
</style>
