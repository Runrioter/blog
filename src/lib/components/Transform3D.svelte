<script lang="ts">
	/**
	 * Chapter 5 centerpiece: three-dimensional linear transformations.
	 *
	 * A 3×3 matrix is completely described by where the three basis vectors
	 * î, ĵ, k̂ land — its three columns. Pick a preset transformation and spin
	 * the view: the unit cube deforms into the parallelepiped spanned by the
	 * three column vectors, and the matrix readout's color-coded columns are
	 * exactly those three images.
	 *
	 * Projection reuses the chapter-2 axonometric scheme (yaw about z, then a
	 * fixed tilt). There is no dragging — three free 3D handles would be
	 * fiddly; presets + a yaw slider carry the same ideas cleanly.
	 */
	type V3 = { x: number; y: number; z: number };

	let { caption = '' }: { caption?: string } = $props();

	const SIZE = 520;
	const SCALE = 60;
	const CX = 260;
	const CY = 268;
	const COS30 = Math.cos(Math.PI / 6);
	const AXES = ['x', 'y', 'z'] as const;

	const toneI = 'text-sky-600 dark:text-sky-400'; // î → column 1
	const toneJ = 'text-emerald-600 dark:text-emerald-400'; // ĵ → column 2
	const toneK = 'text-amber-600 dark:text-amber-400'; // k̂ → column 3
	const tones = [toneI, toneJ, toneK];

	let yaw = $state(30);
	// The current transformation, stored as the images of the basis vectors
	// (= the matrix columns).
	let c1 = $state<V3>({ x: 1, y: 0, z: 0 });
	let c2 = $state<V3>({ x: 0, y: 1, z: 0 });
	let c3 = $state<V3>({ x: 0, y: 0, z: 1 });

	const cols = $derived<[V3, V3, V3]>([c1, c2, c3]);

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}
	const trip = (p: V3) => `(${num(p.x)}, ${num(p.y)}, ${num(p.z)})`;

	/** Rotate by `yaw` about z, then axonometric-project to screen pixels. */
	function proj(x: number, y: number, z: number) {
		const th = (yaw * Math.PI) / 180;
		const xr = x * Math.cos(th) - y * Math.sin(th);
		const yr = x * Math.sin(th) + y * Math.cos(th);
		return {
			x: CX + SCALE * (xr - yr) * COS30,
			y: CY + SCALE * ((xr + yr) * 0.5 - z)
		};
	}

	/** Screen-space arrowhead for an origin→(x,y,z) vector. */
	function head3(x: number, y: number, z: number): string {
		const tip = proj(x, y, z);
		const o = proj(0, 0, 0);
		const dx = tip.x - o.x;
		const dy = tip.y - o.y;
		const len = Math.hypot(dx, dy);
		if (len < 1e-6) return '';
		const ux = dx / len;
		const uy = dy / len;
		const hl = 11;
		const hw = 4.5;
		const bx = tip.x - ux * hl;
		const by = tip.y - uy * hl;
		return `${tip.x},${tip.y} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`;
	}

	// Unit cube: 8 vertices (bits of x,y,z), its 12 edges, and its 6 faces.
	const CUBE_V: V3[] = [
		{ x: 0, y: 0, z: 0 },
		{ x: 1, y: 0, z: 0 },
		{ x: 1, y: 1, z: 0 },
		{ x: 0, y: 1, z: 0 },
		{ x: 0, y: 0, z: 1 },
		{ x: 1, y: 0, z: 1 },
		{ x: 1, y: 1, z: 1 },
		{ x: 0, y: 1, z: 1 }
	];
	const CUBE_E: [number, number][] = [
		[0, 1],
		[1, 2],
		[2, 3],
		[3, 0],
		[4, 5],
		[5, 6],
		[6, 7],
		[7, 4],
		[0, 4],
		[1, 5],
		[2, 6],
		[3, 7]
	];
	const FACES: [number, number, number, number][] = [
		[0, 1, 2, 3],
		[4, 5, 6, 7],
		[0, 1, 5, 4],
		[2, 3, 7, 6],
		[0, 3, 7, 4],
		[1, 2, 6, 5]
	];

	// Original cube (faint reference) and the transformed parallelepiped
	// (image of the unit cube: v(a,b,c) = a·c1 + b·c2 + c·c3).
	const cubeProj = $derived(CUBE_V.map((v) => proj(v.x, v.y, v.z)));
	const ppProj = $derived(
		CUBE_V.map((v) =>
			proj(
				v.x * c1.x + v.y * c2.x + v.z * c3.x,
				v.x * c1.y + v.y * c2.y + v.z * c3.y,
				v.x * c1.z + v.y * c2.z + v.z * c3.z
			)
		)
	);
	const facePoints = $derived(
		FACES.map((f) => f.map((i) => `${ppProj[i].x},${ppProj[i].y}`).join(' '))
	);

	const presets: { name: string; c: [V3, V3, V3] }[] = [
		{
			name: '恒等',
			c: [
				{ x: 1, y: 0, z: 0 },
				{ x: 0, y: 1, z: 0 },
				{ x: 0, y: 0, z: 1 }
			]
		},
		{
			name: '绕y轴转90°',
			c: [
				{ x: 0, y: 0, z: -1 },
				{ x: 0, y: 1, z: 0 },
				{ x: 1, y: 0, z: 0 }
			]
		},
		{
			name: '绕z轴转90°',
			c: [
				{ x: 0, y: 1, z: 0 },
				{ x: -1, y: 0, z: 0 },
				{ x: 0, y: 0, z: 1 }
			]
		},
		{
			name: '压扁到xy平面',
			c: [
				{ x: 1, y: 0, z: 0 },
				{ x: 0, y: 1, z: 0 },
				{ x: 0, y: 0, z: 0 }
			]
		},
		{
			name: '缩放×2',
			c: [
				{ x: 2, y: 0, z: 0 },
				{ x: 0, y: 2, z: 0 },
				{ x: 0, y: 0, z: 2 }
			]
		},
		{
			name: '剪切',
			c: [
				{ x: 1, y: 0, z: 0 },
				{ x: 0, y: 1, z: 0 },
				{ x: 1, y: 0, z: 1 }
			]
		}
	];
	function applyPreset(p: (typeof presets)[number]) {
		c1 = { ...p.c[0] };
		c2 = { ...p.c[1] };
		c3 = { ...p.c[2] };
	}
