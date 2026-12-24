<script lang="ts">
	/**
	 * Chapter 1 of the calculus series: cut a circle into N concentric rings,
	 * unroll each ring into a strip of height 2πr and width dr, then stand all
	 * the strips side by side under the graph of 2πr.
	 *
	 * The whole point is the gap between the approximate and the exact: a strip
	 * whose height is the *inner* circumference (2πr·dr) always undershoots, the
	 * leftover slivers sit between the rectangles and the straight line, and the
	 * total error is exactly πR·dr — so it vanishes as dr → 0, which is what lets
	 * an approximation be read as the triangle ½·R·2πR = πR².
	 *
	 * `exact` switches the strips from left-endpoint rectangles to trapezoids
	 * whose top edge rides the line, where the same sum comes out πR² with no
	 * error at all — the triangles are the entire story of the error term.
	 */
	let { n = 8, caption = '' }: { n?: number; caption?: string } = $props();

	/**
	 * The opening ring count, seeded through a closure: reading a destructured prop
	 * straight into `$state(...)` captures only its first value (Svelte warns about
	 * that), whereas a call reads it where the state is constructed.
	 */
	const seed = () => Math.max(1, Math.min(60, n));

	/** Ring count N (dr = R / N), clamped so both panels stay legible. */
	let rings = $state(seed());
	let R = $state(1);
	/** Which ring is highlighted; its strip carries the same colour on the right. */
	let mark = $state(Math.max(0, seed() - 2));
	let exact = $state(false);

	const RADII = [1, 2, 3];

	/* Left panel: the circle. */
	const CS = 240;
	/** User units per metre of radius, leaving room for the outer stroke. */
	const cu = $derived((CS / 2 - 14) / R);
	const cc = CS / 2;

	/* Right panel: the strips under the graph of 2πr. */
	const BW = 320;
	const BH = 240;
	const PAD = { l: 34, r: 12, t: 16, b: 28 };

	const dr = $derived(R / rings);
	/** Highest strip height is the outer circumference 2πR. */
	const ymax = $derived(2 * Math.PI * R);

	const bx = (r: number) => PAD.l + ((BW - PAD.l - PAD.r) * r) / R;
	const by = (h: number) => BH - PAD.b - ((BH - PAD.t - PAD.b) * h) / ymax;

	/** Trim ugly floats without drifting between fixed and trimmed digits. */
	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits);
	}

	/** Ratios like dr = R/N keep at most 4 digits but never gain trailing zeros. */
	function trim(v: number): string {
		return String(Math.round(v * 1e4) / 1e4);
	}

	const circumference = (r: number) => 2 * Math.PI * r;

	/** Σ 2πr·dr with left-endpoint heights (the honest approximation). */
	const stripSum = $derived((2 * Math.PI * dr ** 2 * ((rings - 1) * rings)) / 2);
	/** Trapezoids whose top edge rides the line tile the triangle: same sum, no error. */
	const trapSum = $derived(
		Array.from(
			{ length: rings },
			(_, i) => 0.5 * (circumference(i * dr) + circumference((i + 1) * dr)) * dr
		).reduce((total, one) => total + one, 0)
	);
	const circleArea = $derived(Math.PI * R ** 2);
	/** πR²(N−1)/N = πR·dr, so the shortfall is visible as a formula too. */
	const shortfall = $derived(circleArea - stripSum);

	type Strip = { i: number; x0: number; w: number; points: string };

	const strips = () => {
		const out: Strip[] = [];
		for (let i = 0; i < rings; i += 1) {
			const r0 = i * dr;
			const x0 = bx(r0);
			const w = bx(r0 + dr) - x0;
			const top = by(circumference(r0));
			const base = by(0);
			const points = exact
				? `${x0},${base} ${x0},${top} ${x0 + w},${by(circumference(r0 + dr))} ${x0 + w},${base}`
				: `${x0},${base} ${x0},${top} ${x0 + w},${top} ${x0 + w},${base}`;
			out.push({ i, x0, w, points });
		}
		return out;
	};

	const indices = () => Array.from({ length: rings }, (_, i) => i);

	/** The sliver sitting on top of each rectangle — the accumulated error, drawn. */
	const slivers = () => {
		if (exact) return [];
		const out: { i: number; points: string }[] = [];
		for (let i = 0; i < rings - 1; i += 1) {
			const r0 = i * dr;
			const x0 = bx(r0);
			const x1 = bx(r0 + dr);
			const h0 = by(circumference(r0));
			const h1 = by(circumference(r0 + dr));
			out.push({ i, points: `${x0},${h0} ${x1},${h0} ${x1},${h1}` });
		}
		return out;
	};

	function setRings(value: number) {
		rings = Math.max(1, Math.min(60, value));
		mark = Math.min(mark, rings - 1);
	}

	const markRadius = $derived(Math.min(mark, rings - 1) * dr);

	/** Ring `i` of the circle ↔ strip `i` of the graph: one shared highlight. */
	const toneMark = 'text-orange-600 dark:text-orange-400';
</script>

