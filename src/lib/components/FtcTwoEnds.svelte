<script lang="ts">
	/**
	 * Chapter 11, the payoff: the fundamental theorem, drawn as two panels that must agree.
	 *
	 * Left: the area under the velocity from a to b — the thing the integral is, defined by adding up
	 * infinitely many slivers. Right: one antiderivative F, shifted up or down by an arbitrary C, with the
	 * two heights F(b) + C and F(a) + C marked. Their difference is the same number as the area, for every
	 * C — which is why the constant can be ignored, and why an integral that looks like it needs the whole
	 * continuum turns out to need exactly two inputs.
	 */
	import {
		INTEGRAL_PRESETS,
		antiderivative,
		bracket,
		exact,
		type IntegralPreset
	} from '#lib/integral.ts';

	let {
		preset = INTEGRAL_PRESETS[0],
		caption = ''
	}: { preset?: IntegralPreset; caption?: string } = $props();

	const LIST = INTEGRAL_PRESETS;

	// defaults are the source's worked example: the area from 1 to 7 is 78
	const seed = () => ({ id: preset.id, a: 1, b: 7, C: 0 });
	let fnId = $state(seed().id);
	let left = $state(seed().a);
	let right = $state(seed().b);
	let C = $state(seed().C);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	/** the two ends must stay apart, and inside the window */
	const a = $derived(Math.min(left, active.b - 0.5));
	const b = $derived(Math.max(right, a + 0.5));
	const area = $derived(exact(active, a, b));
	const shifted = $derived(bracket(active, C, a, b));

	function pick(item: IntegralPreset) {
		fnId = item.id;
		left = Math.max(item.a, Math.min(left, item.b - 1));
		right = Math.min(item.b, Math.max(right, left + 0.5));
	}

	function num(v: number, digits = 6): string {
		if (!Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/* --- two panels, one picture -------------------------------------------------------------- */
	const W = 340;
	const H = 232;
	const PAD = { l: 14, r: 12, t: 28, b: 28 };
	const SPLIT = 168;
	const LEFT = { x0: PAD.l, x1: SPLIT - 10 };
	const RIGHT = { x0: SPLIT + 10, x1: W - PAD.r };

	const span = $derived(active.b - active.a);
	const lx = (t: number) => LEFT.x0 + ((LEFT.x1 - LEFT.x0) * (t - active.a)) / span;
	const rx = (t: number) => RIGHT.x0 + ((RIGHT.x1 - RIGHT.x0) * (t - active.a)) / span;

	const rawVHi = $derived(Math.max(active.yMax * 0.5, ...samples(active.v)));
	const rawVLo = $derived(Math.min(0, ...samples(active.v)));
	const vAir = $derived((rawVHi - rawVLo) * 0.1);
	const vHi = $derived(rawVHi + vAir);
	const vLo = $derived(rawVLo - vAir);
	const vy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - vLo)) / (vHi - vLo);

	/** the two heights the theorem reads — the panel is scaled to *them*, so the bracket stays legible even
	 *  when the antiderivative wanders far outside it */
	const fa = $derived(antiderivative(active, a, C));
	const fb = $derived(antiderivative(active, b, C));
	const fLo = $derived(Math.min(fa, fb));
	const fHi = $derived(Math.max(fa, fb));
	const fPad = $derived((fHi - fLo) * 0.6 || 1);
	const fy = (v: number) =>
		H - PAD.b - ((H - PAD.t - PAD.b) * (v - (fLo - fPad))) / (fHi - fLo + 2 * fPad);

	function samples(fn: (t: number) => number): number[] {
		const out: number[] = [];
		for (let i = 0; i <= 140; i++) out.push(fn(active.a + (span * i) / 140));
		return out;
	}

	function path(fn: (t: number) => number, scale: (v: number) => number): string {
		let d = '';
		for (let i = 0; i <= 180; i++) {
			const t = active.a + (span * i) / 180;
			d += `${i === 0 ? 'M' : 'L'}${rx(t).toFixed(2)},${scale(fn(t)).toFixed(2)}`;
		}
		return d;
	}

	const fCurve = $derived(path((t) => antiderivative(active, t, C), fy));

	/** the shaded area a..b on the left */
	const shaded = $derived.by(() => {
		const pts: string[] = [`${lx(a).toFixed(2)},${vy(0).toFixed(2)}`];
		for (let i = 0; i <= 120; i++) {
			const t = a + ((b - a) * i) / 120;
			pts.push(`${lx(t).toFixed(2)},${vy(active.v(t)).toFixed(2)}`);
		}
		pts.push(`${lx(b).toFixed(2)},${vy(0).toFixed(2)}`);
		return pts.join(' ');
	});
</script>

