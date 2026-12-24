<script lang="ts">
	/**
	 * Chapter 4 of the calculus series, first half: why d(sin θ)/dθ is exactly cos θ.
	 *
	 * Walking the unit circle, sin θ is your height. A step of dθ along the rim is, when
	 * zoomed in, a straight stride along the tangent — and that stride together with its
	 * vertical leg (the change in height) forms a right triangle whose angle is θ, the
	 * same θ as the big triangle that defined sin and cos in the first place. Similar
	 * triangles then hand over the derivative for free: height ÷ stride = adjacent ÷
	 * hypotenuse = cos θ.
	 *
	 * The little triangle is drawn zoomed (a factor is printed, since a uniform zoom
	 * keeps every angle) because at dθ = 0.01 the true triangle is two pixels across.
	 * Only angles are argued about here; the numbers under the figure come from
	 * `#lib/trig.ts`, whose convergence `src/lib/trig.test.ts` checks.
	 */
	import { NUDGE_STEPS, anglePresets, probeWave } from '#lib/trig.ts';

	let { theta = Math.PI / 6, caption = '' }: { theta?: number; caption?: string } = $props();

	const PRESETS = anglePresets;

	/** Opening state, seeded through a closure (a bare prop read into `$state(...)`
	 *  only captures its first value — Svelte warns about that). */
	const seed = () => ({
		at: Math.min(2 * Math.PI, Math.max(0, theta)),
		step: NUDGE_STEPS.indexOf(0.01)
	});
	let at = $state(seed().at);
	let stepIndex = $state(seed().step);

	const dTheta = $derived(NUDGE_STEPS[stepIndex]);
	const probe = $derived(probeWave(at, dTheta));

	function num(v: number, digits = 4): string {
		return (Math.round(v * 10 ** digits) / 10 ** digits).toFixed(digits).replace('-', '−');
	}

	function trim(v: number): string {
		return String(Math.round(v * 1e6) / 1e6).replace('-', '−');
	}

	/** Which preset this angle is, if any (so a button can look pressed). */
	const presetName = $derived(PRESETS.find((p) => Math.abs(p.theta - at) < 1e-9)?.name ?? trim(at));

	function setAngle(value: number) {
		at = Math.min(2 * Math.PI, Math.max(0, value));
	}

	/* --- left panel: the unit circle -------------------------------------- */
	const CS = 300;
	const C = CS / 2;
	const R = 82;
	/** Slack around the circle — the stride and its labels live out there. */
	const M = 26;

	const px = $derived(C + R * Math.cos(at));
	const py = $derived(C - R * Math.sin(at));

	/** Uniform zoom on the stride triangle — angles, and only angles, are argued from. */
	const zoom = $derived(Math.min(26, Math.max(1, 44 / (dTheta * R))));
	const stride = $derived(dTheta * R * zoom);
	/** CCW tangent direction in screen space. */
	const tanX = $derived(-Math.sin(at));
	const tanY = $derived(-Math.cos(at));
	const ax = $derived(px + stride * tanX);
	const ay = $derived(py + stride * tanY);

	/* Where the stride's labels go. In the upper half of the circle the triangle hangs to the
	 * left of the point (walking CCW moves you left), in the lower half to the right — text has
	 * to follow or it lands on top of the figure it names.
	 *   Every tag is placed relative to that so none of them can drift out of the panel. */
	const legLeft = $derived(Math.sin(at) >= 0);
	/** θ sits inside the stride's corner: a third of the way from the far end down the vertical leg. */
	const thetaMark = $derived({ x: ax + (px - ax) * 0.34, y: ay + (py - ay) * 0.34 });
	/** Which side of the stride line the right-angle corner sits on; dθ goes on the free one. */
	const cornerSide = $derived(Math.sign(tanX * tanY) || 1);
	const hypLabelX = $derived((px + ax) / 2 - cornerSide * tanY * 9);
	const hypLabelY = $derived((py + ay) / 2 + cornerSide * tanX * 9);

	const zoomLabel = $derived(trim(Math.round(zoom * 100) / 100));

	/* --- right panel: the same walk, unrolled as a wave ------------------- */
	const W = 300;
	const H = 210;
	const PAD = { l: 28, r: 12, t: 14, b: 26 };

	const wx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * v) / (2 * Math.PI);
	const wy = (v: number) => H / 2 - (v * (H - PAD.t - PAD.b)) / 2.5;

	const wave = (fn: (v: number) => number) => {
		let d = '';
		for (let i = 0; i <= 200; i += 1) {
			const t = (2 * Math.PI * i) / 200;
			d += `${i === 0 ? 'M' : 'L'}${wx(t).toFixed(2)},${wy(fn(t)).toFixed(2)}`;
		}
		return d;
	};

	/** Tangent at the current angle, drawn a little way each side. */
	const tangent = $derived(() => {
		const m = probe.cos;
		const spanT = 1.15;
		const t0 = Math.max(0, at - spanT);
		const t1 = Math.min(2 * Math.PI, at + spanT);
		return `M${wx(t0)},${wy(probe.sin + m * (t0 - at))} L${wx(t1)},${wy(probe.sin + m * (t1 - at))}`;
	});

	const QUARTERS = [
		{ v: Math.PI / 2, label: 'π/2' },
		{ v: Math.PI, label: 'π' },
		{ v: (3 * Math.PI) / 2, label: '3π/2' },
		{ v: 2 * Math.PI, label: '2π' }
	];