</script>

<figure class="plane3d my-10">
	<div class="controls mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">视角</span>
			<input
				type="range"
				min="0"
				max="360"
				step="2"
				bind:value={yaw}
				class="h-1 w-32 accent-[var(--accent)]"
				aria-label="旋转视角"
			/>
			<span class="min-w-10 font-mono text-xs text-[var(--fg-muted)]">{yaw}°</span>
		</label>
	</div>

	<div class="mb-3 flex flex-wrap gap-2">
		{#each presets as p (p.name)}
			<button type="button" class="ctrl" onclick={() => applyPreset(p)}>{p.name}</button>
		{/each}
	</div>

	<div class="plane-grid">
		<svg
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full select-none"
			role="img"
			aria-label={caption || '三维线性变换演示：单位立方体在矩阵作用下变成平行六面体'}
		>
			<!-- faint original unit cube (the "before") -->
			<g class="orig-cube">
				{#each CUBE_E as e, i (i)}
					<line
						x1={cubeProj[e[0]].x}
						y1={cubeProj[e[0]].y}
						x2={cubeProj[e[1]].x}
						y2={cubeProj[e[1]].y}
					/>
				{/each}
			</g>

			<!-- transformed parallelepiped: translucent faces + edges -->
			<g class="pp-faces">
				{#each facePoints as pts, i (i)}
					<polygon points={pts} />
				{/each}
			</g>
			<g class="pp-edges">
				{#each CUBE_E as e, i (i)}
					<line x1={ppProj[e[0]].x} y1={ppProj[e[0]].y} x2={ppProj[e[1]].x} y2={ppProj[e[1]].y} />
				{/each}
			</g>

			<!-- the three basis-vector images = the matrix columns -->
			{#each cols as cv, i (i)}
				<g class={`basis-arrow ${tones[i]}`}>
					<line
						x1={proj(0, 0, 0).x}
						y1={proj(0, 0, 0).y}
						x2={proj(cv.x, cv.y, cv.z).x}
						y2={proj(cv.x, cv.y, cv.z).y}
					/>
					<polygon points={head3(cv.x, cv.y, cv.z)} fill="currentColor" />
					<text x={proj(cv.x, cv.y, cv.z).x + 8} y={proj(cv.x, cv.y, cv.z).y - 6} class="vec-label">
						{['î', 'ĵ', 'k̂'][i]}
					</text>
				</g>
			{/each}
		</svg>
	</div>

	<!-- 3×3 matrix readout: columns are the basis images -->
	<div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
		<div class="mat-box">
			<span class="mat-name">变换矩阵（列 = 基向量的像）</span>
			<span class="mat3">
				{#each [0, 1, 2] as row, ri (ri)}
					{#each [0, 1, 2] as ci (`c${ri}-${ci}`)}
						<span class={tones[ci]}>{num(cols[ci][AXES[row]])}</span>
					{/each}
				{/each}
			</span>
		</div>
		<div class="readout font-mono text-xs">
			<span class={toneI}>î → {trip(c1)}</span><br />
			<span class={toneJ}>ĵ → {trip(c2)}</span><br />
			<span class={toneK}>k̂ → {trip(c3)}</span>
		</div>
	</div>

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

	.orig-cube line {
		stroke: var(--fg-faint);
		stroke-width: 1;
		opacity: 0.3;
	}

	.pp-faces polygon {
		fill: color-mix(in oklab, var(--accent) 12%, transparent);
		stroke: none;
	}

	.pp-edges line {
		stroke: color-mix(in oklab, var(--accent) 55%, transparent);
		stroke-width: 1.3;
	}

	.basis-arrow line {
		stroke: currentColor;
		stroke-width: 3;
	}

	.vec-label {
		font-family: var(--font-mono);
		font-size: 15px;
		font-weight: 700;
		fill: currentColor;
	}

	.mat-box {
		display: inline-flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.mat-name {
		font-family: var(--font-mono);
		font-size: 0.62rem;
		color: var(--fg-faint);
	}
	.mat3 {
		display: inline-grid;
		grid-template-columns: repeat(3, auto);
		gap: 0.1rem 0.85rem;
		font-family: var(--font-mono);
		font-size: 0.95rem;
		font-weight: 700;
		padding: 0.25rem 0.6rem;
		border-left: 2px solid var(--fg-faint);
		border-right: 2px solid var(--fg-faint);
		border-radius: 2px;
	}
	.mat3 span {
		text-align: center;
		min-width: 1.3rem;
	}

	.readout {
		color: var(--fg-muted);
		line-height: 1.7;
	}

	.ctrl {
		cursor: pointer;
		border-radius: 0.25rem;
		border: 1px solid var(--border);
		background: var(--bg-panel);
		padding: 0.15rem 0.55rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--fg-muted);
	}
	.ctrl:hover {
		color: var(--fg);
		border-color: var(--fg-faint);
	}
</style>
