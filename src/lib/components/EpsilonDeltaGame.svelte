<script lang="ts">
	/**
	 * Chapter 8, second half: "approach" turned into a game you either can or cannot always win.
	 *
	 * The skeptic asks how far we have to zoom before a curve counts as straight; the mathematician's
	 * answer is to insist on winning no matter how small the opponent's tolerance gets. This figure is
	 * that argument with sliders: ε is the height band the skeptic demands, δ is the input window the
	 * house is allowed to choose, and the round is won exactly when every output produced inside |h| ≤ δ
	 * lands inside the band. `#lib/limits.ts` measures the true output range over the window (sampling
	 * both a linear sweep and a geometric one, since sin(1/h) outruns any uniform grid), so losing is a
	 * measurement rather than an assertion — and the two unwinnable presets fail in visibly different
	 * ways: the jump can never narrow below width 1, the oscillator never below width 2, while the
	 * damped h·sin(1/h) is winnable because its envelope shrinks with δ.
	 */
	import {
		EPS_STEPS,
		LIMIT_FNS,
		TRUSTABLE_H,
		bestDelta,
		fits,
		outputRange,
		type LimitFn
	} from '#lib/limits.ts';

	let { fn = LIMIT_FNS[0], caption = '' }: { fn?: LimitFn; caption?: string } = $props();

	const LIST = LIMIT_FNS;
	/** Windows the figure offers, biggest to smallest — the smallest is still above the noise floor. */
	const WINDOWS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002];

	const seed = () => ({ id: fn.id, win: WINDOWS.indexOf(0.5), eps: EPS_STEPS.indexOf(0.5) });
	let fnId = $state(seed().id);
	let winIndex = $state(seed().win);
	let epsIndex = $state(seed().eps);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	const delta = $derived(WINDOWS[winIndex]);
	const epsilon = $derived(EPS_STEPS[epsIndex]);
	const range = $derived(outputRange(active, delta));
	const width = $derived(range.max - range.min);
	const winnable = $derived(fits(active, delta, epsilon));
	const room = $derived(bestDelta(active, epsilon));

	function pick(next: LimitFn) {
		fnId = next.id;
	}

	function num(v: number, digits = 4): string {
		if (!Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/** Small numbers need extra decimals to stay honest: 0.000999833 must not print as 0.001000, or
	 *  the figure would name a window as winnable and then refuse to let you choose it. */
	function tight(v: number): string {
		if (!Number.isFinite(v) || v === 0) return num(v, 6);
		const digits = Math.min(9, Math.max(4, -Math.floor(Math.log10(Math.abs(v))) + 3));
		return v.toFixed(digits).replace('-', '−');
	}

	/** how far the outputs overshoot the band, measured in ε's own units — which is exactly the
	 *  test `fits` applies: both edges of the output range have to be inside */
	const reach = $derived(
		active.limit === null
			? width / 2
			: Math.max(Math.abs(range.min - active.limit), Math.abs(range.max - active.limit))
	);
	const exceed = $derived(Math.max(reach - epsilon, 0));
	const barPct = $derived(Math.min(reach / epsilon, 1.6) * 62.5);

	/* --- the squeeze picture: both axes follow the current window --------------------------- */
	const W = 320;
	const H = 250;
	const PAD = { l: 18, r: 14, t: 16, b: 28 };
	const view = $derived(delta * 1.05);
	/** the vertical span comes from the curve inside that window, padded toward the band */
	const span = $derived(
		Math.max(width, active.limit === null ? 1 : epsilon * 2, TRUSTABLE_H) * 1.6
	);
	const centre = $derived(active.limit ?? (range.min + range.max) / 2);
	const hx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v + view)) / (2 * view);
	const vy = (v: number) => H - PAD.b - ((H - PAD.t - PAD.b) * (v - (centre - span))) / (2 * span);
	const clipId = 'edq-clip';

	const curve = $derived.by(() => {
		const n = 300;
		let d = '';
		for (let i = 0; i <= n; i++) {
			const t = -view + (2 * view * i) / n;
			if (t === 0) continue;
			const v = active.f(t);
			if (!Number.isFinite(v)) continue;
			d += `${d === '' ? 'M' : 'L'}${hx(t).toFixed(2)},${vy(v).toFixed(2)}`;
		}
		return d;
	});
	const guides = $derived(active.id === 'jump' ? [1, 2] : active.id === 'wild' ? [-1, 1] : []);
