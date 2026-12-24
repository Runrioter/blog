<script lang="ts">
	/**
	 * Chapter 4 of the calculus series, second half: the derivative *curve*.
	 *
	 * The unit-circle argument says d(sin)/dθ = cos; this figure checks it the way a
	 * speedometer would — measure a slope at every input with one finite nudge, connect
	 * the answers, and see what shape comes out. Top band: sin θ with its tangent.
	 * Bottom band: the measured slopes, which is a cosine wave wearing a little sawdust
	 * that disappears as dθ shrinks.
	 *
	 * The unit switch is the chapter's footnote made visible. Measure "per degree" and
	 * the same shape drops by π/180 (≈ 1/57.30): on a circle you walk 360 units in a
	 * full turn, so the stride is no longer dθ of arc and the clean formulas stop being
	 * clean — radians are not a convention here, they are the ruler the geometry uses.
	 */
	import {
		DEG_TO_RAD,
		NUDGE_STEPS,
		anglePresets,
		probeWave,
		toRadians,
		type AngleUnit
	} from '#lib/trig.ts';

	let { theta = Math.PI / 6, caption = '' }: { theta?: number; caption?: string } = $props();

	const PRESETS = anglePresets.filter((p) => p.id !== '0');
	const CANDIDATES = [
		{ id: 'cos', label: 'cos θ', fn: (v: number) => Math.cos(v), factor: 1 },
		{ id: 'minus-sin', label: '−sin θ', fn: (v: number) => -Math.sin(v), factor: 1 },
		{ id: 'sin', label: 'sin θ', fn: (v: number) => Math.sin(v), factor: 1 }
	] as const;

	/** Opening state, seeded through a closure (a bare prop read into `$state(...)`
	 *  only captures its first value — Svelte warns about that). */
	const seed = () => ({
		at: Math.min(2 * Math.PI, Math.max(0, theta)),
		step: NUDGE_STEPS.indexOf(0.01)
	});
	let at = $state(seed().at);
	let stepIndex = $state(seed().step);
	let unit: AngleUnit = $state('rad');
	let candidate: string | '' = $state('cos');

	const dTheta = $derived(NUDGE_STEPS[stepIndex]);
	const probe = $derived(probeWave(at, dTheta, unit));
	/** What one unit of input is worth in radians — the whole degree story in one number. */
	const perUnit = $derived(unit === 'rad' ? 1 : DEG_TO_RAD);

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6).replace('-', '−');
	}

	/** The angle in whatever the ruler on screen is: radians, or clock-face degrees. */
	const atDisplay = $derived(unit === 'rad' ? at : (at * 180) / Math.PI);
	const angleText = $derived(unit === 'rad' ? num(at, 4) : trim(Math.round(atDisplay * 100) / 100));

	function setAngle(value: number) {
		at = Math.min(2 * Math.PI, Math.max(0, value));
	}

	/* --- geometry: two bands sharing one horizontal axis ------------------ */
	const W = 340;
	/** Bottom padding is the tick-label row; top/side padding keep an anchored label inside. */
	const PAD = { l: 34, r: 12, t: 12, b: 34 };
	const TOP_H = 106;
	const GAP = 34;
	const BOT_H = 108;
	const H = PAD.t + TOP_H + GAP + BOT_H + PAD.b;
	const TOP_TOP = PAD.t;
	const BOT_TOP = PAD.t + TOP_H + GAP;
	/** Blank strip at the top of each band — that is where the band's title lives, so a curve at
	 *  its full height has to stop short of it. */
	const HEAD = 20;

	/** Domain in display units: a turn is 2π or 360 depending on the ruler. */
	const span = $derived(unit === 'rad' ? 2 * Math.PI : 360);
	const xAt = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * v) / span;
	const yTop = (v: number) => TOP_TOP + HEAD + ((TOP_H - 2 * HEAD) * (1 - v)) / 2.15;
	const yBot = (v: number) => BOT_TOP + HEAD + ((BOT_H - 2 * HEAD) * (1 - v)) / 2.15;

	const TICKS = $derived(
		unit === 'rad'
			? [
					{ v: Math.PI / 2, label: 'π/2' },
					{ v: Math.PI, label: 'π' },
					{ v: (3 * Math.PI) / 2, label: '3π/2' },
					{ v: 2 * Math.PI, label: '2π' }
				]
			: [
					{ v: 90, label: '90°' },
					{ v: 180, label: '180°' },
					{ v: 270, label: '270°' },
					{ v: 360, label: '360°' }
				]
	);

	const topPath = () => {
		let d = '';
		for (let i = 0; i <= 160; i += 1) {
			const v = (span * i) / 160;
			d += `${i === 0 ? 'M' : 'L'}${xAt(v).toFixed(2)},${yTop(Math.sin(toRadians(v, unit))).toFixed(2)}`;
		}
		return d;
	};

	/** The measured slope at one input — a real difference quotient, not cos. */
	const measuredSlope = (v: number) => probeWave(toRadians(v, unit), dTheta, unit).sinRatio;

	const bottomPath = () => {
		let d = '';
		for (let i = 0; i <= 160; i += 1) {
			const v = (span * i) / 160;
			d += `${i === 0 ? 'M' : 'L'}${xAt(v).toFixed(2)},${yBot(measuredSlope(v)).toFixed(2)}`;
		}
		return d;
	};

	const candidatePath = (fn: (v: number) => number, scaled: boolean) => {
		let d = '';
		for (let i = 0; i <= 160; i += 1) {
			const v = (span * i) / 160;
			const rad = toRadians(v, unit);
			d += `${i === 0 ? 'M' : 'L'}${xAt(v).toFixed(2)},${yBot(fn(rad) * (scaled ? perUnit : 1)).toFixed(2)}`;
		}
		return d;
	};

	const tangent = $derived(() => {
		const m = probe.sinRatio;
		const show = unit === 'rad' ? 1.15 : 60;
		const v0 = Math.max(0, atDisplay - show);
		const v1 = Math.min(span, atDisplay + show);
		return `M${xAt(v0)},${yTop(probe.sin + m * (v0 - atDisplay))} L${xAt(v1)},${yTop(probe.sin + m * (v1 - atDisplay))}`;
	});

	const shown = $derived(CANDIDATES.find((c) => c.id === candidate));
	const xMark = $derived(xAt(atDisplay));
	/** The measured slope under the current point, same value as the readout. */
	const slopeMark = $derived(probe.sinRatio);
