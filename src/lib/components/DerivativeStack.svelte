<script lang="ts">
	/**
	 * Chapter 13, first half: three rungs of the derivative ladder, drawn on one axis.
	 *
	 * The top panel is the function, the middle is its slope, the bottom is the slope of the slope. The
	 * figure's whole claim is that the *height* of one panel at the marker is the *slope* of the panel
	 * above it — so "differentiate" is literally "move down a panel and read the tangent". That is why a
	 * positive bottom rung means the curve bends upward: the slope is growing.
	 *
	 * The motion presets relabel the same three panels position / velocity / acceleration, which is the
	 * source's physical reading of the second derivative; the fourth rung (jerk) is reported in the text.
	 */
	import { STACK_PRESETS, bend, fractionToInput, ladder, type StackPreset } from '#lib/higher.ts';

	let { preset = STACK_PRESETS[0], caption = '' }: { preset?: StackPreset; caption?: string } =
		$props();

	const LIST = STACK_PRESETS;

	// defaults are the numbers the article quotes: the cubic at x = 1
	const seed = () => ({ id: preset.id, at: 0.75 });
	let fnId = $state(seed().id);
	let at = $state(seed().at);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const x = $derived(fractionToInput(active, at));
	const values = $derived(ladder(active, x));
	const where = $derived(bend(active, x));

	function pick(item: StackPreset) {
		fnId = item.id;
		// each preset has a moment worth opening on (the ship's zero-acceleration instant, say), so the
		// marker follows the preset instead of keeping a fraction that means something else now
		at = (item.start - item.a) / (item.b - item.a);
	}

	function num(v: number, digits = 4): string {
		if (!Number.isFinite(v)) return '—';
		const rounded = Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v;
		return rounded.toFixed(digits).replace('-', '−');
	}

	/* --- three panels over one x-axis --------------------------------------------------------- */
	const W = 340;
	const H = 334;
	const PAD = { l: 36, r: 12, t: 16, b: 26 };
	const PANEL = 84;
	const GAP = 20;
	const span = $derived(active.b - active.a);
	const xx = (t: number) => PAD.l + ((W - PAD.l - PAD.r) * (t - active.a)) / span;

	function panelTop(i: number): number {
		return PAD.t + i * (PANEL + GAP);
	}

	function samples(rung: number): number[] {
		const f = active.rungs[rung].f;
		const out: number[] = [];
		for (let i = 0; i <= 160; i++) out.push(f(active.a + (span * i) / 160));
		return out;
	}

	/** one y-scale per panel: the three rungs live on wildly different scales */
	const boxes = $derived(
		[0, 1, 2].map((i) => {
			const vals = samples(i);
			const lo = Math.min(...vals);
			const hi = Math.max(...vals);
			const pad = (hi - lo) * 0.14 || 1;
			return { lo: lo - pad, hi: hi + pad };
		})
	);

	function yy(i: number, v: number): number {
		const top = panelTop(i);
		const box = boxes[i];
		return top + PANEL - (PANEL * (v - box.lo)) / (box.hi - box.lo);
	}

	function curveOf(i: number): string {
		const f = active.rungs[i].f;
		let d = '';
		for (let k = 0; k <= 200; k++) {
			const t = active.a + (span * k) / 200;
			d += `${k === 0 ? 'M' : 'L'}${xx(t).toFixed(2)},${yy(i, f(t)).toFixed(2)}`;
		}
		return d;
	}

	const curves = $derived([curveOf(0), curveOf(1), curveOf(2)]);

	/** the tangent on each panel: its slope is the next rung, which is the point of the picture */
	const tangents = $derived(
		[0, 1, 2].map((i) => {
			const slope = active.rungs[i + 1]?.f(x) ?? 0;
			const reach = span * 0.22;
			const left = Math.max(x - reach, active.a);
			const right = Math.min(x + reach, active.b);
			const base = active.rungs[i].f(x);
			return {
				x1: xx(left),
				y1: yy(i, base + slope * (left - x)),
				x2: xx(right),
				y2: yy(i, base + slope * (right - x))
			};
		})
	);

	const verdict = $derived.by(() => {
		if (active.kind === 'motion') {
			if (where === 'flat') return '这一刻加速度为 0：速度暂时不变，推背感消失';
			return where === 'up' ? '正在加速：速度在增加，推背感变强' : '正在减速：速度在减少';
		}
		if (where === 'flat') return '这一刻斜率不变：曲线是直的（驻点或拐点）';
		return where === 'up'
			? '向上弯：斜率在增加，所以二阶导数为正'
			: '向下弯：斜率在减少，所以二阶导数为负';
	});
</script>