<figure class="rings my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {CS} {CS}"
			class="block h-auto w-full"
			role="img"
			aria-label="半径 {trim(R)} 的圆被切成 {rings} 层同心圆环，第 {mark + 1} 层高亮"
		>
			{#each indices() as i (i)}
				<circle
					cx={cc}
					cy={cc}
					r={(i + 0.5) * dr * cu}
					fill="none"
					class={['ring', { marked: i === mark && i < rings }]}
					stroke-width={dr * cu}
				/>
			{/each}
			<circle cx={cc} cy={cc} r={R * cu} class="rim" />
			<g class={toneMark}>
				<line x1={cc} y1={cc} x2={cc + (markRadius + dr / 2) * cu} y2={cc} stroke="currentColor" />
				<text
					x={cc + (markRadius + dr / 2) * cu + 4}
					y={cc - 5}
					class="fill-current font-mono text-[13px] font-bold"
				>
					r
				</text>
			</g>
		</svg>

		<svg
			viewBox="0 0 {BW} {BH}"
			class="block h-auto w-full"
			role="img"
			aria-label="每一层环拉直成宽 dr、高 2πr 的条带，并排站在直线 2πr 下方"
		>
			<!-- the exact area: the triangle under y = 2πr -->
			<polygon
				points={`${bx(0)},${by(0)} ${bx(R)},${by(0)} ${bx(R)},${by(ymax)}`}
				class="triangle"
			/>
			{#each strips() as strip (strip.i)}
				<polygon points={strip.points} class={['strip', { marked: strip.i === mark }]} />
			{/each}
			{#each slivers() as sliver (sliver.i)}
				<polygon points={sliver.points} class="sliver" />
			{/each}

			<!-- the graph itself: a straight line of slope 2π -->
			<line x1={bx(0)} y1={by(0)} x2={bx(R)} y2={by(ymax)} class="graph" />
			<line x1={bx(0)} y1={by(0)} x2={bx(R)} y2={by(0)} class="axis" />
			<line x1={bx(0)} y1={by(0)} x2={bx(0)} y2={PAD.t} class="axis" />
			<text x={bx(R) - 2} y={by(ymax) - 6} class="ticklabel" text-anchor="end">y = 2πr</text>
			<text x={bx(R)} y={BH - 10} class="ticklabel" text-anchor="end">r = {trim(R)}</text>
			<text x={PAD.l + 4} y={BH - 10} class="ticklabel">r = 0</text>
		</svg>
	</div>

	<ul class="statements my-3 flex flex-col gap-1">
		<li>dr = R ÷ N = {trim(R)} ÷ {rings} = <strong>{trim(dr)}</strong></li>
		<li>
			{exact ? 'Σ 梯形面积（上边贴住直线）' : 'Σ 2πr·dr（矩形，用内圈周长）'} =
			<strong>{num(exact ? trapSum : stripSum)}</strong>
		</li>
		<li>圆面积 πR² = <strong>{num(circleArea)}</strong></li>
		{#if exact}
			<li class="tone-good">梯形拼法没有误差：每一条上边就是直线本身。</li>
		{:else}
			<li>
				少算了 <strong>{num(shortfall)}</strong>，恰好等于 πR·dr = {num(Math.PI * R * dr)} —— 就是那些小三角。
			</li>
		{/if}
		<li>
			三角形：½ × 底 × 高 = ½ × {trim(R)} × {num(ymax)} = <strong>{num(circleArea)}</strong>
		</li>
	</ul>

	<div class="controls">
		<label class="slider">
			<span>环数 N = {rings}</span>
			<input
				type="range"
				min="1"
				max="60"
				step="1"
				value={rings}
				aria-label="环数 N，dr 等于 R 除以 N"
				oninput={(e) => setRings(Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>高亮第 {Math.min(mark, rings - 1) + 1} 层</span>
			<input
				type="range"
				min="0"
				max={Math.max(0, rings - 1)}
				step="1"
				value={Math.min(mark, rings - 1)}
				aria-label="高亮第几层环（从里往外数）"
				oninput={(e) => (mark = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		<button class={['ctrl', { on: !exact }]} onclick={() => (exact = false)}>
			近似矩形 2πr·dr
		</button>
		<button class={['ctrl', { on: exact }]} onclick={() => (exact = true)}>精确梯形</button>
		{#each RADII as r (r)}
			<button class={['ctrl', { on: R === r }]} onclick={() => (R = r)}>R = {r}</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style>
	.rings {
		max-width: 42rem;
		margin-left: auto;
		margin-right: auto;
	}

	/* Two diagrams side by side on a wide pane, stacked before they get cramped. */
	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 0.5rem;
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		padding: 0.5rem;
		background: var(--bg-panel);
	}

	.ring {
		stroke: color-mix(in oklab, var(--accent) 30%, transparent);
	}

	.ring.marked {
		stroke: color-mix(in oklab, var(--accent) 75%, transparent);
	}

	.rim {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.2;
	}

	.strip {
		fill: color-mix(in oklab, var(--accent) 20%, transparent);
		stroke: var(--accent);
		stroke-width: 1;
	}

	.strip.marked {
		fill: color-mix(in oklab, var(--accent) 52%, transparent);
		stroke: var(--accent);
		stroke-width: 1.6;
	}

	.sliver {
		fill: var(--red);
		stroke: none;
		opacity: 0.4;
	}

	.triangle {
		fill: color-mix(in oklab, var(--fg) 6%, transparent);
		stroke: none;
	}

	.graph {
		stroke: var(--fg);
		stroke-width: 2;
	}

	.axis {
		stroke: var(--fg-faint);
		stroke-width: 1.2;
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