</script>

<figure class="waveslopes my-10">
	<div class="panel">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="上带是 sin 曲线与切点处的切线，下带是每个位置量到的斜率；当前 θ = {angleText}，量到 {num(
				probe.sinRatio,
				4
			)}，对照曲线是 {shown ? shown.label : '无'}"
		>
			<defs>
				<!-- a steep tangent would otherwise be painted over the band below -->
				<clipPath id="ws-top">
					<rect x={PAD.l - 2} y={TOP_TOP} width={W - PAD.l - PAD.r + 4} height={TOP_H} />
				</clipPath>
			</defs>

			<!-- top band: the wave and its tangent -->
			<line x1={PAD.l} y1={yTop(0)} x2={W - PAD.r} y2={yTop(0)} class="axis" />
			<path d={topPath()} class="curve" />
			<path d={tangent()} class="tangent" clip-path="url(#ws-top)" />
			<text x={PAD.l + 2} y={TOP_TOP + 11} class="lab">sin（上带）与切线</text>

			<!-- bottom band: measured slopes, plus the candidate being tested -->
			<line x1={PAD.l} y1={yBot(0)} x2={W - PAD.r} y2={yBot(0)} class="axis" />
			{#if shown}
				<path d={candidatePath(shown.fn, true)} class="ghost" />
			{/if}
			<path d={bottomPath()} class="slope" />
			{#each TICKS as t (t.label)}
				<line x1={xAt(t.v)} y1={yBot(0) - 3} x2={xAt(t.v)} y2={yBot(0) + 3} class="axis" />
				<!-- the outermost tick would hang over the edge if it stayed centred on its value -->
				<text
					x={xAt(t.v)}
					y={BOT_TOP + BOT_H + 12}
					class="lab faint"
					text-anchor={xAt(t.v) > W - PAD.r - 14
						? 'end'
						: xAt(t.v) < PAD.l + 14
							? 'start'
							: 'middle'}
				>
					{t.label}
				</text>
			{/each}

			<!-- one rule, both bands: the slope above is the height below -->
			<line x1={xMark} y1={TOP_TOP} x2={xMark} y2={BOT_TOP + BOT_H} class="rule" />
			<circle cx={xMark} cy={yTop(probe.sin)} r="4" class="dot" />
			<circle cx={xMark} cy={yBot(slopeMark)} r="4" class="dot slope-dot" />

			<text x={PAD.l + 2} y={BOT_TOP + 11} class="lab">每个位置量到的斜率 Δsin ÷ Δθ</text>
			<text
				x={xMark + 6}
				y={slopeMark >= 0 ? yBot(slopeMark) + 15 : yBot(slopeMark) - 8}
				class="lab accent"
			>
				{num(probe.sinRatio, 4)}
			</text>
			<text x={W - PAD.r} y={BOT_TOP - 8} class="lab faint" text-anchor="end">
				输入单位：{unit === 'rad' ? '弧度（一圈 2π）' : '度（一圈 360）'}
			</text>
		</svg>
	</div>

	<ol class="statements my-3">
		<li>
			θ = {angleText}{unit === 'deg' ? '°' : ' rad'}，dθ =
			{trim(dTheta)}{unit === 'deg' ? '°' : ''} ⇒ 量到的斜率 Δsin ÷ Δθ =
			<strong>{num(probe.sinRatio, 4)}</strong>（每{unit === 'deg' ? '度' : '弧度'}）
		</li>
		<li>
			候选{unit === 'deg' ? '（同样要乘 π/180）' : ''}：cos θ = {num(
				Math.cos(at) * perUnit,
				4
			)}，−sin θ =
			{num(-Math.sin(at) * perUnit, 4)}，sin θ = {num(Math.sin(at) * perUnit, 4)}
		</li>
		<li class="tone-good">
			把 dθ 调小，下带整条曲线就贴住{unit === 'rad'
				? ' cos θ —— 所以 d(sin)/dθ = cos θ'
				: ' (π/180)·cos θ'}
		</li>
		{#if unit === 'deg'}
			<li class="tone-junk">
				用度当尺子，同样的形状矮了 1 ÷ (π/180) = {trim(1 / DEG_TO_RAD)} 倍：走一圈是 360 而不是一圈弧长，那条斜边不再是
				dθ ⇒ 幂式般的干净公式当场作废。
			</li>
		{:else}
			<li class="tone-junk">
				在 θ = π/2（波峰）切线水平，量到的斜率趋近 0；往下走时它是负的 —— 这正是 cos 的形状。
			</li>
		{/if}
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>θ = {angleText}</span>
			<input
				type="range"
				min="0"
				max={unit === 'rad' ? 2 * Math.PI : 360}
				step={unit === 'rad' ? '0.01' : '1'}
				value={atDisplay}
				aria-label="当前角度 θ"
				oninput={(e) => setAngle(toRadians(Number(e.currentTarget.value), unit))}
			/>
		</label>
		<label class="slider">
			<span>dθ = {trim(dTheta)}{unit === 'deg' ? '°' : ''}</span>
			<input
				type="range"
				min="0"
				max={NUDGE_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="用来量斜率的 dθ"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		<button class={['ctrl', { on: unit === 'rad' }]} onclick={() => (unit = 'rad')}>
			按弧度量
		</button>
		<button class={['ctrl', { on: unit === 'deg' }]} onclick={() => (unit = 'deg')}>按度量</button>
		<span class="divider"></span>
		{#each CANDIDATES as c (c.id)}
			<button class={['ctrl', { on: candidate === c.id }]} onclick={() => (candidate = c.id)}>
				对照 {c.label}
			</button>
		{/each}
		<button class={['ctrl', { on: candidate === '' }]} onclick={() => (candidate = '')}>
			只看测量值
		</button>
		<span class="divider"></span>
		{#each PRESETS as p (p.id)}
			<button class="ctrl" onclick={() => (at = p.theta)}>{p.name}</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.waveslopes {
		max-width: 46rem;
		margin-left: auto;
		margin-right: auto;
	}

	.panel {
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
		stroke: var(--accent);
		stroke-width: 2;
	}

	.tangent {
		stroke: var(--fg);
		stroke-width: 1.8;
		stroke-dasharray: 6 4;
	}

	.slope {
		fill: none;
		stroke: var(--link);
		stroke-width: 2.2;
	}

	.ghost {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.6;
		stroke-dasharray: 4 3;
	}

	.rule {
		stroke: var(--fg-faint);
		stroke-width: 1;
		stroke-dasharray: 3 4;
	}

	.dot {
		fill: var(--accent);
	}

	.slope-dot {
		fill: var(--link);
	}

	.lab {
		fill: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 10.5px;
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

	.divider {
		width: 1px;
		align-self: stretch;
		background: var(--border-soft);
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
