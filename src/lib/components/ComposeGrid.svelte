<script lang="ts">
	import { arrowHead } from '#lib/vector.ts';
	/**
	 * Chapter 4 centerpiece: matrix multiplication as composition.
	 *
	 * Two fixed transformations — R (90° CCW rotation) and S (shear) — are
	 * applied in a chosen order. The stage slider walks the grid through the
	 * two steps (identity → after the first → after both), the basis vectors'
	 * journey is drawn tip-to-tail, and the product matrix's columns light up
	 * as "the second matrix applied to the first matrix's columns".
	 *
	 * Toggling the order swaps the product (S·R vs R·S) — the geometric
	 * picture of why matrix multiplication is not commutative.
	 *
	 * A transformation is stored as its two basis-image columns {c1, c2};
	 * applying it to v is v.x·c1 + v.y·c2, and the product M2·M1 (M1 first)
	 * has columns M2·M1.c1 and M2·M1.c2.
	 */
	type Col = { x: number; y: number };
	type T = { c1: Col; c2: Col };

	let { grid = 5, caption = '' }: { grid?: number; caption?: string } = $props();

	const SIZE = 520;
	const unit = $derived(SIZE / (grid * 2 + 1));
	const G = 9;
	const BIG = 18;

	// R = 90° CCW rotation: î→(0,1), ĵ→(-1,0).  S = shear: î→(1,0), ĵ→(1,1).
	const R: T = { c1: { x: 0, y: 1 }, c2: { x: -1, y: 0 } };
	const S: T = { c1: { x: 1, y: 0 }, c2: { x: 1, y: 1 } };
	const I: T = { c1: { x: 1, y: 0 }, c2: { x: 0, y: 1 } };

	const toneI = 'text-sky-600 dark:text-sky-400';
	const toneJ = 'text-emerald-600 dark:text-emerald-400';

	let order = $state<'rs' | 'sr'>('rs'); // 'rs' = R then S
	let stage = $state(0); // 0 original · 1 after first · 2 after both

	const M1 = $derived(order === 'rs' ? R : S); // applied first
	const M2 = $derived(order === 'rs' ? S : R); // applied second

	const apply = (t: T, v: Col): Col => ({
		x: v.x * t.c1.x + v.y * t.c2.x,
		y: v.x * t.c1.y + v.y * t.c2.y
	});

	// Product M2·M1 (M1 first): columns are M2 applied to M1's columns.
	const product = $derived<T>({ c1: apply(M2, M1.c1), c2: apply(M2, M1.c2) });

	// The transformation active at the current stage.
	const cur = $derived<T>(stage === 0 ? I : stage === 1 ? M1 : product);

	const px = (x: number) => SIZE / 2 + x * unit;
	const py = (y: number) => SIZE / 2 - y * unit;

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}
	const pair = (p: Col) => `(${num(p.x)}, ${num(p.y)})`;

	const ticks = $derived(
		Array.from({ length: grid * 2 + 1 }, (_, i) => ({
			k: i - grid,
			major: (i - grid) % 2 === 0
		}))
	);

	function seg(center: Col, dir: Col) {
		const len = Math.hypot(dir.x, dir.y);
		if (len < 1e-6) return null;
		const ux = dir.x / len;
		const uy = dir.y / len;
		return {
			x1: px(center.x - ux * BIG),
			y1: py(center.y - uy * BIG),
			x2: px(center.x + ux * BIG),
			y2: py(center.y + uy * BIG)
		};
	}

	// Grid deformed by the current stage's transformation.
	const gridLines = $derived.by(() => {
		const lines: { x1: number; y1: number; x2: number; y2: number; key: string }[] = [];
		for (let k = -G; k <= G; k += 1) {
			const vert = seg({ x: k * cur.c1.x, y: k * cur.c1.y }, cur.c2);
			if (vert) lines.push({ ...vert, key: `v${k}` });
			const horiz = seg({ x: k * cur.c2.x, y: k * cur.c2.y }, cur.c1);
			if (horiz) lines.push({ ...horiz, key: `h${k}` });
		}
		return lines;
	});

	// Basis journey at the final stage: 0 → M1.c → product.c (tip-to-tail).
	const journeyI = $derived([{ x: 0, y: 0 }, M1.c1, product.c1]);
	const journeyJ = $derived([{ x: 0, y: 0 }, M1.c2, product.c2]);

	// Keep the three labels short and near-equal length: the label sits in a
	// fixed-width slot below, and a long label would reflow the controls row.
	const stageLabel = $derived(stage === 0 ? '原始' : stage === 1 ? '第一个变换后' : '第二个变换后');
	const firstName = $derived(order === 'rs' ? '旋转90°' : '剪切');
	const secondName = $derived(order === 'rs' ? '剪切' : '旋转90°');

	// Matrix entries for display: M = [[c1.x, c2.x], [c1.y, c2.y]].
	const m1e = $derived([
		[num(M1.c1.x), num(M1.c2.x)],
		[num(M1.c1.y), num(M1.c2.y)]
	]);
	const m2e = $derived([
		[num(M2.c1.x), num(M2.c2.x)],
		[num(M2.c1.y), num(M2.c2.y)]
	]);
	const pe = $derived([
		[num(product.c1.x), num(product.c2.x)],
		[num(product.c1.y), num(product.c2.y)]
	]);
