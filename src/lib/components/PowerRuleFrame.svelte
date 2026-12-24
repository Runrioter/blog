<script lang="ts">
	/**
	 * Chapter 3 of the calculus series, first half: where the power rule comes from.
	 *
	 * Nudging x by dx turns xⁿ into (x + dx)ⁿ, and the chapter's whole argument lives
	 * in what that adds: `n` slabs of x^(n−1)·dx — which survive the division by dx —
	 * plus junk carrying dx² or worse, which cannot. For n = 2 the junk is literally
	 * the little square in the corner, so the picture states the rule; for n = 3 there
	 * are three such faces (and edges and a corner you can no longer see); past that
	 * the drawing runs out and only the binomial ledger is left, which is exactly where
	 * the video leaves it too.
	 *
	 * Every number on screen comes from `#lib/power-rule.ts`, whose split is checked
	 * against (x + dx)ⁿ − xⁿ in `power-rule.test.ts`.
	 */
	import {
		NUDGE_STEPS,
		nudgeJunk,
		nudgeTerms,
		nudgeTotal,
		powerRule,
		sup
	} from '#lib/power-rule.ts';

	let { n = 2, x = 2, caption = '' }: { n?: number; x?: number; caption?: string } = $props();

	const DEGREES = [1, 2, 3, 4, 5];
	const SIDES = [1, 2, 3];

	/** Opening state, seeded through a closure (a bare prop read into `$state(...)`
	 *  only captures its first value — Svelte warns about that). */
	const seed = () => ({
		degree: DEGREES.includes(n) ? n : 2,
		side: Math.min(4, Math.max(0.5, x)),
		step: NUDGE_STEPS.indexOf(0.01)
	});
	let degree = $state(seed().degree);
	let side = $state(seed().side);
	let stepIndex = $state(seed().step);

	const dx = $derived(NUDGE_STEPS[stepIndex]);
	const terms = $derived(nudgeTerms(degree, side, dx));
	const total = $derived(nudgeTotal(degree, side, dx));
	const junk = $derived(nudgeJunk(degree, side, dx));
	const firstOrder = $derived(terms[0].value);
	const rule = $derived(powerRule(degree, side));
	/** How much of the change is still junk — the column that walks to 0. */
	const junkShare = $derived(total === 0 ? 0 : (junk / total) * 100);

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits);
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6);
	}

	/** Two decimals on the drawing itself; readouts below keep their precision. */
	function short(v: number): string {
		return String(Math.round(v * 100) / 100);
	}

	function setSide(value: number) {
		side = Math.min(4, Math.max(0.5, value));
	}

	/* --- the square frame (n = 2), drawn to scale ------------------------- */
	const W = 300;
	const H = 220;
	const PAD = 18;
	/** Below this line sit the dimension ticks and the legend, never the square. */
	const BASE = 152;

	/** Pixels per unit of length: the nudged square fills that band, nothing else. */
	const frame = $derived(
		(() => {
			const growth = degree === 2 ? side + dx : side;
			const cu = Math.min((W - 2 * PAD) / growth, (BASE - PAD) / growth);
			return { cu, originX: PAD, originY: BASE };
		})()
	);
	const px = (v: number) => frame.originX + v * frame.cu;
	const py = (v: number) => frame.originY - v * frame.cu;

	/** n = 2 needs no abstraction: side × side, plus the two strips and the corner. */
	const square = $derived(
		degree === 2
			? {
					x0: px(0),
					y0: py(side),
					size: side * frame.cu,
					grow: dx * frame.cu
				}
			: null
	);

	/** n ≥ 3: the drawing is out of dimensions, so show the n equal slabs instead. */
	const tiles = $derived(
		degree === 2
			? []
			: Array.from({ length: degree }, (_, i) => ({
					i,
					x: PAD + i * ((W - 2 * PAD) / degree),
					w: (W - 2 * PAD) / degree - 6
				}))
	);
	const tileH = 74;

	/** Exponents as plain superscripts: x³ rather than the parse hazard x^{3}. */
	const xp = (exponent: number) => (exponent === 1 ? 'x' : `x${sup(exponent)}`);
	/** One of the n slabs: area × thickness, with x⁰ spelled out of the way. */
	const slab = $derived(degree === 1 ? 'dx' : `${xp(degree - 1)}·dx`);
	const slabArea = $derived(degree === 1 ? '一张一维的线段' : xp(degree - 1));

	const toneJunk = 'text-[var(--red)]';
</script>