</script>

<figure class="sinenudge my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {CS} {CS}"
			class="block h-auto w-full"
			role="img"
			aria-label="单位圆上角度 {presetName}，点 ({num(probe.cos, 3)}, {num(
				probe.sin,
				3
			)})；沿切线走一小步 dθ，竖直边就是 d(sin θ)，它与斜边的夹角等于 θ"
		>
			<circle cx={C} cy={C} r={R} class="rim" />
			<line x1={M} y1={C} x2={CS - M} y2={C} class="axis" />
			<line x1={C} y1={M} x2={C} y2={CS - M} class="axis" />

			<!-- the big triangle: hypotenuse is the radius, so it equals 1 -->
			<path d={`M${C},${C} L${px},${C} L${px},${py} Z`} class="bigtri" />
			<line x1={C} y1={C} x2={px} y2={py} class="radius" />

			<!-- cos θ and sin θ read straight off the point -->
			<line x1={C} y1={C} x2={px} y2={C} class="cosline" />
			<line x1={px} y1={C} x2={px} y2={py} class="sinline" />

			<!-- the stride: hypotenuse along the tangent, legs = the two changes -->
			<path d={`M${px},${py} L${ax},${ay} L${ax},${py} Z`} class="smalltri" />
			<line x1={px} y1={py} x2={ax} y2={ay} class="hyp" />

			<!-- both θ angles, the one that defines the point and the one inside the stride -->
			<path
				d={`M${C + 26},${C} A26,26 0 0 ${at > Math.PI ? 1 : 0} ${C + 26 * Math.cos(at)},${C - 26 * Math.sin(at)}`}
				class="arc"
			/>
			<text x={C + 34 * Math.cos(at / 2)} y={C - 34 * Math.sin(at / 2) + 4} class="lab">θ</text>
			<text x={thetaMark.x} y={thetaMark.y} class="lab accent" text-anchor="middle">θ</text>

			<circle cx={px} cy={py} r="3.5" class="dot" />
			<circle cx={ax} cy={ay} r="3" class="dot nudge" />

			<!-- names only — the numbers are in the read-out under the figure -->
			<text
				x={px + (px >= C ? -6 : 6)}
				y={(C + py) / 2}
				class="lab"
				text-anchor={px >= C ? 'end' : 'start'}
			>
				sin θ
			</text>
			<text x={(C + px) / 2} y={C + 15} class="lab faint" text-anchor="middle">cos θ</text>
			<text
				x={ax + (legLeft ? -7 : 7)}
				y={(py + ay) / 2 + 3}
				class="lab accent"
				text-anchor={legLeft ? 'end' : 'start'}
			>
				d(sin θ)
			</text>
			<text x={hypLabelX} y={hypLabelY} class="lab faint" text-anchor="middle">dθ</text>
			<text x={6} y={CS - 6} class="lab faint">小三角形放大 {zoomLabel}×（角度不变）</text>
		</svg>

		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="sin 曲线在 θ = {presetName} 处的切线，斜率等于 cos θ = {num(
				probe.cos,
				4
			)}；淡色曲线是 cos"
		>
			<line x1={PAD.l} y1={wy(0)} x2={W - PAD.r} y2={wy(0)} class="axis" />
			<path d={wave(Math.cos)} class="ghost" />
			<path d={wave(Math.sin)} class="curve" />
			<path d={tangent()} class="tangent" />
			{#each QUARTERS as q (q.label)}
				<line x1={wx(q.v)} y1={wy(0) - 3} x2={wx(q.v)} y2={wy(0) + 3} class="axis" />
				<text x={wx(q.v)} y={H - 8} class="lab faint" text-anchor="middle">{q.label}</text>
			{/each}
			<circle cx={wx(at)} cy={wy(probe.sin)} r="4" class="dot" />
			<circle cx={wx(at)} cy={wy(probe.cos)} r="3.2" class="dot ghost-dot" />
			<text x={PAD.l + 2} y={H - 24} class="lab">斜率 = cos θ = {num(probe.cos, 4)}</text>
			<text x={W - PAD.r - 2} y={PAD.t + 6} class="lab faint" text-anchor="end">cos（淡）</text>
		</svg>
	</div>

	<ol class="statements my-3">
		<li>
			θ = {presetName} = {num(at, 4)} rad ⇒ sin θ = <strong>{num(probe.sin, 4)}</strong>，cos θ =
			{num(probe.cos, 4)}
		</li>
		<li>
			沿圆周走 dθ = {trim(dTheta)} ⇒ 高度变化 d(sin θ) = <strong>{num(probe.dSin, 6)}</strong>
		</li>
		<li class="tone-good">
			d(sin θ) ÷ dθ = {num(probe.sinRatio, 4)} → 趋近值 cos θ = {num(probe.sinLimit, 4)}
		</li>
		<li>
			小三角形与大三角形相似（斜边分别是 dθ 与 1），夹角都是 θ ⇒ 竖直边 ÷ 斜边 = cos θ{probe.cos < 0
				? '（此刻 cos θ < 0：你还在往上走的那段已经过去了，高度在下降）'
				: ''} —— 这一步用到了「走一圈是 2π」，所以 dθ 必须是弧度。
		</li>
	</ol>

	<div class="controls mt-2">
		<label class="slider">
			<span>θ = {presetName}</span>
			<input
				type="range"
				min="0"
				max={2 * Math.PI}
				step="0.01"
				value={at}
				aria-label="当前角度 θ，从 0 到 2π"
				oninput={(e) => setAngle(Number(e.currentTarget.value))}
			/>
		</label>
		<label class="slider">
			<span>dθ = {trim(dTheta)}</span>
			<input
				type="range"
				min="0"
				max={NUDGE_STEPS.length - 1}
				step="1"
				value={stepIndex}
				aria-label="沿圆周的一小步 dθ，从 0.5 到 0.005"
				oninput={(e) => (stepIndex = Number(e.currentTarget.value))}
			/>
		</label>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		{#each PRESETS as p (p.id)}
			<button class={['ctrl', { on: presetName === p.name }]} onclick={() => (at = p.theta)}>
				{p.name}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.sinenudge {
		max-width: 46rem;
		margin-left: auto;
		margin-right: auto;
	}

	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 0.5rem;
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		padding: 0.5rem;
		background: var(--bg-panel);
	}

	.rim {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.4;
	}

	.axis {
		stroke: var(--fg-faint);
		stroke-width: 1;
	}

	/* the triangle that defines sin and cos: hypotenuse = radius = 1 */
	.bigtri {
		fill: color-mix(in oklab, var(--fg) 7%, transparent);
		stroke: var(--fg-faint);
		stroke-width: 1;
	}

	.radius {
		stroke: var(--fg);
		stroke-width: 1.6;
	}

	.sinline {
		stroke: var(--accent);
		stroke-width: 2;
	}

	.cosline {
		stroke: var(--link);
		stroke-width: 1.6;
	}

	/* the stride triangle — same angles, zoomed size */
	.smalltri {
		fill: color-mix(in oklab, var(--accent) 28%, transparent);
		stroke: var(--accent);
		stroke-width: 1;
	}

	.hyp {
		stroke: var(--accent);
		stroke-width: 2.4;
	}

	.arc {
		fill: none;
		stroke: var(--fg-muted);
		stroke-width: 1.2;
	}

	.curve {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
	}

	/* the derivative candidate, drawn faintly so the match is the reader's to spot */
	.ghost {
		fill: none;
		stroke: var(--fg-faint);
		stroke-width: 1.6;
		stroke-dasharray: 4 3;
	}

	.tangent {
		stroke: var(--fg);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}

	.dot {
		fill: var(--accent);
	}

	.dot.nudge {
		fill: var(--red);
	}

	.dot.ghost-dot {
		fill: var(--fg-muted);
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