<figure class="ftc my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="左边是速度 {active.vText} 在 {num(a, 2)} 到 {num(b, 2)} 之间的面积 {num(
				area,
				4
			)}；右边是原函数加常数 C，两个端点高度之差 {num(shifted, 4)}——与面积相等，且与 C 无关"
		>
			<!-- left: the area itself -->
			<line x1={LEFT.x0} y1={vy(0)} x2={LEFT.x1} y2={vy(0)} class="axis" />
			<polygon points={shaded} class="area" />
			<path
				d={samples(active.v)
					.map((v, i) => {
						const t = active.a + (span * i) / 140;
						return `${i === 0 ? 'M' : 'L'}${lx(t).toFixed(2)},${vy(v).toFixed(2)}`;
					})
					.join('')}
				class="curve"
			/>
			<text x={LEFT.x0} y={PAD.t - 12} class="lab">面积 = 走了多远</text>
			<text x={LEFT.x0} y={PAD.t - 1} class="lab faint">把无数条窄条加起来</text>
			<text x={LEFT.x0} y={H - 14} class="lab faint">{num(a, 2)}</text>
			<text x={LEFT.x1} y={H - 14} class="lab faint" text-anchor="end">{num(b, 2)}</text>
			<text x={(LEFT.x0 + LEFT.x1) / 2} y={H - 5} class="lab accent" text-anchor="middle">
				{num(area, 4)}
			</text>

			<!-- right: one antiderivative, shifted by C (clipped: it may leave a panel scaled to two heights) -->
			<defs>
				<clipPath id="ftc-right">
					<rect
						x={RIGHT.x0 - 2}
						y={PAD.t - 8}
						width={RIGHT.x1 - RIGHT.x0 + 4}
						height={H - PAD.b - PAD.t + 12}
					/>
				</clipPath>
			</defs>
			<path d={fCurve} class="anti" clip-path="url(#ftc-right)" />
			<line x1={RIGHT.x0} y1={fy(fa)} x2={RIGHT.x1} y2={fy(fa)} class="level" />
			<line x1={RIGHT.x0} y1={fy(fb)} x2={RIGHT.x1} y2={fy(fb)} class="level" />
			<circle cx={rx(a)} cy={fy(fa)} r="3.2" class="dot" />
			<circle cx={rx(b)} cy={fy(fb)} r="3.2" class="dot" />
			<!-- the bracket: only these two heights matter -->
			<line x1={rx(b) + 6} y1={fy(fb)} x2={rx(b) + 6} y2={fy(fa)} class="bracket" />
			<text x={RIGHT.x0} y={PAD.t - 12} class="lab">原函数 {active.VText} + C</text>
			<text x={RIGHT.x0} y={PAD.t - 1} class="lab faint">C = {num(C, 0)}，整条上下平移</text>
			<text x={RIGHT.x0} y={H - 14} class="lab faint">{num(a, 2)}</text>
			<text x={RIGHT.x1} y={H - 14} class="lab faint" text-anchor="end">{num(b, 2)}</text>
			<text x={(RIGHT.x0 + RIGHT.x1) / 2} y={H - 5} class="lab accent" text-anchor="middle">
				两端高度差 = {num(shifted, 4)}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				左边：把 {num(a, 2)} 到 {num(b, 2)} 之间所有窄条加起来<br />
				<span class="mono accent">{num(area)}</span>
			</p>
			<p class="line verdict">
				右边：只读两个端点<br />
				<span class="mono">
					F({num(b, 2)}) − F({num(a, 2)}) = {num(antiderivative(active, b, C), 4)} −
					{num(antiderivative(active, a, C), 4)}
				</span>
				<br />
				<span class="mono accent">= {num(shifted)}</span>
			</p>
			<p class="hint">
				两边差 {num(area - shifted)}：C 拖到哪儿都一样，因为它同时加在两个高度上，一减就没了。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			左边那个面积是「把 {num(b - a, 2)} 秒里每一瞬间的 v · dt 全加起来」——它用到了区间里的每一个输入
		</li>
		<li>
			右边只看了两个输入：{num(a, 2)} 和 {num(b, 2)}。两个高度相减，就得到同一个数
		</li>
		<li class="tone-good">
			C = {num(C, 0)} 时 F(b) − F(a) = {num(shifted)}；把 C 拖到任何值，差都不动——常数被减法吃掉了
		</li>
		<li class="dim">这就是基本定理：算积分不用真的去加无穷多条，只要找到一个原函数，读两头</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>常数 C = {num(C, 0)}</span>
			<input
				type="range"
				min="-60"
				max="60"
				step="1"
				value={C}
				aria-label="原函数上加的常数 C"
				oninput={(e) => (C = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>左端 a = {num(a, 2)}</span>
			<input
				type="range"
				min={active.a}
				max={active.b - 0.5}
				step="0.25"
				value={a}
				aria-label="积分的左端 a"
				oninput={(e) => (left = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>右端 b = {num(b, 2)}</span>
			<input
				type="range"
				min={active.a + 0.5}
				max={active.b}
				step="0.25"
				value={b}
				aria-label="积分的右端 b"
				oninput={(e) => (right = Number(e.currentTarget.value))}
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
	.ftc {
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

	.area {
		fill: var(--plot-blue);
		opacity: 0.24;
	}

	.curve {
		fill: none;
		stroke: var(--plot-blue);
		stroke-width: 2;
	}

	.anti {
		fill: none;
		stroke: var(--plot-amber);
		stroke-width: 2;
	}

	/* the two heights that are all the theorem needs */
	.level {
		stroke: var(--plot-amber);
		stroke-width: 1;
		stroke-dasharray: 3 3;
		opacity: 0.8;
	}

	.dot {
		fill: var(--plot-amber);
		stroke: var(--bg-panel);
		stroke-width: 1.2;
	}

	.bracket {
		stroke: var(--accent);
		stroke-width: 2;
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