<figure class="stack my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="{active.names[0]} {active.rungs[0].text} 及其两阶导数，在 {active.names[0].slice(
				-1
			) || 'x'} = {num(x, 2)} 处：{active.names[0]} = {num(values[0])}、{active.names[1]} = {num(
				values[1]
			)}、{active.names[2]} = {num(values[2])}"
		>
			<defs>
				{#each [0, 1, 2] as i (i)}
					<clipPath id="stack-panel-{i}">
						<rect
							x={PAD.l - 2}
							y={panelTop(i) - 3}
							width={W - PAD.l - PAD.r + 4}
							height={PANEL + 6}
						/>
					</clipPath>
				{/each}
			</defs>

			{#each [0, 1, 2] as i (i)}
				<line
					x1={PAD.l}
					y1={yy(i, 0)}
					x2={W - PAD.r}
					y2={yy(i, 0)}
					class={['axis', { outside: 0 < boxes[i].lo || 0 > boxes[i].hi }]}
				/>
				<path d={curves[i]} class="curve" clip-path="url(#stack-panel-{i})" />
				<line
					x1={tangents[i].x1}
					y1={tangents[i].y1}
					x2={tangents[i].x2}
					y2={tangents[i].y2}
					class="tangent"
					clip-path="url(#stack-panel-{i})"
				/>
				<circle cx={xx(x)} cy={yy(i, values[i])} r="3.2" class="dot" />
				<text x={PAD.l - 4} y={panelTop(i) + 8} class="lab">{active.names[i]}</text>
				<text x={PAD.l - 4} y={panelTop(i) + 20} class="lab faint">
					{active.rungs[i].text}
				</text>
				<text x={W - PAD.r} y={panelTop(i) + 8} class="lab accent" text-anchor="end">
					{num(values[i], 2)}{active.units[i] ? ` ${active.units[i]}` : ''}
				</text>
			{/each}

			<!-- one marker through all three: same input, three rungs -->
			<line x1={xx(x)} y1={PAD.t - 4} x2={xx(x)} y2={H - PAD.b} class="marker" />
			<text x={PAD.l - 4} y={H - 12} class="lab faint">
				{active.kind === 'motion' ? 't' : 'x'} 轴 {num(active.a, 1)} … {num(active.b, 1)}
			</text>
			<text x={W - PAD.r} y={H - 12} class="lab faint" text-anchor="end">
				{active.kind === 'motion' ? 't' : 'x'} = {num(x, 2)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				{active.kind === 'motion' ? 't' : 'x'} = <span class="mono">{num(x, 3)}</span><br />
				{active.names[0]} <span class="mono">{num(values[0])}</span> · {active.names[1]}
				<span class="mono">{num(values[1])}</span><br />
				{active.names[2]} <span class="mono accent">{num(values[2])}</span>
			</p>
			<p class="line verdict">{verdict}</p>
			<p class="line faint-line">
				{#if active.kind === 'motion'}
					再求一次导：jerk = <span class="mono">{num(values[3])}</span>
					{active.units[2] ? '米每秒³' : ''}
				{:else}
					{active.names[2]} 的斜率（也就是 f‴）= <span class="mono">{num(values[3])}</span>
				{/if}
			</p>
			<p class="hint">
				每一格的<strong>斜率</strong>就是下一格的<strong>高度</strong>：把图往下挪一层，就是在求导。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>三层是同一件事做三次：中层的每个高度 = 上层的斜率；下层的每个高度 = 中层的斜率</li>
		<li>
			现在 {active.kind === 'motion' ? 't' : 'x'} = {num(x, 2)}：{active.names[0]} =
			{num(values[0], 3)}、{active.names[1]} = {num(values[1], 3)}、{active.names[2]} =
			{num(values[2], 3)}
		</li>
		<li class={where === 'flat' ? 'tone-wait' : 'tone-good'}>
			{verdict}（{active.names[2]} = {num(values[2], 3)}）
		</li>
		<li class="dim">
			{active.kind === 'motion'
				? '加速度再求一次导叫 jerk（加加速度）：它不为 0，说明「推背感」本身也在变'
				: '所以「求导」就是把图往下挪一层：每一格的斜率变成下一格的高度'}
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>{active.kind === 'motion' ? 't' : 'x'} = {num(x, 2)}</span>
			<input
				type="range"
				min="0"
				max="100"
				step="1"
				value={Math.round(at * 100)}
				aria-label="标记的位置"
				oninput={(e) => (at = Number(e.currentTarget.value) / 100)}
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
	.stack {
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

	/* the tangent whose slope is the panel below */
	.tangent {
		stroke: var(--plot-amber);
		stroke-width: 1.4;
		stroke-dasharray: 5 3;
	}

	.dot {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.marker {
		stroke: var(--fg-muted);
		stroke-width: 1;
		stroke-dasharray: 2 3;
		opacity: 0.7;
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

	.faint-line {
		font-size: 0.72rem;
		color: var(--fg-faint);
	}

	.mono {
		font-family: var(--font-mono);
		color: var(--fg);
	}

	.line .accent {
		color: var(--accent);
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
