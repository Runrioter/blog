<script lang="ts">
	import { aim3, angleBetween, area3, cross3, det3, dot3, norm3, type Vec3 } from '#lib/vector3.ts';

	/**
	 * Chapter 8 centerpiece: the cross product as the **dual vector of signed area/volume**.
	 *
	 * `v` stays pinned to the x axis; aim `w` with an azimuth (θ = the angle to v) and an
	 * elevation (φ, lifting it out of the xy plane). The shaded cell is the parallelogram spanned
	 * by the two vectors and the accent arrow is their cross product — perpendicular to both, as
	 * long as that area. The last readout line is the payoff: for the probe vector x, `x · (v × w)`
	 * and `det[v w x]` are computed independently and always agree, which is precisely why the
	 * memorised cofactor formula has to be what it is.
	 */
	let { caption = '' }: { caption?: string } = $props();

	const SIZE = 520;
	const SCALE = 44;
	const CX = 260;
	const CY = 262;
	const COS30 = Math.cos(Math.PI / 6);
	const VLEN = 2;
	const XLEN = 1.4;

	let yaw = $state(30);
	let theta = $state(60);
	let phi = $state(0);
	let wLen = $state(2);
	let psi = $state(210);
	let swapped = $state(false);

	const v: Vec3 = [VLEN, 0, 0];
	const w = $derived(aim3(wLen, theta, phi));
	// "交换 v、w" is the anti-commutativity demo: same cell, opposite arrow
	const first = $derived<Vec3>(swapped ? w : v);
	const second = $derived<Vec3>(swapped ? v : w);
	const firstLabel = $derived(swapped ? 'w' : 'v');
	const secondLabel = $derived(swapped ? 'v' : 'w');
	const cross = $derived(cross3(first, second));
	const area = $derived(area3(first, second));
	// the true angle between the two vectors, not the azimuth: lifting w out of the ground
	// plane opens it further, and only sin∠(v,w) reproduces the area
	const angle = $derived(angleBetween(first, second));
	const sineTerm = $derived(VLEN * wLen * Math.sin((angle * Math.PI) / 180));
	const probe = $derived(aim3(XLEN, psi, 0));
	const volume = $derived(dot3(probe, cross));
	const determinant = $derived(det3(first, second, probe));

	function num(n: number): string {
		const r = Math.round(n * 100) / 100;
		if (Object.is(r, -0)) return '0';
		return Number.isInteger(r) ? String(r) : String(r).replace(/0$/, '');
	}

	const trip = (p: Vec3) => `(${num(p[0])}, ${num(p[1])}, ${num(p[2])})`;

	/** Rotate by `yaw` about z, then axonometric-project to screen coordinates. */
	function raw(x: number, y: number, z: number) {
		const th = (yaw * Math.PI) / 180;
		const xr = x * Math.cos(th) - y * Math.sin(th);
		const yr = x * Math.sin(th) + y * Math.cos(th);
		return {
			x: CX + SCALE * (xr - yr) * COS30,
			y: CY + SCALE * ((xr + yr) * 0.5 - z)
		};
	}

	const sp = (p: Vec3) => raw(p[0], p[1], p[2]);
	const at = (p: Vec3) => {
		const s = sp(p);
		return `${s.x},${s.y}`;
	};
	const O = () => raw(0, 0, 0);

	/** Screen-space arrowhead for an origin→p vector. */
	function head3(p: Vec3): string {
		const tip = sp(p);
		const o = O();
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

	function applyPreset(next: { theta: number; phi: number }) {
		theta = next.theta;
		phi = next.phi;
		swapped = false;
	}

	const presets = [
		{ name: 'θ=90°（面积最大）', theta: 90, phi: 0 },
		{ name: 'θ=30°', theta: 30, phi: 0 },
		{ name: 'w 抬起 45°', theta: 60, phi: 45 },
		{ name: '两向量平行', theta: 0, phi: 0 }
	];

	const ground = () => {
		const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
		for (let k = -3; k <= 3; k += 1) {
			let a = sp([k, -3, 0]);
			let b = sp([k, 3, 0]);
			out.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
			a = sp([-3, k, 0]);
			b = sp([3, k, 0]);
			out.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
		}
		return out;
	};

	const corner = (): Vec3 => [first[0] + second[0], first[1] + second[1], first[2] + second[2]];

	const axisPair = (a: Vec3, b: Vec3) => ({ a: sp(a), b: sp(b) });
</script>

<figure class="plane3d my-10">
	<div class="controls mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">θ</span>
			<input
				type="range"
				min="0"
				max="180"
				step="5"
				bind:value={theta}
				class="h-1 w-24 accent-[var(--accent)]"
				aria-label="v 与 w 的夹角（度）"
			/>
			<span class="min-w-9 font-mono text-xs text-[var(--fg-muted)]">{theta}°</span>
		</label>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">φ</span>
			<input
				type="range"
				min="-75"
				max="75"
				step="5"
				bind:value={phi}
				class="h-1 w-20 accent-[var(--accent)]"
				aria-label="w 抬离 xy 平面的角度（度）"
			/>
			<span class="min-w-9 font-mono text-xs text-[var(--fg-muted)]">{phi}°</span>
		</label>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">|w|</span>
			<input
				type="range"
				min="0.5"
				max="2.5"
				step="0.25"
				bind:value={wLen}
				class="h-1 w-20 accent-[var(--accent)]"
				aria-label="w 的长度"
			/>
		</label>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">探针 x</span>
			<input
				type="range"
				min="0"
				max="360"
				step="15"
				bind:value={psi}
				class="h-1 w-20 accent-[var(--accent)]"
				aria-label="探针向量 x 的方向（度）"
			/>
		</label>
		<label class="flex shrink-0 items-center gap-2">
			<span class="font-mono text-xs text-[var(--fg-muted)]">视角</span>
			<input
				type="range"
				min="0"
				max="90"
				step="5"
				bind:value={yaw}
				class="h-1 w-20 accent-[var(--accent)]"
				aria-label="旋转视角"
			/>
		</label>
	</div>

	<div class="mb-3 flex flex-wrap gap-2">
		{#each presets as preset (preset.name)}
			<button type="button" class="ctrl" onclick={() => applyPreset(preset)}>{preset.name}</button>
		{/each}
		<button type="button" class="ctrl" aria-pressed={swapped} onclick={() => (swapped = !swapped)}>
			交换 v、w
		</button>
	</div>

	<div class="plane-grid">
		<svg
			viewBox="0 0 {SIZE} {SIZE}"
			class="block h-auto w-full select-none"
			role="img"
			aria-label={caption ||
				'叉积演示：两个向量张成的平行四边形、垂直于它们的叉积，以及测量有向体积的探针'}
		>
			{#each ground() as line, k (k)}
				<line
					x1={line.x1}
					y1={line.y1}
					x2={line.x2}
					y2={line.y2}
					stroke="var(--border-soft)"
					stroke-width="0.7"
					opacity="0.5"
				/>
			{/each}

			{#each [axisPair([4, 0, 0], [-4, 0, 0]), axisPair([0, 4, 0], [0, -4, 0]), axisPair([0, 0, 3], [0, 0, -2])] as ax, k (k)}
				<line
					x1={ax.a.x}
					y1={ax.a.y}
					x2={ax.b.x}
					y2={ax.b.y}
					stroke="var(--fg-faint)"
					stroke-width="1.2"
					opacity="0.8"
				/>
			{/each}

			<!-- the parallelogram spanned by v and w -->
			<polygon
				points={`${at([0, 0, 0])} ${at(first)} ${at(corner())} ${at(second)}`}
				class="span-face"
			/>

			<!-- probe vector x: dotted, because it only measures -->
			<g class="text-amber-600 dark:text-amber-400">
				<line
					x1={O().x}
					y1={O().y}
					x2={sp(probe).x}
					y2={sp(probe).y}
					stroke="currentColor"
					stroke-width="2"
					stroke-dasharray="4 5"
				/>
				<polygon points={head3(probe)} fill="currentColor" />
				<text x={sp(probe).x + 8} y={sp(probe).y - 6} class="vec-label">x</text>
			</g>

			{#each [first, second] as vector, i (i)}
				<g
					class={i === 0
						? 'text-sky-600 dark:text-sky-400'
						: 'text-emerald-600 dark:text-emerald-400'}
				>
					<line
						x1={O().x}
						y1={O().y}
						x2={sp(vector).x}
						y2={sp(vector).y}
						stroke="currentColor"
						stroke-width="3"
					/>
					<polygon points={head3(vector)} fill="currentColor" />
					<text x={sp(vector).x + 8} y={sp(vector).y - 6} class="vec-label">
						{i === 0 ? firstLabel : secondLabel}
					</text>
				</g>
			{/each}

			<!-- v × w -->
			<g class="cross-arrow">
				<line
					x1={O().x}
					y1={O().y}
					x2={sp(cross).x}
					y2={sp(cross).y}
					stroke="var(--accent)"
					stroke-width="3.4"
				/>
				<polygon points={head3(cross)} fill="var(--accent)" />
				<text x={sp(cross).x + 8} y={sp(cross).y - 6} class="vec-label label-cross">v×w</text>
			</g>
		</svg>
	</div>

	<div class="readout mt-3 font-mono text-xs">
		<span class="text-sky-600 dark:text-sky-400">{firstLabel} = {trip(first)}</span><br />
		<span class="text-emerald-600 dark:text-emerald-400">{secondLabel} = {trip(second)}</span><br />
		<span class="tone-accent font-bold">v×w = {trip(cross)}</span>
		<span class="ml-2">面积 = |v×w| = {num(area)}</span><br />
		<span class="tone-muted">
			∠(v,w) = {num(angle)}° · |v||w|·sin∠ = {num(sineTerm)}（等于上面的面积）
		</span><br />
		<span class="tone-muted">
			{firstLabel}·(v×w) = {num(dot3(first, cross))} · {secondLabel}·(v×w) =
			{num(dot3(second, cross))} → 垂直于两者
		</span><br />
		<span class="text-amber-600 dark:text-amber-400">探针 x = {trip(probe)}</span>
		<span class="ml-2">x·(v×w) = {num(volume)} = det[v w x] = {num(determinant)}</span>
	</div>

	{#if norm3(cross) < 1e-9}
		<p class="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
			两向量平行 ⟹ v、w、x 对任何 x 都摊成一张平面，有向体积恒为 0 ⟹
			叉积只能是零向量。这就是「叉积为零 ⇔ 平行」的来由。
		</p>
	{/if}

	<figcaption class="mt-2 text-xs text-[var(--fg-faint)]">{caption}</figcaption>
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
	}

	.span-face {
		fill: var(--accent);
		opacity: 0.2;
		stroke: var(--accent);
		stroke-width: 1.2;
	}

	.cross-arrow line {
		filter: drop-shadow(0 1px 2px color-mix(in oklab, var(--accent) 45%, transparent));
	}

	.vec-label {
		font-family: var(--font-mono);
		font-size: 15px;
		font-weight: 700;
		fill: currentcolor;
	}

	.label-cross {
		fill: var(--accent);
	}

	.readout {
		color: var(--fg-muted);
		line-height: 1.8;
	}

	.tone-accent {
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