<figure class="powerrule my-10">
	<div class="panels">
		{#if square}
			<svg
				viewBox="0 0 {W} {H}"
				class="block h-auto w-full"
				role="img"
				aria-label="边长 {short(side)} 的正方形，右边与上边各加宽 dx = {trim(
					dx
				)}，右下角是 dx 的小正方形"
			>
				<rect x={square.x0} y={square.y0} width={square.size} height={square.size} class="core" />
				<!-- the two strips that survive ÷ dx -->
				<rect x={px(side)} y={square.y0} width={square.grow} height={square.size} class="strip" />
				<rect
					x={square.x0}
					y={py(side + dx)}
					width={square.size}
					height={square.grow}
					class="strip"
				/>
				<!-- the corner: area (dx)², which is why it dies under ÷ dx -->
				<rect
					x={px(side)}
					y={py(side + dx)}
					width={square.grow}
					height={square.grow}
					class="corner"
				/>
				<text x={px(side / 2)} y={py(side / 2)} class="lab" text-anchor="middle">
					x² = {num(side * side, 3)}
				</text>
				<!-- a hairline strip has no room for a label; the ledger below carries it -->
				{#if square.grow > 26}
					<text x={px(side + dx / 2)} y={py(side / 2)} class="lab accent" text-anchor="middle">
						{short(dx * side)}
					</text>
					<text x={px(side / 2)} y={py(side + dx / 2) + 3} class="lab accent" text-anchor="middle">
						{short(dx * side)}
					</text>
				{/if}
				<g class="dim">
					<line x1={square.x0} y1={py(0) + 8} x2={px(side)} y2={py(0) + 8} />
					<text x={px(side / 2)} y={py(0) + 20} text-anchor="middle">x = {short(side)}</text>
					<line x1={px(side)} y1={py(0) + 8} x2={px(side + dx)} y2={py(0) + 8} />
					<text x={px(side + dx / 2)} y={py(0) + 20} text-anchor="middle">dx</text>
				</g>
				<!-- the legend repeats what the colour already says, at any dx -->
				<text x={PAD} y={BASE + 44} class="lab accent">
					两条细条：各是 x·dx = {num(dx * side, 6)}
				</text>
				<g class={toneJunk}>
					<text x={PAD} y={BASE + 62} class="lab fill-current">
						右下角那块小正方形：dx² = {num(dx * dx, 6)}
					</text>
				</g>
			</svg>
		{:else}
			<svg
				viewBox="0 0 {W} {H}"
				class="block h-auto w-full"
				role="img"
				aria-label={`x${sup(degree)} 被推了一下：${degree} 张面积为 ${degree === 1 ? '一维线段' : `x${sup(degree - 1)}`}、厚为 dx 的薄片，外加一堆边角料`}
			>
				<text x={PAD} y={30} class="lab">
					(x + dx){sup(degree)} − x{sup(degree)} ＝ {degree} 张薄片 + 边角料
				</text>
				{#each tiles as tile (tile.i)}
					<rect x={tile.x} y={52} width={tile.w} height={tileH} class="strip" rx="3" />
					<text x={tile.x + tile.w / 2} y={52 + tileH / 2} class="lab accent" text-anchor="middle">
						{slab}
					</text>
				{/each}
				<rect
					x={PAD}
					y={52 + tileH + 18}
					width={Math.max(3, (W - 2 * PAD) * Math.min(0.9, junk / (firstOrder || 1)))}
					height={14}
					class="corner"
					rx="2"
				/>
				<text x={PAD + 4} y={52 + tileH + 46} class="lab">
					边角料 {terms
						.slice(2)
						.map((t) => t.text)
						.join(' + ') || '（n = 1 没有破项）'} = {num(junk, 6)}
				</text>
				<text x={PAD} y={H - 14} class="lab faint">
					{degree} 张一模一样的薄片 ⇒ 系数就是 {degree}；每张的底面是 {slabArea}
				</text>
			</svg>
		{/if}

		<div class="ledger">
			<div class="ledger-title">Δ 的成分（按大小）</div>
			{#each terms as term (term.k)}
				<div class={['row', { junk: term.k > 1 }]}>
					<span class="term">{term.text}</span>
					<span class="barwrap">
						<span
							class="bar"
							style="width: {Math.max(0.5, (term.value / (terms[0].value || 1)) * 100)}%"
						></span>
					</span>
					<span class="val">{num(term.value, 6)}</span>
				</div>
			{/each}
			<div class="share">破项占 Δ：{trim(Math.round(junkShare * 1000) / 1000)}%</div>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			x = {short(side)}，dx = {trim(dx)} ⇒ Δ = (x + dx){sup(degree)} − x{sup(degree)} =
			<strong>{num(total, 6)}</strong>
		</li>
		<li>
			一阶项 {terms[0].text} = <strong>{num(firstOrder, 6)}</strong>，破项共 {num(junk, 6)}（占 Δ 的
			{trim(Math.round(junkShare * 1000) / 1000)}%）
		</li>
		<li>
			Δ ÷ dx = <strong>{num(total / dx, 4)}</strong> → 趋近值 {rule.text} = {num(rule.value, 4)}
		</li>
		{#if degree === 2}
			<li class="tone-junk">
				那条破项在图上有名字：右下角那块边长 dx 的正方形。dx 越小，它占的比例越低 —— 除掉一个 dx
				之后它还剩着一个 dx，所以趋近 0。
			</li>
		{:else if degree === 1}
			<li class="tone-junk">
				一维没有破项：一条长 x 的线段推一下只多出一段 dx，Δ ÷ dx 永远正好等于 1，所以导数是常数。
			</li>
		{:else}
			<li class="tone-junk">
				薄片恰好 {degree} 张、每张一样大 ⇒ 前面的系数就是 {degree}；剩下的棱与角全都带着
				dx²、dx³，除掉一个 dx 之后仍剩 dx，同样趋近 0。
			</li>
		{/if}
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>x = {short(side)}</span>
			<input
				type="range"
				min="0.5"
				max="4"
				step="0.1"
				value={side}
				aria-label="当前的 x，也就是正方形的边长"
				oninput={(e) => setSide(Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>dx = {trim(dx)}</span>
			<input
				type="range"
				min="0"
				max={NUDGE_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="推动量 dx，从 0.5 到 0.001"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each DEGREES as d (d)}
			<button class={['ctrl', { on: degree === d }]} onclick={() => (degree = d)}>
				{`x${sup(d)}`}
			</button>
		{/each}
		{#each SIDES as s (s)}
			<button class={['ctrl', { on: side === s }]} onclick={() => (side = s)}>x = {s}</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.powerrule {
		max-width: 46rem;
		margin-left: auto;
		margin-right: auto;
	}

	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 0.5rem;
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		padding: 0.5rem;
		background: var(--bg-panel);
	}

	.core {
		fill: color-mix(in oklab, var(--fg) 8%, transparent);
		stroke: var(--fg);
		stroke-width: 1.4;
	}

	/* the slabs that survive the division by dx */
	.strip {
		fill: color-mix(in oklab, var(--accent) 34%, transparent);
		stroke: var(--accent);
		stroke-width: 1.2;
	}

	/* and the junk that does not */
	.corner {
		fill: color-mix(in oklab, var(--red) 55%, transparent);
		stroke: var(--red);
		stroke-width: 1;
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 11px;
		paint-order: stroke fill;
		stroke: var(--bg-panel);
		stroke-width: 3;
	}

	.lab.accent {
		fill: var(--accent);
	}

	.lab.faint {
		fill: var(--fg-faint);
	}

	.dim line {
		stroke: var(--fg-faint);
		stroke-width: 1;
	}

	.dim text {
		fill: var(--fg-faint);
		font-family: var(--font-mono);
		font-size: 10px;
	}

	/* the binomial ledger: one row per summand, junk marked as junk */
	.ledger {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.35rem;
		font-family: var(--font-mono);
		font-size: 0.76rem;
		color: var(--fg-muted);
		padding: 0.25rem 0.4rem;
	}

	.ledger-title {
		letter-spacing: 0.08em;
		color: var(--fg-faint);
		font-size: 0.72rem;
	}

	.row {
		display: grid;
		grid-template-columns: 6.5rem 1fr 5rem;
		align-items: center;
		gap: 0.4rem;
	}

	.row.junk .term,
	.row.junk .val {
		color: var(--red);
	}

	.barwrap {
		display: block;
		height: 0.7rem;
		border-radius: 2px;
		background: color-mix(in oklab, var(--fg) 8%, transparent);
		overflow: hidden;
	}

	.bar {
		display: block;
		height: 100%;
		background: var(--accent);
	}

	.row.junk .bar {
		background: color-mix(in oklab, var(--red) 70%, transparent);
	}

	.val {
		text-align: right;
	}

	.share {
		color: var(--fg-faint);
		font-size: 0.72rem;
	}

	.statements {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		line-height: 1.55;
		color: var(--fg-muted);
		padding-left: 1.1rem;
	}

	.tone-junk {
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
