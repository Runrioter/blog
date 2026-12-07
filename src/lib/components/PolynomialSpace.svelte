<script lang="ts">
	import {
		DERIVATIVE_MATRIX,
		apply3,
		derivative,
		fromTaylor,
		samples,
		shiftMatrix,
		taylorCoords,
		type Poly
	} from '#lib/poly.ts';

	/**
	 * Chapter 11 demo: a quadratic is a vector, and "which basis" is a real choice.
	 *
	 * Three knobs (a, b, c) say everything about the curve, so the curve lives in a 3-dimensional
	 * space like any arrow in R³ — but its coordinates depend on which three functions you chose to
	 * expand with. Slide the centre h and the same polynomial gets a new triple: the standard basis
	 * {1, x, x²} versus chapter 9's shift {1, (x − h), (x − h)²}. Differentiation stays the same
	 * matrix in every one of those bases, which is why shifting the expansion point is cheap.
	 */
	let { caption = '' }: { caption?: string } = $props();

	const W = 520;
	const H = 340;
	const X_SPAN = 4;
	const SX = W / (X_SPAN * 2);
	const SY = 24;
	const ORIGIN_Y = H * 0.72;

	let coeffs = $state<Poly>([-1, 0, 1]);
	let centre = $state(0);
	let showDerivative = $state(true);

	const px = (x: number) => W / 2 + x * SX;
	const py = (y: number) => ORIGIN_Y - y * SY;

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		if (Object.is(r, -0)) return '0';
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}

	const triple = (v: readonly number[]) => `(${num(v[0])}, ${num(v[1])}, ${num(v[2])})`;

	/** `f(x) = 1 - 2x + x²` — signs folded in, zero terms dropped. */
	function polyText(p: Poly): string {
		const parts: string[] = [];
		if (p[0] !== 0) parts.push(num(p[0]));
		if (p[1] !== 0) {
			const coefficient = Math.abs(p[1]) === 1 ? 'x' : `${num(Math.abs(p[1]))}x`;
			parts.push(
				parts.length
					? `${p[1] < 0 ? '−' : '+'} ${coefficient}`
					: `${p[1] < 0 ? '-' : ''}${coefficient}`
			);
		}
		if (p[2] !== 0) {
			const coefficient = Math.abs(p[2]) === 1 ? 'x²' : `${num(Math.abs(p[2]))}x²`;
			parts.push(
				parts.length
					? `${p[2] < 0 ? '−' : '+'} ${coefficient}`
					: `${p[2] < 0 ? '-' : ''}${coefficient}`
			);
		}
		return parts.length ? parts.join(' ') : '0';
	}

	const coordsB = $derived(taylorCoords(coeffs, centre));
	const rebuilt = $derived(fromTaylor(coordsB, centre));
	const carried = $derived(apply3(shiftMatrix(centre), coordsB));
	const derivedCoords = $derived(apply3(DERIVATIVE_MATRIX, coordsB));
	const derivedPoly = $derived(derivative(coeffs));

	const path = (p: Poly) =>
		samples(p, -X_SPAN, X_SPAN, 96)
			.map(
				(y, i) =>
					`${i === 0 ? 'M' : 'L'}${px(-X_SPAN + (i * 2 * X_SPAN) / 96).toFixed(1)},${py(y).toFixed(1)}`
			)
			.join(' ');

	/** Basis names as plain text: the readout is mono prose, not maths markup. */
	const STD_BASIS = '{1, x, x²}';

	function shiftBasisText(h: number): string {
		if (h === 0) return STD_BASIS;
		const offset = h > 0 ? `x − ${num(h)}` : `x + ${num(-h)}`;
		return `{1, ${offset}, (${offset})²}`;
	}

	const X_TICKS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
	const Y_TICKS = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8];

	const presets: { label: string; coeffs: Poly; centre: number }[] = [
		{ label: 'f = 1 − x²', coeffs: [1, 0, -1], centre: 0 },
		{ label: 'f = 2x − 1（直线）', coeffs: [-1, 2, 0], centre: 1 },
		{ label: 'f = x + 2x²', coeffs: [0, 1, 2], centre: -1 },
		{ label: 'f = 0（零向量）', coeffs: [0, 0, 0], centre: 0 }
	];
</script>

