<script lang="ts">
	/**
	 * Isometric "span in 3D" demo (linear algebra chapter 2). Two fixed
	 * non-parallel vectors v, w lie on the floor (z = 0); the translucent
	 * parallelogram is their span — the flat sheet through the origin.
	 *
	 * A third vector u flips between sitting *on* that sheet (u = 1.2v − 0.8w,
	 * linearly dependent, span unchanged) and popping *out* of it (linearly
	 * independent, span becomes all of 3D space). The yaw slider rotates the
	 * whole scene so the sheet reads as a plane, not a drawing.
	 *
	 * Colors reuse the chapter-1 palette (Tailwind dark: variant) and theme
	 * tokens only — no hard-coded hexes.
	 */
	let { caption = '' }: { caption?: string } = $props();

	const SIZE = 520;
	const SCALE = 24;
	const CX = 260;
	const CY = 258;
	const COS30 = Math.cos(Math.PI / 6);

	// Fixed illustrative vectors on the floor.
	const v = { x: 3, y: 1, z: 0, label: 'v' };
	const w = { x: -1, y: 2, z: 0, label: 'w' };
	const uIn = { x: 1.2 * v.x - 0.8 * w.x, y: 1.2 * v.y - 0.8 * w.y, z: 0 };
	const uOut = { x: 1, y: 1, z: 3 };

	const toneV = 'text-sky-600 dark:text-sky-400';
	const toneW = 'text-emerald-600 dark:text-emerald-400';

	let yaw = $state(30);
	let uMode = $state<'in' | 'out'>('in');

	const u = $derived(uMode === 'in' ? uIn : uOut);
	const uColor = $derived(uMode === 'in' ? 'var(--fg-muted)' : 'var(--accent)');

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}
	const trip = (p: { x: number; y: number; z: number }) =>
		`(${num(p.x)}, ${num(p.y)}, ${num(p.z)})`;

	/** Rotate by `yaw` around z, then axonometric-project to screen pixels. */
	function proj(x: number, y: number, z: number) {
		const th = (yaw * Math.PI) / 180;
		const xr = x * Math.cos(th) - y * Math.sin(th);
		const yr = x * Math.sin(th) + y * Math.cos(th);
		return {
			x: CX + SCALE * (xr - yr) * COS30,
			y: CY + SCALE * ((xr + yr) * 0.5 - z)
		};
	}

	/** Screen-space arrowhead (fixed pixel size) for a tip at (x, y, z). */
	function head3(x: number, y: number, z: number): string {
		const tip = proj(x, y, z);
		const o = proj(0, 0, 0);
		const dx = tip.x - o.x;
		const dy = tip.y - o.y;
		const len = Math.hypot(dx, dy);
		if (len < 1e-6) return '';
		const ux = dx / len;
		const uy = dy / len;
		const hl = 12;
		const hw = 5;
		const bx = tip.x - ux * hl;
		const by = tip.y - uy * hl;
		return `${tip.x},${tip.y} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`;
	}

	const gridLines = $derived.by(() => {
		const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
		const R = 5;
		for (let i = -R; i <= R; i += 1) {
			let a = proj(i, -R, 0);
			let b = proj(i, R, 0);
			lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
			a = proj(-R, i, 0);
			b = proj(R, i, 0);
			lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
		}
		return lines;
	});

	// The span sheet: { a·v + b·w : |a|, |b| ≤ 1.8 } — a finite patch of the plane.
	const sheet = $derived.by(() => {
		const K = 1.8;
		const corners = [
			[K * v.x + K * w.x, K * v.y + K * w.y, 0],
			[K * v.x - K * w.x, K * v.y - K * w.y, 0],
			[-K * v.x - K * w.x, -K * v.y - K * w.y, 0],
			[-K * v.x + K * w.x, -K * v.y + K * w.y, 0]
		];
		return corners.map(([x, y, z]) => proj(x, y, z));
	});
	const sheetPoints = $derived(sheet.map((p) => `${p.x},${p.y}`).join(' '));

	const origin = $derived(proj(0, 0, 0));
	const vTip = $derived(proj(v.x, v.y, v.z));
	const wTip = $derived(proj(w.x, w.y, w.z));
	const uTip = $derived(proj(u.x, u.y, u.z));
	const uFoot = $derived(proj(u.x, u.y, 0));
	const zTop = $derived(proj(0, 0, 3.6));

	const verdict = $derived(
		uMode === 'in'
			? 'u 已经落在 v、w 张成的平面里 → 三个向量线性相关，张成仍是那张平面'
			: 'u 跳出了平面 → 三个向量线性无关，张成整个三维空间'
	);
</script>

