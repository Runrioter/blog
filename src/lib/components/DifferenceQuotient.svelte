<script lang="ts">
	/**
	 * Chapter 8, first half: the difference quotient drawn as a function of its **own** input.
	 *
	 * Chapters 2–7 kept the nudge in the numerator and asked what happened to the ratio. This figure
	 * makes the ratio a function of the nudge, g(h) = (f(a+h) − f(a)) ÷ h — which is precisely what the
	 * formal definition of a derivative writes down, and what chapter 3's binomial expansion already
	 * hands back for x³: 12 + 6h + h². Seen this way it is an ordinary curve with one input missing
	 * (h = 0 is 0 ÷ 0), so "the limit" becomes visible: the height the curve leans toward at the hole.
	 * `#lib/limits.ts` also evaluates both sides, which is how the corner |x| shows up as two different
	 * heights instead of as a missing tangent — the same fact chapter 2 met from the other side.
	 */
	import { DIFF_PRESETS, quotient, type DiffPreset } from '#lib/limits.ts';

	let { preset = DIFF_PRESETS[0], caption = '' }: { preset?: DiffPreset; caption?: string } =
		$props();

	const LIST = DIFF_PRESETS;
	/** |h| on a log ladder: one arrow press halves the nudge, in either direction. */
	const MAGNITUDES = [2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002];

	const seed = () => ({ id: preset.id, mag: MAGNITUDES.indexOf(0.5), sign: 1 });
	let fnId = $state(seed().id);
	let magIndex = $state(seed().mag);
	let sign = $state(seed().sign);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const magnitude = $derived(MAGNITUDES[magIndex]);
	const h = $derived(sign * magnitude);
	const value = $derived(quotient(active, h));
	const right = $derived(quotient(active, magnitude));
	const left = $derived(quotient(active, -magnitude));

	function pick(next: DiffPreset) {
		fnId = next.id;
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	function gapText(): string {
		if (!active.exists) return '两边不同高，所以没有这个差值';
		return `离极限还差 ${num(Math.abs(value - active.limit), 6)}`;
	}

	/* --- plot of g(h): value range comes from the curve itself ------------------------------ */
	const W = 320;
	const H = 250;
	const PAD = { l: 18, r: 14, t: 16, b: 28 };
	const hMax = 1.1;
	/** sample the quotient once for the picture and once for the vertical range */
	const samples = $derived.by(() => {
		const out: { h: number; v: number }[] = [];
		for (let i = 0; i <= 220; i++) {
			const t = -hMax + (2 * hMax * i) / 220;
			if (Math.abs(t) < 1e-4) continue; // the hole, not a value
			out.push({ h: t, v: quotient(active, t) });
		}
		return out;
	});
	const lo = $derived(Math.min(...samples.map((p) => p.v), active.exists ? active.limit : -1));
	const hi = $derived(Math.max(...samples.map((p) => p.v), active.exists ? active.limit : 1));
	/** keep the limit line off both edges so its label has room */
	const vLo = $derived(lo - (hi - lo) * 0.12);
	const vHi = $derived(hi + (hi - lo) * 0.12);
	const hx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v + hMax)) / (2 * hMax);
	const vy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - vLo)) / (vHi - vLo);
	const curve = $derived(
		samples
			.map((p, i) => `${i === 0 ? 'M' : 'L'}${hx(p.h).toFixed(2)},${vy(p.v).toFixed(2)}`)
			.join('')
	);
</script>