<figure class="polspace my-10">
	<div class="controls mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">a</span>
			<input
				type="range"
				min="-4"
				max="4"
				step="1"
				bind:value={coeffs[0]}
				class="h-1 w-20 accent-[var(--accent)]"
				aria-label="常数项 a"
			/>
			<span class="min-w-8 font-mono text-xs text-[var(--fg-muted)]">{num(coeffs[0])}</span>
		</label>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">b</span>
			<input
				type="range"
				min="-4"
				max="4"
				step="1"
				bind:value={coeffs[1]}
				class="h-1 w-20 accent-[var(--accent)]"
				aria-label="一次项系数 b"
			/>
			<span class="min-w-8 font-mono text-xs text-[var(--fg-muted)]">{num(coeffs[1])}</span>
		</label>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">c</span>
			<input
				type="range"
				min="-2"
				max="2"
				step="1"
				bind:value={coeffs[2]}
				class="h-1 w-20 accent-[var(--accent)]"
				aria-label="二次项系数 c"
			/>
			<span class="min-w-8 font-mono text-xs text-[var(--fg-muted)]">{num(coeffs[2])}</span>
		</label>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">展开中心 h</span>
			<input
				type="range"
				min="-3"
				max="3"
				step="1"
				bind:value={centre}
				class="h-1 w-24 accent-[var(--accent)]"
				aria-label="换基：把展开中心移到 h"
			/>
			<span class="min-w-8 font-mono text-xs text-[var(--fg-muted)]">{num(centre)}</span>
		</label>
	</div>

	<div class="mb-3 flex flex-wrap gap-2">
		{#each presets as preset (preset.label)}
			<button
				type="button"
				class="ctrl"
				onclick={() => {
					coeffs = preset.coeffs;
					centre = preset.centre;
				}}
			>
				{preset.label}
			</button>
		{/each}
		<button
			type="button"
			class="ctrl"
			aria-pressed={showDerivative}
			onclick={() => (showDerivative = !showDerivative)}
		>
			显示导函数
		</button>
	</div>

	<div class="pol-board">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label={caption || '多项式空间演示：曲线、导函数，以及两组基下的坐标'}
		>
			<defs>
				<clipPath id="pol-clip">
					<rect x="0" y="0" width={W} height={H} />
				</clipPath>
			</defs>

			{#each X_TICKS as k (k)}
				<line
					x1={px(k)}
					y1={0}
					x2={px(k)}
					y2={H}
					stroke="var(--border-soft)"
					stroke-width={k % 2 === 0 ? 1 : 0.5}
					opacity="0.45"
				/>
			{/each}
			{#each Y_TICKS as k (k)}
				<line
					x1={0}
					y1={py(k)}
					x2={W}
					y2={py(k)}
					stroke="var(--border-soft)"
					stroke-width={k % 2 === 0 ? 1 : 0.5}
					opacity="0.45"
				/>
			{/each}

			<line x1={0} y1={py(0)} x2={W} y2={py(0)} stroke="var(--fg-faint)" stroke-width="1.4" />
			<line x1={px(0)} y1={0} x2={px(0)} y2={H} stroke="var(--fg-faint)" stroke-width="1.4" />

			<!-- the expansion point: a new basis means a new place to read off height/slope/curvature -->
			<g class="text-[var(--fg-faint)]">
				<line
					x1={px(centre)}
					y1={0}
					x2={px(centre)}
					y2={H}
					stroke="currentColor"
					stroke-dasharray="6 5"
					stroke-width="1.4"
				/>
				<text x={px(centre) + 6} y={16} class="board-label fill-current font-mono text-[13px]">
					x = {num(centre)}
				</text>
			</g>

			<g clip-path="url(#pol-clip)">
				{#if showDerivative}
					<path
						d={path(derivedPoly)}
						fill="none"
						class="stroke-fuchsia-500 dark:stroke-fuchsia-400"
						stroke-width="2.4"
						stroke-dasharray="6 5"
					/>
				{/if}
				<path d={path(coeffs)} fill="none" stroke="var(--accent)" stroke-width="3.4" />
				<circle cx={px(centre)} cy={py(coordsB[0])} r="6" class="fill-amber-500" />
			</g>

			<text
				x={W - 8}
				y="20"
				text-anchor="end"
				class="board-label fill-[var(--fg-muted)] font-mono text-[13px]"
			>
				f(x) = {polyText(coeffs)}
			</text>
		</svg>
	</div>

	<ul class="statements mt-2 space-y-1 text-sm">
		<li>f（标准基 {STD_BASIS}）= {triple(coeffs)}</li>
		<li class="tone-result font-bold">
			f 在新基 B = {shiftBasisText(centre)} 下的坐标 = {triple(coordsB)}
		</li>
		<li class="tone-muted">
			这三个数有几何含义：高度 f(h) = {num(coordsB[0])}、斜率 f′(h) = {num(coordsB[1])}、弯曲的一半
			f″/2 =
			{num(coordsB[2])}
		</li>
		<li class="tone-muted">
			换基矩阵检验（第 9 章）：M·[f]_B = {triple(carried)}，与上面的标准坐标 {triple(rebuilt)} 一致
		</li>
		<li class="tone-muted">
			d/dx 在这组基下的矩阵恒为 [[0,1,0], [0,0,2], [0,0,0]]：[f′]_B = {triple(
				derivedCoords
			)}，而直接求导得
			{polyText(derivedPoly)}
		</li>
	</ul>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.polspace {
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.pol-board {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
	}

	/* curve labels sit on top of the plot — punch a hole in the strokes behind the glyphs */
	.board-label {
		paint-order: stroke fill;
		stroke: var(--bg-deep);
		stroke-width: 5px;
		stroke-linejoin: round;
	}

	.statements {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		color: var(--fg-muted);
	}

	.tone-result {
		color: var(--accent);
	}

	.tone-muted {
		color: var(--fg-faint);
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

	.ctrl[aria-pressed='true'] {
		color: var(--accent);
		border-color: var(--accent);
	}
</style>