<figure class="plane3d my-10">
	<div class="plane-grid">
		<svg
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full select-none"
			role="img"
			aria-label={caption || '三维张成演示：两个向量张成一张平面，第三个向量可在平面内外切换'}
		>
			<!-- floor grid (the xy-plane, z = 0) -->
			<g class="floor">
				{#each gridLines as l, i (i)}
					<line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
				{/each}
			</g>

			<!-- z axis (out of the sheet) -->
			<line x1={proj(0, 0, -1).x} y1={proj(0, 0, -1).y} x2={zTop.x} y2={zTop.y} class="zaxis" />
			<text x={zTop.x + 8} y={zTop.y + 4} class="axislabel">z</text>

			<!-- the span sheet -->
			<polygon points={sheetPoints} class="sheet" />

			<!-- v and w on the floor -->
			<g class={`vec3d ${toneV}`}>
				<line x1={origin.x} y1={origin.y} x2={vTip.x} y2={vTip.y} />
				<polygon points={head3(v.x, v.y, v.z)} fill="currentColor" />
				<text x={vTip.x + 8} y={vTip.y + 14} class="label">{v.label}</text>
			</g>
			<g class={`vec3d ${toneW}`}>
				<line x1={origin.x} y1={origin.y} x2={wTip.x} y2={wTip.y} />
				<polygon points={head3(w.x, w.y, w.z)} fill="currentColor" />
				<text x={wTip.x - 16} y={wTip.y + 14} class="label">{w.label}</text>
			</g>

			<!-- the third vector u -->
			<g class="vec3d" style="color: {uColor}">
				{#if uMode === 'out'}
					<line x1={uFoot.x} y1={uFoot.y} x2={uTip.x} y2={uTip.y} class="dropline" />
				{/if}
				<line x1={origin.x} y1={origin.y} x2={uTip.x} y2={uTip.y} />
				<polygon points={head3(u.x, u.y, u.z)} fill="currentColor" />
				<text x={uTip.x + 8} y={uTip.y - 6} class="label">u</text>
			</g>
		</svg>
	</div>

	<div class="readout mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
		<span class={toneV}><span class="font-bold">v</span> = {trip(v)}</span>
		<span class={toneW}><span class="font-bold">w</span> = {trip(w)}</span>
		<span style="color: var(--accent)"><span class="font-bold">u</span> = {trip(u)}</span>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
		<label class="ctrl flex items-center gap-2">
			<span class="font-mono text-xs">视角</span>
			<input
				type="range"
				min="0"
				max="360"
				step="2"
				bind:value={yaw}
				class="h-1 w-32 accent-[var(--accent)]"
				aria-label="旋转视角"
			/>
			<span class="font-mono text-xs">{yaw}°</span>
		</label>
		<button type="button" class="ctrl" onclick={() => (uMode = uMode === 'in' ? 'out' : 'in')}>
			{uMode === 'in' ? '把 u 抬出平面' : '把 u 放回平面'}
		</button>
		<button
			type="button"
			class="ctrl"
			onclick={() => {
				yaw = 30;
				uMode = 'in';
			}}
		>
			重置
		</button>
	</div>

	<p class="verdict mt-2" role="status">{verdict}</p>

	{#if caption}
		<figcaption class="mt-2 text-xs text-[var(--fg-faint)]">{caption}</figcaption>
	{/if}
</figure>

<style>
	.plane3d {
		max-width: 32rem;
		margin-left: auto;
		margin-right: auto;
	}

	.plane-grid {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		overflow: hidden;
		line-height: 0;
		background: color-mix(in oklab, var(--bg-panel) 60%, transparent);
	}

	.floor line {
		stroke: var(--border-soft);
		stroke-width: 1;
		opacity: 0.55;
	}

	.zaxis {
		stroke: var(--fg-faint);
		stroke-width: 1.4;
		stroke-dasharray: 4 4;
	}

	.axislabel {
		fill: var(--fg-faint);
		font-family: var(--font-mono);
		font-size: 14px;
	}

	.sheet {
		fill: color-mix(in oklab, var(--accent) 16%, transparent);
		stroke: color-mix(in oklab, var(--accent) 55%, transparent);
		stroke-width: 1.4;
	}

	/* color comes from the Tailwind text-* / inline style on the <g>; stroke and
	 * label fill follow via currentColor. */
	.vec3d line {
		stroke: currentColor;
		stroke-width: 3;
	}

	.vec3d .label {
		font-family: var(--font-mono);
		font-size: 16px;
		font-weight: 700;
		fill: currentColor;
	}

	.dropline {
		stroke: var(--fg-faint);
		stroke-width: 1.4;
		stroke-dasharray: 4 4;
	}

	.readout {
		font-family: var(--font-mono);
		font-size: 0.85rem;
		color: var(--fg-muted);
	}

	.verdict {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		color: var(--fg);
		background: var(--code-bg);
		border-radius: 0.3rem;
		padding: 0.4rem 0.6rem;
		margin: 0;
	}

	.ctrl {
		cursor: pointer;
		border-radius: 0.25rem;
		border: 1px solid var(--border);
		background: var(--bg-panel);
		padding: 0.15rem 0.5rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
	}

	.ctrl:hover {
		color: var(--fg);
		border-color: var(--fg-faint);
	}
</style>