</script>

<figure class="epsdel my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="把窗口收进 |h| ≤ {num(delta, 4)}：{active.name} 的输出横跨 {num(
				range.min,
				4
			)} 到 {num(range.max, 4)}，宽 {num(width, 4)}；要求的带宽是 ±{num(
				epsilon,
				4
			)}{active.limit !== null && winnable ? '，全都落在带子里' : '，落不进去'}"
		>
			<defs>
				<clipPath id={clipId}>
					<rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
				</clipPath>
			</defs>

			{#if active.limit !== null}
				<!-- the demanded band around the alleged limit -->
				<rect
					x={PAD.l}
					y={vy(active.limit + epsilon)}
					width={W - PAD.l - PAD.r}
					height={Math.abs(vy(active.limit + epsilon) - vy(active.limit - epsilon))}
					class="band"
				/>
				<line x1={PAD.l} y1={vy(active.limit)} x2={W - PAD.r} y2={vy(active.limit)} class="limit" />
			{:else}
				{#each guides as g (g)}
					<line x1={PAD.l} y1={vy(g)} x2={W - PAD.r} y2={vy(g)} class="limit" />
				{/each}
			{/if}

			<g clip-path="url(#{clipId})">
				<path d={curve} class="curve" />
				<!-- the actual spread of outputs inside this window -->
				<rect
					x={hx(-delta)}
					y={vy(range.max)}
					width={hx(delta) - hx(-delta)}
					height={Math.max(Math.abs(vy(range.max) - vy(range.min)), 1)}
					class="spread"
				/>
			</g>

			<!-- the window we are allowed to choose -->
			<line x1={hx(-delta)} y1={PAD.t} x2={hx(-delta)} y2={H - PAD.b} class="wall" />
			<line x1={hx(delta)} y1={PAD.t} x2={hx(delta)} y2={H - PAD.b} class="wall" />
			<line x1={hx(0)} y1={PAD.t} x2={hx(0)} y2={H - PAD.b} class="axis" />

			<text x={PAD.l + 2} y={PAD.t + 4} class="lab">
				{active.name}
			</text>
			<text x={PAD.l + 2} y={PAD.t + 17} class="lab faint">
				蓝带 = 对方要的带宽 · 橙框与阴影 = 我方窗口
			</text>
			<text x={W - PAD.r} y={H - 16} class="lab {winnable ? 'accent' : 'tone'}" text-anchor="end">
				带宽 ±{num(epsilon, 4)} · 实际宽 {num(width, 4)}
			</text>
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				窗口 ±{num(delta, 4)} · {active.limit !== null
					? `中线 ${num(active.limit, 4)}`
					: '没有共同中线'}
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				<span class="tag">你出 ε</span> <span class="mono">{num(epsilon, 4)}</span> ⇒ 要的输出区间
				<span class="mono">
					{active.limit !== null
						? `${num(active.limit - epsilon, 4)} … ${num(active.limit + epsilon, 4)}`
						: '（先要有个中线才行）'}
				</span>
			</p>
			<p class="line">
				<span class="tag">我选 δ</span> <span class="mono">{num(delta, 4)}</span> ⇒ 输出实际落在
				<span class="mono accent-text">{num(range.min, 6)} … {num(range.max, 6)}</span>
			</p>
			<div class="gauge">
				<div class="track">
					<i class="need" style="left: 62.5%"></i>
					<b class={['fill', { bad: !winnable }]} style="width: {barPct.toFixed(1)}%"></b>
				</div>
				<p class="verdict {winnable ? 'tone-good' : 'tone-junk'}">
					{winnable
						? '这一轮守住了：窗口里的每个输出都在带子里'
						: active.limit === null
							? `输出了多高都没准：横跨 ${num(width, 4)}，压根没有一条中线`
							: `溢出 ${tight(exceed)}，而带子只有 ±${num(epsilon, 4)} —— 窗口再缩一格`}
				</p>
			</div>
			<p class="hint">
				{room === 0
					? '找不到任何能守住的 δ：不管把窗口缩多小，输出的宽度都不再变窄——这个极限不存在。'
					: `这个 ε 下能赢的最大窗口约 |h| ≤ ${tight(room)}（再大就漏出去）`}
			</p>
			<p class="hint faint">
				窗口不会缩到 {TRUSTABLE_H.toExponential(0)} 以下：再小，差商里那两个相减的数已经只剩浮点误差了。
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			对手出招：要求输出离{active.limit !== null ? ` ${num(active.limit, 4)} ` : '某个高度 '}不超过
			ε =
			{num(epsilon, 4)}——随他多小
		</li>
		<li>
			应战：把窗口收到 |h| ≤ {num(delta, 4)}，输出真的只横跨 {num(range.min, 6)} … {num(
				range.max,
				6
			)}，宽
			{num(width, 6)}
		</li>
		<li class={winnable ? 'tone-good' : 'tone-junk'}>
			{winnable
				? `守住了。而且这个 ε 下最宽的赢法是 |h| ≤ ${tight(room)} —— ε 越小，这个数字越小，但它永远存在`
				: room === 0
					? '这一局无解：输出的宽度根本不随窗口缩小（跳变卡在 1，抖动卡在 2）——所以没有极限可谈'
					: `还差一点：这个 ε 下只有 |h| ≤ ${tight(room)} 守得住，把窗口再缩一格`}
		</li>
		<li class="dim">
			「对任意 ε 都存在 δ」说的就是这场游戏无论对方多贪心都永远打得赢；打赢了才有资格写 lim
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>ε = {num(epsilon, 4)}</span>
			<input
				type="range"
				min="0"
				max={EPS_STEPS.length - 1}
				step="1"
				value={epsIndex}
				aria-label="对方要求的带宽 epsilon"
				oninput={(e) => (epsIndex = Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>δ = {num(delta, 4)}</span>
			<input
				type="range"
				min="0"
				max={WINDOWS.length - 1}
				step="1"
				value={winIndex}
				aria-label="我方选的窗口 delta"
				oninput={(e) => (winIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each LIST as p (p.id)}
			<button class={['ctrl', { on: p.id === fnId }]} onclick={() => pick(p)} title={p.note}>
				{p.name}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.epsdel {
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

	/* what the skeptic demands — blue, so it cannot be confused with our own amber window */
	.band {
		fill: color-mix(in oklab, var(--plot-blue) 14%, transparent);
	}

	.limit {
		stroke: var(--plot-blue);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}

	/* the outputs this window actually produces */
	.spread {
		fill: color-mix(in oklab, var(--plot-amber) 26%, transparent);
	}

	.wall {
		stroke: var(--plot-amber);
		stroke-width: 1.4;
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

	/* the ε mark on the gauge is the same blue as the band in the picture */
	.accent {
		fill: var(--plot-blue);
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

	/* DOM text needs a colour; the SVG <text class="accent"> above needs a fill */
	.accent-text {
		color: var(--accent);
	}

	.tag {
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	.gauge {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		margin-top: 0.15rem;
	}

	.track {
		position: relative;
		height: 0.75rem;
		border-radius: 0.2rem;
		background: color-mix(in oklab, var(--fg) 8%, transparent);
	}

	/* the bar has to stay left of this mark to win — same blue as the band */
	.need {
		position: absolute;
		top: -3px;
		bottom: -3px;
		width: 2px;
		background: var(--plot-blue);
	}

	.fill {
		position: absolute;
		top: 2px;
		bottom: 2px;
		left: 0;
		border-radius: 0.15rem;
		background: color-mix(in oklab, var(--plot-amber) 70%, transparent);
	}

	.fill.bad {
		background: color-mix(in oklab, var(--red) 70%, transparent);
	}

	.verdict {
		margin: 0;
		font-size: 0.76rem;
		line-height: 1.55;
	}

	.tone-good {
		color: var(--accent);
	}

	.tone-junk {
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
