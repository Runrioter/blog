<script lang="ts">
	/**
	 * Chapter 14, first half: a polynomial built one derivative at a time.
	 *
	 * Each new term is chosen so that one more derivative matches at the expansion point — the constant
	 * fixes the value, the linear term fixes the slope, the quadratic fixes the curvature, and so on. The
	 * picture is the payoff: adding a term does not disturb the ones already chosen (plugging in x = a
	 * kills every higher power), it just makes the blue curve hug the amber one further out.
	 *
	 * The coefficient table is the formula made concrete: f⁽ⁿ⁾(a), n!, and their quotient.
	 */
	import {
		DEGREES,
		TAYLOR_PRESETS,
		coefficient,
		errorAt,
		factorial,
		polyText,
		taylorAt,
		type TaylorPreset
	} from '#lib/taylor.ts';

	let { preset = TAYLOR_PRESETS[0], caption = '' }: { preset?: TaylorPreset; caption?: string } =
		$props();

	const LIST = TAYLOR_PRESETS;

	// defaults are the numbers the article quotes: cos x, the quadratic, at x = 0.1
	const seed = () => ({ id: preset.id, degree: DEGREES.indexOf(2) });
	let fnId = $state(seed().id);
	let degreeIndex = $state(seed().degree);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const degree = $derived(DEGREES[degreeIndex]);
	const error = $derived(errorAt(active, active.probe, degree));

	function pick(item: TaylorPreset) {
		fnId = item.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/** small numbers are more informative in scientific form than as a row of zeros */
	function tiny(v: number): string {
		const a = Math.abs(v);
		// below this the difference is the arithmetic, not the approximation
		if (a < 1e-14) return '≈0';
		if (a < 1e-3) return v.toExponential(2).replace('-', '−');
		return num(v, 6);
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 252;
	const PAD = { l: 32, r: 14, t: 20, b: 30 };
	const xx = (t: number) =>
		PAD.l + ((W - PAD.l - PAD.r) * (t - active.xMin)) / (active.xMax - active.xMin);
	const yy = (v: number) =>
		H - PAD.b - ((H - PAD.t - PAD.b) * (v - active.yMin)) / (active.yMax - active.yMin);

	function path(fn: (t: number) => number): string {
		let d = '';
		for (let i = 0; i <= 240; i++) {
			const t = active.xMin + ((active.xMax - active.xMin) * i) / 240;
			const v = fn(t);
			if (!Number.isFinite(v)) continue;
			d += `${d === '' ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(v).toFixed(2)}`;
		}
		return d;
	}

	const curve = $derived(path(active.f));
	const approx = $derived(path((t) => taylorAt(active, t, degree)));

	const probeDots = $derived({
		f: { x: xx(active.probe), y: yy(active.f(active.probe)) },
		p: { x: xx(active.probe), y: yy(taylorAt(active, active.probe, degree)) }
	});

	const rows = $derived(Array.from({ length: degree + 1 }, (_, n) => n));
</script>

<figure class="taylor my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="{active.label} 与它的 {degree} 次泰勒多项式：在 x = {num(
				active.probe,
				2
			)} 处误差 {tiny(error)}；多项式是 {polyText(active, degree)}"
		>
			<defs>
				<clipPath id="taylor-plot">
					<rect
						x={PAD.l - 2}
						y={PAD.t - 4}
						width={W - PAD.l - PAD.r + 4}
						height={H - PAD.t - PAD.b + 8}
					/>
				</clipPath>
			</defs>

			<line
				x1={PAD.l}
				y1={yy(0)}
				x2={W - PAD.r}
				y2={yy(0)}
				class={['axis', { outside: 0 < active.yMin || 0 > active.yMax }]}
			/>
			<line x1={xx(active.a)} y1={PAD.t - 4} x2={xx(active.a)} y2={H - PAD.b} class="marker" />

			<path d={curve} class="curve" clip-path="url(#taylor-plot)" />
			<path d={approx} class="approx" clip-path="url(#taylor-plot)" />

			<!-- the error at the probe, drawn as the gap between the two curves -->
			<line
				x1={probeDots.f.x}
				y1={probeDots.f.y}
				x2={probeDots.p.x}
				y2={probeDots.p.y}
				class="gap"
			/>
			<circle cx={probeDots.f.x} cy={probeDots.f.y} r="2.8" class="dot-f" />
			<circle cx={probeDots.p.x} cy={probeDots.p.y} r="2.8" class="dot-p" />

			<text x={PAD.l - 4} y={PAD.t - 6} class="lab">f = {active.label.split('（')[0]}</text>
			<text x={W - PAD.r} y={PAD.t - 6} class="lab faint" text-anchor="end">
				蓝线 = {degree} 次多项式
			</text>
			<text x={xx(active.a) + 3} y={H - PAD.b - 4} class="lab faint">a</text>
			<text x={PAD.l - 4} y={H - 16} class="lab faint">
				x 轴 {num(active.xMin, 1)} … {num(active.xMax, 1)}
			</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				x = {num(active.probe, 2)} 处误差 {tiny(error)}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				纵轴 {num(active.yMin, 1)} … {num(active.yMax, 1)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				<span class="mono accent">{degree}</span> 次多项式<br />
				<span class="mono">{polyText(active, degree)}</span>
			</p>
			<p class="line verdict">
				在 x = {num(active.probe, 2)}：真值
				<span class="mono">{num(active.f(active.probe), 6)}</span>
				<br />
				多项式 <span class="mono">{num(taylorAt(active, active.probe, degree), 6)}</span><br />
				<span class="faint">误差 {tiny(error)}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>n</span>
					<span>f⁽ⁿ⁾(a)</span>
					<span>n!</span>
					<span>系数</span>
				</div>
				{#each rows as n (n)}
					<div class={['row', { now: n === degree }]}>
						<span class="mono">{n}</span>
						<span class="mono">{active.derivText(n)}</span>
						<span class="mono">{factorial(n)}</span>
						<span class="mono">{num(coefficient(active, n), 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				{active.radius === Infinity
					? '加多少项都行：每加一项只锁一个新阶的导数，已经锁好的不会被弄乱。'
					: '注意 x 一过 2，蓝线就彻底离开橙线——这个多项式只在 a 附近一个半径之内有效。'}
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			在 a = {num(active.a, 2)} 处，多项式的前 {degree} 阶导数与 f 完全一致——值、斜率、弯曲、弯曲的变化，一层层对齐
		</li>
		<li>
			现在取到 {degree} 次：<span class="mono">{polyText(active, degree)}</span>；在 x =
			{num(active.probe, 2)} 处误差 {tiny(error)}
		</li>
		<li class={Math.abs(error) < 0.01 ? 'tone-good' : 'tone-wait'}>
			{Math.abs(error) < 0.01
				? '误差已经小到看不出来——这就是「用多项式代替函数」的全部内容'
				: `误差 ${tiny(error)}：再加一项，它就再小一点`}
		</li>
		<li class="dim">系数 = f⁽ⁿ⁾(a) ÷ n!：那个阶乘不是装饰，它是「xⁿ 连求 n 次导」留下的 1·2·…·n</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>取到 {degree} 次项</span>
			<input
				type="range"
				min="0"
				max={DEGREES.length - 1}
				step="1"
				value={degreeIndex}
				aria-label="多项式的次数"
				oninput={(e) => (degreeIndex = Number(e.currentTarget.value))}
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
	.taylor {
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

	.axis.outside {
		stroke: var(--border);
		stroke-dasharray: 3 3;
	}

	.marker {
		stroke: var(--fg-muted);
		stroke-width: 1;
		stroke-dasharray: 2 3;
		opacity: 0.6;
	}

	/* the function being approximated */
	.curve {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 2.2;
	}

	/* the polynomial doing the approximating */
	.approx {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 1.8;
	}

	.gap {
		stroke: var(--accent);
		stroke-width: 2;
	}

	.dot-f {
		fill: var(--plot-amber);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.dot-p {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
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

	.readout {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.25rem 0.35rem;
	}

	.line {
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.65;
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

	.accent {
		color: var(--accent);
	}

	.readout .faint {
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.rows {
		display: grid;
		grid-template-columns: repeat(4, auto);
		gap: 0.1rem 0.5rem;
		font-size: 0.72rem;
		justify-content: start;
	}

	.row {
		display: contents;
	}

	.row.head span {
		color: var(--fg-faint);
		font-size: 0.68rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.15rem;
	}

	.row .mono {
		color: var(--fg-muted);
	}

	.row.now .mono {
		color: var(--fg);
		background: var(--accent-soft);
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
