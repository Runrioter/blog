<script lang="ts">
	/**
	 * Chapter 13, second half: where the notation d²f ÷ dx² comes from.
	 *
	 * Take two steps of size dx. The first changes the function by df₁, the second by df₂ — and the
	 * difference between those two changes, d(df), is what the second derivative is about. It is tiny in a
	 * very specific way: proportional to dx², so halving dx quarters it. Divide by dx² and the quotient
	 * walks onto f″ as dx → 0, which is exactly what the notation writes down.
	 *
	 * The figure keeps both facts visible: the bars shrink fast, while the ratio column in the readout
	 * creeps toward f″ — at first order, since the leftover is f‴·dx.
	 */
	import {
		DX_STEPS,
		STACK_PRESETS,
		fractionToInput,
		twoSteps,
		type StackPreset
	} from '#lib/higher.ts';

	let { preset = STACK_PRESETS[0], caption = '' }: { preset?: StackPreset; caption?: string } =
		$props();

	const LIST = STACK_PRESETS;

	// defaults are the numbers the article quotes: the cubic at x = 1, dx = 0.125
	const seed = () => ({ id: preset.id, at: 0.75, dx: 2 });
	let fnId = $state(seed().id);
	let at = $state(seed().at);
	let dxIndex = $state(seed().dx);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const x = $derived(fractionToInput(active, at));
	const dx = $derived(DX_STEPS[dxIndex]);
	/** the second step must stay inside the window, so the nudge shrinks near the right edge */
	const room = $derived((active.b - x) / 2.2);
	const step = $derived(Math.min(dx, room));
	const s = $derived(twoSteps(active, x, step));

	function pick(item: StackPreset) {
		fnId = item.id;
		// each preset has a moment worth opening on (the ship's zero-acceleration instant, say), so the
		// marker follows the preset instead of keeping a fraction that means something else now
		at = (item.start - item.a) / (item.b - item.a);
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/* --- the picture ------------------------------------------------------------------------- */
	const W = 340;
	const H = 262;
	const PAD = { l: 36, r: 14, t: 20, b: 30 };
	/**
	 * The picture is zoomed onto the two steps: drawing the whole window makes each step a couple of
	 * pixels wide, and df₁, df₂ and d(df) collapse into one illegible smudge. At this zoom the curve is
	 * nearly a straight line — which is the point, since d(df) is what is left over from the straightness.
	 */
	const xl = $derived(x - 1.4 * step);
	const xr = $derived(x + 3.4 * step);
	const win = $derived(xr - xl);
	const xx = (t: number) => PAD.l + ((W - PAD.l - PAD.r) * (t - xl)) / win;

	const f = $derived(active.rungs[0].f);
	const x0 = $derived(x);
	const x1 = $derived(x + step);
	const x2 = $derived(x + 2 * step);
	const y0 = $derived(f(x0));
	const y1 = $derived(f(x1));
	const y2 = $derived(f(x2));

	const rawLo = $derived(Math.min(...samples()));
	const rawHi = $derived(Math.max(...samples()));
	const air = $derived((rawHi - rawLo) * 0.12 || 1);
	const lo = $derived(rawLo - air);
	const hi = $derived(rawHi + air);
	const yy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - lo)) / (hi - lo);

	function samples(): number[] {
		const out: number[] = [];
		for (let i = 0; i <= 160; i++) out.push(f(xl + (win * i) / 160));
		return out;
	}

	/** keep the little labels and the d(df) tick inside the frame, however close to the edge the steps land */
	const labelX = (v: number) => Math.min(v, W - PAD.r - 34);
	const ddfX = $derived(Math.min(xx(x2) + 7, W - PAD.r - 6));

	const curve = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 200; i++) {
			const t = xl + (win * i) / 200;
			d += `${i === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(f(t)).toFixed(2)}`;
		}
		return d;
	});
</script>

