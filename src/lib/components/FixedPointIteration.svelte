<script lang="ts">
	/**
	 * Chapter 16, second half: why the infinite fraction is φ and not φ's little brother.
	 *
	 * The fraction 1 + 1 ÷ (1 + 1 ÷ (1 + …)) asks for a fixed point of f(x) = 1 + 1 ÷ x, and there are two:
	 * φ ≈ 1.618 and −1/φ ≈ −0.618. Applying f over and over settles on φ from almost anywhere — which is
	 * the transformation view doing its job, because the answer is decided by one number: |f′| at the fixed
	 * point. Below 1 the neighbourhood is squeezed onto it; above 1 it is thrown away.
	 *
	 * The arcs are the iterates bouncing along the number line: x₀ → f(x₀) → f(f(x₀)) → …
	 */
	import { ITERATIONS, NEG_PHI, PHI, STARTS, fixedDf, iterate, stability } from '#lib/transform.ts';

	let { caption = '' }: { caption?: string } = $props();

	let startIndex = $state(0);

	const x0 = $derived(STARTS[startIndex]);
	const sequence = $derived(iterate(x0, ITERATIONS));
	/**
	 * The pole at 0 shows up as an enormous number rather than Infinity once round-off has crept in
	 * (−0.6 lands on 8.9e−16, and 1 ÷ that is 1.1e15), so "essentially zero" is what to look for.
	 */
	const brokeAt = $derived(sequence.findIndex((v) => !Number.isFinite(v) || Math.abs(v) < 1e-9));
	const reachable = $derived(brokeAt === -1 ? sequence : sequence.slice(0, brokeAt + 1));

	const dPhi = $derived(fixedDf(PHI));
	const dBrother = $derived(fixedDf(NEG_PHI));

	function num(v: number, digits = 4): string {
		if (!Number.isFinite(v)) return '—';
		if (Math.abs(v) >= 1e6) return v.toExponential(2).replace('-', '−');
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 236;
	const PAD = { l: 16, r: 16, t: 30, b: 34 };
	const LO = -1.9;
	const HI = 3.4;
	const LINE = 168;
	const xx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - LO)) / (HI - LO);

	/** one arc per step, each a little taller than the last so they nest instead of overlapping */
	const arcs = $derived(
		reachable.slice(0, -1).map((from, i) => {
			const to = reachable[i + 1];
			const x1 = xx(from);
			const x2 = xx(to);
			const lift = 16 + i * 7;
			const mid = (x1 + x2) / 2;
			return {
				d: `M${x1.toFixed(2)},${LINE - 3}Q${mid.toFixed(2)},${LINE - lift} ${x2.toFixed(2)},${LINE - 3}`,
				i
			};
		})
	);

	const converged = $derived(
		reachable.length > 2 && Math.abs(reachable[reachable.length - 1] - PHI) < 1e-3
	);
</script>