<figure class="diffquot my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="差商 g(h)（{active.fnName} 在 {active.at} 处）随 h 变化的曲线：h = 0 处是个洞{active.exists
				? `，两边都朝 ${num(active.limit, 4)} 靠`
				: '，左右两边停在不同高度'}。当前 h = {num(h, 3)} 对应 {num(value, 6)}"
		>
			<!-- the missing input and the height it leans toward -->
			{#if active.exists}
				<line x1={PAD.l} y1={vy(active.limit)} x2={W - PAD.r} y2={vy(active.limit)} class="limit" />
				<circle cx={hx(0)} cy={vy(active.limit)} r="3.6" class="hole" />
			{/if}
			<path d={curve} class="curve" />
			<line x1={hx(0)} y1={PAD.t} x2={hx(0)} y2={H - PAD.b} class="axis" />

			<!-- where this nudge lands, and a guide to read its height -->
			<line x1={PAD.l} y1={vy(value)} x2={hx(h)} y2={vy(value)} class="guide" />
			<circle cx={hx(h)} cy={vy(value)} r="3.8" class="dot" />

			<text x={PAD.l + 2} y={PAD.t + 4} class="lab">
				差商 g(h)：f = {active.fnName}，在 {num(active.at, 0)} 处
			</text>
			<text x={PAD.l + 2} y={PAD.t + 17} class="lab faint"> 画的是「比值本身」，不是原函数 </text>
			<text
				x={W - PAD.r}
				y={H - 16}
				class="lab {active.exists ? 'accent' : 'tone'}"
				text-anchor="end"
			>
				{active.exists ? `洞上的高度 = ${num(active.limit, 4)}` : '左 −1、右 +1：洞上没有共同高度'}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				h 轴：{num(-hMax, 1)} … {num(hMax, 1)} · h = 0 没定义
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				此刻 <span class="mono">h = {num(h, 4)}</span> ⇒
				<span class="mono accent">差商 = {num(value, 6)}</span><br />
				<span class="faint">{gapText()}</span>
			</p>
			<div class="rows">
				<div class="row head">
					<span>从右推 +h</span>
					<span>差商</span>
					<span>从左推 −h</span>
					<span>差商</span>
				</div>
				{#each [1, 0.2, 0.05, 0.01, 0.005] as m (m)}
					{const rv = $derived(quotient(active, m))}
					{const lv = $derived(quotient(active, -m))}
					<div class={['row', { now: m === magnitude }]}>
						<span class="mono">+{num(m, 3)}</span>
						<span class="mono">{num(rv, 6)}</span>
						<span class="mono">−{num(m, 3)}</span>
						<span class="mono">{num(lv, 6)}</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				{active.exists
					? '两列同时往同一个数挤——这就是「极限等于它」的全部意思。'
					: '两列各自稳定，却停在两个数上：这时候没人能说「那个逼近值」是多少。'}
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			f = {active.fnName} 在 x = {num(active.at, 2)} 处，差商写成 h 的函数：g(h) = [ f({num(
				active.at,
				0
			)} + h) − f({num(active.at, 0)}) ] ÷ h
		</li>
		<li>
			{active.id === 'cube'
				? '第 3 章的二项式展开正好把括号除干净了：g(h) = 12 + 6h + h²——除了 h = 0，它就是条抛物线'
				: `h = ${num(magnitude, 3)} 时，右边给 ${num(right, 6)}、左边给 ${num(left, 6)}`}
		</li>
		<li class={active.exists ? 'tone-good' : 'tone-junk'}>
			{active.exists
				? `h 一路缩到 ${num(magnitude, 3)}，差商离 ${num(active.limit, 4)} 只剩 ${num(
						Math.abs(value - active.limit),
						6
					)}——它逼近这个数，但从来没有等于它`
				: 'h = +0.005 给 +1、h = −0.005 给 −1：谁也不让谁，这个导数不存在（第 2 章那个尖角）'}
		</li>
		<li class="dim">
			形式定义写的就是这张图：极限符号 lim(h→0) 只是把「两列一起挤」这件事写成一行字
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>|h| = {num(magnitude, 3)}</span>
			<input
				type="range"
				min="0"
				max={MAGNITUDES.length - 1}
				step="1"
				value={magIndex}
				aria-label="那一推的大小"
				oninput={(e) => (magIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as p (p.id)}
			<button class={['ctrl', { on: p.id === fnId }]} onclick={() => pick(p)} title={p.note}>
				{p.fnName} @ {p.at}
			</button>
		{/each}
		<button class={['ctrl side', { on: sign < 0 }]} onclick={() => (sign = -1)}>从左边推</button>
		<button class={['ctrl side', { on: sign > 0 }]} onclick={() => (sign = 1)}>从右边推</button>
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.diffquot {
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
		stroke-width: 2;
	}

	/* the height the two sides agree on */
	.limit {
		stroke: var(--accent);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}

	.hole {
		fill: var(--bg-panel);
		stroke: var(--accent);
		stroke-width: 1.8;
	}

	.guide {
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}

	.dot {
		fill: var(--plot-blue);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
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

	.accent {
		fill: var(--accent);
	}

	.tone {
		fill: var(--red);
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
		line-height: 1.6;
		color: var(--fg-muted);
		overflow-wrap: anywhere;
	}

	.mono {
		font-family: var(--font-mono);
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

	.tone-junk {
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