<figure class="twosteps my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="在 x = {num(x, 2)} 处走两步，每步 dx = {num(step, 4)}：第一步改变 {num(
				s.df1,
				4
			)}，第二步改变 {num(s.df2, 4)}，两者的差 {num(s.ddf, 4)} 除以 dx 的平方得 {num(
				s.ratio,
				4
			)}，而二阶导数是 {num(s.exact, 4)}"
		>
			<line
				x1={PAD.l}
				y1={yy(0)}
				x2={W - PAD.r}
				y2={yy(0)}
				class={['axis', { outside: 0 < lo || 0 > hi }]}
			/>
			<path d={curve} class="curve" />

			<!-- the three levels the two steps pass through -->
			{#each [{ v: y0, t: x0 }, { v: y1, t: x1 }, { v: y2, t: x2 }] as level (level.t)}
				<line x1={PAD.l} y1={yy(level.v)} x2={W - PAD.r} y2={yy(level.v)} class="level" />
			{/each}

			<!-- df1 and df2: the two changes, drawn where they happen -->
			<line x1={xx(x1)} y1={yy(y0)} x2={xx(x1)} y2={yy(y1)} class="step" />
			<line x1={xx(x2)} y1={yy(y1)} x2={xx(x2)} y2={yy(y2)} class="step" />
			<!-- d(df): how much bigger the second change is than the first -->
			<line x1={ddfX} y1={yy(y1 + s.ddf)} x2={ddfX} y2={yy(y1)} class="ddf" />

			{#each [{ t: x0, v: y0 }, { t: x1, v: y1 }, { t: x2, v: y2 }] as dot (dot.t)}
				<circle cx={xx(dot.t)} cy={yy(dot.v)} r="3" class="dot" />
			{/each}

			<text x={labelX(xx(x1) + 3)} y={(yy(y0) + yy(y1)) / 2} class="lab">df₁</text>
			<text x={labelX(xx(x2) + 3)} y={(yy(y1) + yy(y2)) / 2} class="lab">df₂</text>
			<text x={labelX(ddfX + 5)} y={yy(y1 + s.ddf / 2) + 3} class="lab amber">d(df)</text>

			<text x={PAD.l - 4} y={PAD.t - 6} class="lab">f = {active.rungs[0].text}</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				x = {num(x, 2)} · 每步 dx = {num(step, 4)}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				放大看：{num(xl, 3)} … {num(xr, 3)} · 纵轴 {num(lo, 3)} … {num(hi, 3)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				两步各改变 <span class="mono">{num(s.df1, 4)}</span> 与
				<span class="mono">{num(s.df2, 4)}</span><br />
				差 <span class="mono accent">{num(s.ddf, 4)}</span>
			</p>
			<p class="line verdict">
				d(df) ÷ dx² = <span class="mono">{num(s.ratio, 4)}</span><br />
				而 f″ = <span class="mono">{num(s.exact, 4)}</span><br />
				<span class="faint">还差 {num(s.error, 4)}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>dx</span>
					<span>d(df)</span>
					<span>d(df) ÷ dx²</span>
				</div>
				{#each DX_STEPS as w (w)}
					{const effective = $derived(Math.min(w, room))}
					{const probe = $derived(twoSteps(active, x, effective))}
					<div class={['row', { now: effective === step }]}>
						<span class="mono">{num(effective, 4)}</span>
						<span class="mono">{num(probe.ddf, 4)}</span>
						<span class="mono">{num(probe.ratio, 4)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				{#if Math.abs(s.exact) < 1e-9}
					这里 f″ = 0，所以 d(df) 掉得比四分之一还快——主导项变成了 dx
					的四次方。加速度为零的那一刻，二阶导数确实什么都没说。
				{:else}
					dx 折一半，d(df) 变成四分之一（它正比于 dx²）；而那个商一点点挪向
					f″——所以要取极限，记号才写成 d²f ÷ dx²。
				{/if}
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			从 {num(x, 2)} 出发走两步，每步 dx = {num(step, 4)}：第一步改变 {num(s.df1, 4)}，第二步改变
			{num(s.df2, 4)}{step < dx - 1e-12 ? `（右边只剩这么点地方，本来想走 ${num(dx, 4)}）` : ''}
		</li>
		<li>
			两次改变之差 d(df) = {num(s.ddf, 4)}；它比单个改变小得多——{Math.abs(s.exact) < 1e-9
				? '这里 f″ = 0，所以它正比于 dx 的四次方，掉得更快'
				: '因为它正比于 dx 的平方，不是 dx'}
		</li>
		<li class={Math.abs(s.error) < 0.2 ? 'tone-good' : 'tone-wait'}>
			d(df) ÷ dx² = {num(s.ratio, 4)}，f″ = {num(s.exact, 4)}：差 {num(s.error, 4)}，dx 越小差越小
		</li>
		<li class="dim">
			这就是记号 d²f ÷ dx² 的来历：上面一个 d 表示「变化的改变」，下面两个 dx 表示「除以两次 dx」
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>起点 x = {num(x, 2)}</span>
			<input
				type="range"
				min="0"
				max="100"
				step="1"
				value={Math.round(at * 100)}
				aria-label="起点 x 的位置"
				oninput={(e) => (at = Number(e.currentTarget.value) / 100)}
			/>
		</label>
		<label class="slider">
			<span>每步 dx = {num(step, 4)}</span>
			<input
				type="range"
				min="0"
				max={DX_STEPS.length - 1}
				step="1"
				value={dxIndex}
				aria-label="每一步的大小 dx"
				oninput={(e) => (dxIndex = Number(e.currentTarget.value))}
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
	.twosteps {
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

	.curve {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.level {
		stroke: var(--fg-faint);
		stroke-width: 0.8;
		stroke-dasharray: 3 3;
		opacity: 0.8;
	}

	.step {
		stroke: var(--plot-blue);
		stroke-width: 2.4;
	}

	/* the change of the change: small, and the whole point */
	.ddf {
		stroke: var(--plot-amber);
		stroke-width: 2.4;
	}

	.dot {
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

	.amber {
		fill: var(--plot-amber);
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