</script>

<figure class="plane my-10">
	<div class="controls mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
		<div class="seg" role="group" aria-label="变换顺序">
			<button
				type="button"
				class={order === 'rs' ? 'on' : ''}
				onclick={() => {
					order = 'rs';
					stage = 0;
				}}
			>
				先旋转 后剪切
			</button>
			<button
				type="button"
				class={order === 'sr' ? 'on' : ''}
				onclick={() => {
					order = 'sr';
					stage = 0;
				}}
			>
				先剪切 后旋转
			</button>
		</div>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">阶段</span>
			<input
				type="range"
				min="0"
				max="2"
				step="1"
				bind:value={stage}
				class="h-1 w-28 accent-[var(--accent)]"
				aria-label="复合阶段"
			/>
			<span class="min-w-24 shrink-0 font-mono text-xs whitespace-nowrap text-[var(--fg-muted)]">
				{stageLabel}
			</span>
		</label>
	</div>

	<div class="plane-grid">
		<svg
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full select-none"
			role="img"
			aria-label={caption || '矩阵乘法即复合变换演示'}
		>
			<!-- faint original grid -->
			<g class="orig">
				{#each ticks as t (t.k)}
					<line x1={px(t.k)} y1={0} x2={px(t.k)} y2={SIZE} />
					<line x1={0} y1={py(t.k)} x2={SIZE} y2={py(t.k)} />
				{/each}
			</g>

			<!-- deformed grid at the current stage -->
			<g class="deformed">
				{#each gridLines as l (l.key)}
					<line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
				{/each}
			</g>

			<!-- basis journey (only at the final stage): 0 → M1.c → product.c -->
			{#if stage === 2}
				<g class={`journey ${toneI}`}>
					<polyline points={journeyI.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')} />
				</g>
				<g class={`journey ${toneJ}`}>
					<polyline points={journeyJ.map((p) => `${px(p.x)},${py(p.y)}`).join(' ')} />
				</g>
			{/if}

			<!-- current basis vectors: î and ĵ under the stage transformation -->
			<g class={toneI}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(cur.c1.x)}
					y2={py(cur.c1.y)}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon points={arrowHead(0, 0, cur.c1.x, cur.c1.y, unit, SIZE)} fill="currentColor" />
				<text
					x={px(cur.c1.x) + unit * 0.5}
					y={py(cur.c1.y) + unit * 0.65}
					class="fill-current font-mono text-[15px] font-bold"
				>
					î
				</text>
			</g>
			<g class={toneJ}>
				<line
					x1={px(0)}
					y1={py(0)}
					x2={px(cur.c2.x)}
					y2={py(cur.c2.y)}
					stroke="currentColor"
					stroke-width="3"
				/>
				<polygon points={arrowHead(0, 0, cur.c2.x, cur.c2.y, unit, SIZE)} fill="currentColor" />
				<text
					x={px(cur.c2.x) + unit * 0.5}
					y={py(cur.c2.y) + unit * 0.65}
					class="fill-current font-mono text-[15px] font-bold"
				>
					ĵ
				</text>
			</g>

			<!-- at the final stage, mark the intermediate basis images (after M1) -->
			{#if stage === 2}
				<g class="mid">
					<circle cx={px(M1.c1.x)} cy={py(M1.c1.y)} r="3.5" />
					<circle cx={px(M1.c2.x)} cy={py(M1.c2.y)} r="3.5" />
				</g>
			{/if}
		</svg>
	</div>

	<!-- matrix product readout: [M2][M1] = [product], read right to left -->
	<div class="prod mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
		<div class="mat-box">
			<span class="mat-name">{secondName}（后）</span>
			<span class="mat">
				<span class="col">{m2e[0][0]}</span>
				<span class="col">{m2e[0][1]}</span>
				<span class="col">{m2e[1][0]}</span>
				<span class="col">{m2e[1][1]}</span>
			</span>
		</div>
		<span class="op">×</span>
		<div class="mat-box">
			<span class="mat-name">{firstName}（先）</span>
			<span class="mat">
				<span class="col">{m1e[0][0]}</span>
				<span class="col">{m1e[0][1]}</span>
				<span class="col">{m1e[1][0]}</span>
				<span class="col">{m1e[1][1]}</span>
			</span>
		</div>
		<span class="op">=</span>
		<div class="mat-box result">
			<span class="mat-name">复合（从右往左读）</span>
			<span class="mat">
				<span class={`col ${toneI}`}>{pe[0][0]}</span>
				<span class={`col ${toneJ}`}>{pe[0][1]}</span>
				<span class={`col ${toneI}`}>{pe[1][0]}</span>
				<span class={`col ${toneJ}`}>{pe[1][1]}</span>
			</span>
		</div>
	</div>

	<p class="explain mt-2" role="status">
		复合矩阵的<strong>列</strong> = 第二个变换作用在第一个变换的<strong>列</strong>上： 第一列 = {secondName}·{pair(
			M1.c1
		)} = <span class={toneI}>{pair(product.c1)}</span>， 第二列 = {secondName}·{pair(M1.c2)} =
		<span class={toneJ}>{pair(product.c2)}</span>。
	</p>

	{#if caption}
		<figcaption class="mt-2 text-xs text-[var(--fg-faint)]">{caption}</figcaption>
	{/if}
</figure>

<style>
	.plane {
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.plane-grid {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
	}

	.seg {
		display: inline-flex;
		border: 1px solid var(--border);
		border-radius: 0.3rem;
		overflow: hidden;
	}
	.seg button {
		cursor: pointer;
		border: 0;
		background: var(--bg-panel);
		color: var(--fg-muted);
		font-family: var(--font-mono);
		font-size: 0.75rem;
		padding: 0.2rem 0.6rem;
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}

	.orig line {
		stroke: var(--border-soft);
		stroke-width: 1;
		opacity: 0.35;
	}
	.deformed line {
		stroke: color-mix(in oklab, var(--fg-muted) 55%, transparent);
		stroke-width: 1.1;
	}
	.journey polyline {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-dasharray: 4 5;
		opacity: 0.8;
	}
	.mid circle {
		fill: var(--bg-app);
		stroke: var(--fg-faint);
		stroke-width: 1.5;
	}

	/* matrix product readout */
	.mat-box {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
	}
	.mat-name {
		font-family: var(--font-mono);
		font-size: 0.62rem;
		color: var(--fg-faint);
	}
	.mat {
		display: inline-grid;
		grid-template-columns: auto auto;
		gap: 0.05rem 0.7rem;
		font-family: var(--font-mono);
		font-size: 0.9rem;
		font-weight: 700;
		color: var(--fg);
		padding: 0.2rem 0.5rem;
		border-left: 2px solid var(--fg-faint);
		border-right: 2px solid var(--fg-faint);
		border-radius: 2px;
	}
	.mat .col {
		text-align: center;
		min-width: 1.4rem;
	}
	.mat-box.result .mat {
		background: var(--code-bg);
	}
	.op {
		font-family: var(--font-mono);
		font-size: 1rem;
		color: var(--fg-muted);
		align-self: center;
		padding-top: 0.9rem;
	}

	.explain {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		color: var(--fg-muted);
		line-height: 1.7;
		margin: 0;
	}
</style>