<figure class="fixedpoint my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="从 {num(x0, 2)} 开始反复代入 1 + 1 ÷ x：{reachable
				.map((v) => num(v, 3))
				.join(' → ')}；φ 处导数为 {num(dPhi, 3)}，−1/φ 处为 {num(dBrother, 3)}"
		>
			<!-- the two fixed points -->
			<line x1={xx(PHI)} y1={PAD.t - 6} x2={xx(PHI)} y2={LINE + 8} class="stable fixed" />
			<line x1={xx(NEG_PHI)} y1={PAD.t - 6} x2={xx(NEG_PHI)} y2={LINE + 8} class="unstable fixed" />
			<text x={xx(PHI) + 4} y={PAD.t + 4} class="lab amber">φ = {num(PHI, 3)}</text>
			<text x={xx(NEG_PHI) - 4} y={PAD.t + 4} class="lab red" text-anchor="end">
				−1/φ = {num(NEG_PHI, 3)}
			</text>

			<line x1={PAD.l} y1={LINE} x2={W - PAD.r} y2={LINE} class="axis" />

			{#each arcs as arc (arc.i)}
				<path d={arc.d} class="arc" />
			{/each}

			{#each reachable as v, i (i)}
				<circle cx={xx(v)} cy={LINE} r={i === 0 ? 3.6 : 2.8} class="dot" class:first={i === 0} />
			{/each}

			<text x={PAD.l} y={LINE + 24} class="lab faint">数轴 · 每一步都回到这条线上</text>
			<text x={W - PAD.r} y={LINE + 24} class="lab faint" text-anchor="end">
				{reachable.length - 1} 步
			</text>
			<text x={PAD.l} y={H - 6} class="lab faint">
				弧 = x₀ → f(x₀) → f(f(x₀)) → …（越靠外越晚）
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				从 <span class="mono">{num(x0, 2)}</span> 出发<br />
				<span class="mono accent">{reachable.map((v) => num(v, 3)).join(' → ')}</span>
			</p>
			<p class="line verdict">
				{brokeAt === -1
					? converged
						? `最后落在 φ 附近：差 ${num(Math.abs(reachable[reachable.length - 1] - PHI), 6)}`
						: '还在路上：再走几步会更靠近 φ'
					: `第 ${brokeAt} 步落到 0：1 ÷ 0 没有定义，链条在这里断掉`}
			</p>
			<div class="rows">
				<div class="row head">
					<span>不动点</span>
					<span>f′</span>
					<span>|f′|</span>
					<span>行为</span>
				</div>
				{#each [{ v: PHI, d: dPhi, name: 'φ' }, { v: NEG_PHI, d: dBrother, name: '−1/φ' }] as row (row.name)}
					<div class="row">
						<span class="mono">{row.name}</span>
						<span class="mono">{num(row.d, 3)}</span>
						<span class="mono">{num(Math.abs(row.d), 3)}</span>
						<span
							class="mono"
							class:ok={stability(row.d) === 'stable'}
							class:bad={stability(row.d) === 'unstable'}
						>
							{stability(row.d) === 'stable' ? '吸住' : '推开'}
						</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				判据只有一个数：|f′| 小于 1 就吸住附近的点，大于 1 就把它们推开。φ
				是前者，它的「弟弟」是后者。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>把无限连分数记成 x，它满足 x = 1 + 1 ÷ x，也就是找 f(x) = 1 + 1 ÷ x 的不动点</li>
		<li>
			两个不动点：φ = {num(PHI, 3)} 和 −1/φ = {num(NEG_PHI, 3)}；从 {num(x0, 2)} 出发，序列是
			{reachable.map((v) => num(v, 3)).join(' → ')}
		</li>
		<li class={converged ? 'tone-good' : 'tone-wait'}>
			{converged
				? `收敛到 φ：它附近的导数绝对值是 ${num(Math.abs(dPhi), 3)} < 1，每迭代一次就把邻域压小一点`
				: brokeAt === -1
					? '还没到位：φ 的吸引是渐进的，多迭代几次就贴上了'
					: '链条断了：0 是函数的极点'}
		</li>
		<li class="dim">
			而 −1/φ 处 |f′| = {num(Math.abs(dBrother), 3)} > 1：那里每迭代一次就把偏差放大，所以它留不住任何点
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>起点 x₀ = {num(x0, 2)}</span>
			<input
				type="range"
				min="0"
				max={STARTS.length - 1}
				step="1"
				value={startIndex}
				aria-label="迭代的起点"
				oninput={(e) => (startIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.fixedpoint {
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

	.fixed {
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}

	.fixed.stable {
		stroke: var(--plot-amber);
	}

	.fixed.unstable {
		stroke: var(--red);
	}

	/* one bounce per iteration */
	.arc {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 1.1;
		opacity: 0.75;
	}

	.dot {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
		stroke-width: 1;
	}

	.dot.first {
		fill: var(--fg);
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 10px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.amber {
		fill: var(--plot-amber);
	}

	.red {
		fill: var(--red);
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

	.ok {
		color: var(--accent);
	}

	.bad {
		color: var(--red);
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
</style>
