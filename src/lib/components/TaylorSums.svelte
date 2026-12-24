<script lang="ts">
	/**
	 * Chapter 14, second half: what happens when you never stop adding terms.
	 *
	 * A series is not a sum you finish — it is a question about the partial sums. This figure adds the
	 * terms one at a time and plots where you are after each one. For eˣ the dots march onto the true value
	 * from any input; for ln x around 1 they do the same inside the radius of convergence and run away
	 * outside it, which is what "diverges" looks like.
	 *
	 * The vertical range is set by the first few partial sums and the true value, so a divergent case
	 * visibly leaves the frame instead of quietly rescaling.
	 */
	import {
		PROBE_STEPS,
		TAYLOR_PRESETS,
		convergesAt,
		partialSums,
		type TaylorPreset
	} from '#lib/taylor.ts';

	let { preset = TAYLOR_PRESETS[2], caption = '' }: { preset?: TaylorPreset; caption?: string } =
		$props();

	const LIST = TAYLOR_PRESETS.filter((p) => p.id === 'exp' || p.id === 'ln');

	// defaults are the numbers the article quotes: eˣ at x = 1, 24 terms
	const seed = () => ({ id: preset.id, probe: PROBE_STEPS.indexOf(1) });
	let fnId = $state(seed().id);
	let probeIndex = $state(seed().probe);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const x = $derived(PROBE_STEPS[probeIndex]);
	const COUNT = 24;
	const sums = $derived(partialSums(active, x, COUNT));
	const truth = $derived(active.f(x));
	const inside = $derived(convergesAt(active, x));
	const last = $derived(sums[sums.length - 1]);

	function pick(item: TaylorPreset) {
		fnId = item.id;
		probeIndex = PROBE_STEPS.indexOf(item.id === 'ln' ? 1.5 : 1);
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/** a runaway sum needs scientific notation, not a row of digits */
	function big(v: number): string {
		const a = Math.abs(v);
		// a gap this small is double-precision noise, not a statement about the series
		if (a < 1e-12) return '≈0';
		if (a >= 1e6 || a < 1e-4) return v.toExponential(2).replace('-', '−');
		return num(v, 4);
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 252;
	const PAD = { l: 34, r: 14, t: 20, b: 30 };

	/** frame the early terms and the true value; anything beyond simply leaves the picture */
	const box = $derived.by(() => {
		const early = sums.slice(0, 7).concat([truth]);
		const lo = Math.min(...early);
		const hi = Math.max(...early);
		const pad = (hi - lo) * 0.2 || Math.max(Math.abs(hi) * 0.2, 1);
		return { lo: lo - pad, hi: hi + pad };
	});

	const xx = (n: number) => PAD.l + ((W - PAD.l - PAD.r) * n) / COUNT;
	const yy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - box.lo)) / (box.hi - box.lo);

	const path = $derived(
		sums.map((v, n) => `${n === 0 ? 'M' : 'L'}${xx(n).toFixed(2)},${yy(v).toFixed(2)}`).join('')
	);
</script>

<figure class="series my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="{active.label} 在 x = {num(x, 2)} 处的部分和：加 {COUNT} 项后是 {big(
				last
			)}，真值 {num(truth, 6)}；{inside ? '在收敛半径内' : '在收敛半径外'}"
		>
			<defs>
				<clipPath id="series-plot">
					<rect
						x={PAD.l - 2}
						y={PAD.t - 4}
						width={W - PAD.l - PAD.r + 4}
						height={H - PAD.t - PAD.b + 8}
					/>
				</clipPath>
			</defs>

			<!-- the value the partial sums are chasing -->
			<line x1={PAD.l} y1={yy(truth)} x2={W - PAD.r} y2={yy(truth)} class="truth" />

			<path d={path} class="sums" clip-path="url(#series-plot)" />
			{#each sums as v, n (n)}
				{#if n % 2 === 0 || n === COUNT}
					<circle cx={xx(n)} cy={yy(v)} r="1.9" class="dot" clip-path="url(#series-plot)" />
				{/if}
			{/each}

			<text x={PAD.l - 4} y={PAD.t - 6} class="lab">部分和 Sₙ</text>
			<text x={W - PAD.r} y={PAD.t - 6} class="lab faint" text-anchor="end">
				虚线 = 真值 {num(truth, 4)}
			</text>
			<text x={PAD.l - 4} y={H - 16} class="lab faint">加的项数 n</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				0 … {COUNT}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				纵轴 {big(box.lo)} … {big(box.hi)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				{active.label.split('（')[0]}，x = <span class="mono">{num(x, 2)}</span><br />
				加 {COUNT} 项后 <span class="mono accent">{big(last)}</span>
			</p>
			<p class="line verdict">
				真值 <span class="mono">{num(truth, 6)}</span><br />
				差 <span class="mono">{big(last - truth)}</span><br />
				<span class={inside ? 'ok' : 'bad'}>
					{inside ? '在收敛半径内：越加越靠近' : '在收敛半径外：越加越远'}
				</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>n</span>
					<span>Sₙ</span>
					<span>与真值差</span>
				</div>
				{#each [1, 2, 4, 8, 12, 16, 20, 24] as n (n)}
					<div class={['row', { now: n === COUNT }]}>
						<span class="mono">{n}</span>
						<span class="mono">{big(sums[n])}</span>
						<span class="mono">{big(sums[n] - truth)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				{inside
					? '每一项都比前一项更小，部分和一点点挤向真值——这就是「级数收敛到 f」。'
					: `离 a 的距离超过了收敛半径 ${num(active.radius, 1)}，项反而越来越大，部分和开始横冲直撞。`}
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>级数不是一个「加完」的和：它问的是部分和 Sₙ 随着项数增加会走到哪里</li>
		<li>
			{active.label.split('（')[0]} 在 x = {num(x, 2)}：加到 {COUNT} 项得
			<span class="mono">{big(last)}</span>，真值 {num(truth, 6)}
		</li>
		<li class={inside ? 'tone-good' : 'tone-bad'}>
			{inside
				? `在收敛半径内：部分和一点点挤向真值，差 ${big(last - truth)}`
				: `在收敛半径外：部分和越加越远（差 ${big(last - truth)}），级数发散`}
		</li>
		<li class="dim">
			收敛半径是「从 a 出发能走多远」：eˣ 处处收敛（半径无穷），ln x 在 1 处只有半径 1
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>代入 x = {num(x, 2)}</span>
			<input
				type="range"
				min="0"
				max={PROBE_STEPS.length - 1}
				step="1"
				value={probeIndex}
				aria-label="代入的输入 x"
				oninput={(e) => (probeIndex = Number(e.currentTarget.value))}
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
	.series {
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

	.truth {
		stroke: var(--plot-amber);
		stroke-width: 1.4;
		stroke-dasharray: 5 3;
	}

	.sums {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 1.4;
	}

	.dot {
		fill: var(--plot-blue);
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

	.ok {
		color: var(--accent);
	}

	.bad {
		color: var(--red);
	}

	.rows {
		display: grid;
		grid-template-columns: repeat(3, auto);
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

	.tone-bad {
		color: var(--red);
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
