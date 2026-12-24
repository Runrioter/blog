<script lang="ts">
	/**
	 * Chapter 10, second half: the same hole, climbed rung by rung.
	 *
	 * L'Hôpital does not change the limit — it changes which fraction you are willing to look at. Each
	 * application replaces (f, g) with (f′, g′), and every one of those fractions is drawn here in the same
	 * coordinate box: they look completely different, and their holes all lean to the same height. When the
	 * bottom slope is itself still 0 the rule hands back 0 ÷ 0 again, which is when you are allowed (and
	 * expected) to press the button once more; when one of the two curves has no tangent at the hole, the
	 * button is disabled, because that is the hypothesis the rule actually needs.
	 */
	import {
		LADDER_PRESETS,
		canApply,
		formAt,
		ratioAt,
		stepValue,
		type RatioPreset
	} from '#lib/hopital.ts';

	let { preset = LADDER_PRESETS[0], caption = '' }: { preset?: RatioPreset; caption?: string } =
		$props();

	const LIST = LADDER_PRESETS;

	const seed = () => ({ id: preset.id, applied: 0 });
	let fnId = $state(seed().id);
	/** how many times the rule has been applied — level k means the fraction f⁽ᵏ⁾ ÷ g⁽ᵏ⁾ */
	let applied = $state(seed().applied);

	const active = $derived(LIST.find((p) => p.id === fnId) ?? LIST[0]);
	/** rungs both ladders actually have, so a curve can be drawn */
	const levels = $derived(Math.min(active.num.length, active.den.length));
	const level = $derived(Math.min(applied, levels - 1));
	/** values of the current fraction's top and bottom at the troublesome input */
	const at = $derived(formAt(active, level));
	/** what one more application would hand back (null ⇒ still 0 ÷ 0) */
	const next = $derived(stepValue(active, level));
	const answer = $derived(applied > 0 ? stepValue(active, applied - 1) : null);
	/** `block` is a fact about the preset (a rung does not exist); running out of rungs *after* the rule
	 *  produced a number just means it finished. Only the first one deserves the red wording. */
	const blocked = $derived(active.block !== undefined && answer === null);
	const exhausted = $derived(!canApply(active, level));
	/** the deepest rung whose fraction is defined at the hole — the rule, in one line */
	const deep = $derived(levels - 1);

	function pick(item: RatioPreset) {
		fnId = item.id;
		applied = 0;
	}

	function num(v: number | null | undefined, digits = 6): string {
		if (v === null || v === undefined || !Number.isFinite(v)) return '—';
		return v.toFixed(digits).replace('-', '−');
	}

	/* --- one box, every rung's fraction -------------------------------------------------------- */
	const W = 340;
	const H = 250;
	const PAD = { l: 18, r: 14, t: 16, b: 30 };
	const span = $derived(active.span);

	type Pt = { x: number; y: number };

	/** sample one rung's fraction, dropping the neighbourhood of any zero of its bottom */
	function samples(lv: number): Pt[] {
		const out: Pt[] = [];
		for (let i = 0; i <= 240; i++) {
			const t = active.at - span + (2 * span * i) / 240;
			if (Math.abs(t - active.at) < span * 0.008) continue; // the hole, not a value
			const v = ratioAt(active, lv, t);
			if (v === null || !Number.isFinite(v) || Math.abs(v) > active.yMax) continue;
			out.push({ x: t, y: v });
		}
		return out;
	}

	const rungIndex = $derived(Array.from({ length: levels }, (_, i) => i));

	/** scale to what is actually plotted: these ratios sit within a few thousandths of their limit, so
	 *  a forced ±1 window would draw every rung as one flat line and hide the only thing worth seeing. */
	const drawn = $derived.by(() => {
		const series: { lv: number; pts: Pt[] }[] = [];
		for (let lv = 0; lv <= level; lv++) series.push({ lv, pts: samples(lv) });
		let lo = Infinity;
		let hi = -Infinity;
		for (const item of series) {
			for (const pt of item.pts) {
				lo = Math.min(lo, pt.y);
				hi = Math.max(hi, pt.y);
			}
		}
		if (answer !== null) {
			lo = Math.min(lo, answer);
			hi = Math.max(hi, answer);
		}
		if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { series, lo: -1, hi: 1 };
		const pad = (hi - lo) * 0.14 || Math.abs(hi) * 0.05 || 1;
		return { series, lo: lo - pad, hi: hi + pad };
	});

	const xx = (v: number) => PAD.l + ((W - PAD.l - PAD.r) * (v - (active.at - span))) / (2 * span);
	const yy = (v: number) =>
		H - PAD.b - ((H - PAD.t - PAD.b) * (v - drawn.lo)) / (drawn.hi - drawn.lo);

	/** break the path wherever the sampling skipped, so a hole never becomes a vertical streak */
	function stroke(pts: Pt[]): string {
		let out = '';
		let prev: Pt | null = null;
		const stepSize = (2 * span) / 240;
		for (const pt of pts) {
			const fresh = prev === null || pt.x - prev.x > stepSize * 1.5;
			out += `${fresh ? 'M' : 'L'}${xx(pt.x).toFixed(2)},${yy(pt.y).toFixed(2)}`;
			prev = pt;
		}
		return out;
	}

	const strokeList = $derived(drawn.series.map((s) => ({ lv: s.lv, d: stroke(s.pts) })));
</script>

<figure class="hopladder my-10">
	<div class="panels">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full"
			role="img"
			aria-label="比值曲线：{active.ratio} 在第 {level} 层（分子 {active.num[level]
				.text}、分母 {active.den[level].text}）；x = {active.atText} 处是个洞{answer === null
				? '，现在还看不出洞上的高度'
				: `，各层都往 ${num(answer, 4)} 倒`}"
		>
			{#if drawn.lo < 0 && drawn.hi > 0}
				<line x1={PAD.l} y1={yy(0)} x2={W - PAD.r} y2={yy(0)} class="axis" />
			{/if}
			<line x1={xx(active.at)} y1={PAD.t} x2={xx(active.at)} y2={H - PAD.b} class="axis" />

			{#if answer !== null}
				<line x1={PAD.l} y1={yy(answer)} x2={W - PAD.r} y2={yy(answer)} class="answer" />
			{/if}

			{#each strokeList as s (s.lv)}
				<path d={s.d} class={['curve', { ghost: s.lv < level, blocked }]} />
			{/each}
			{#if answer !== null}
				<!-- every rung leaves its hole on the same vertical line, at the same height -->
				{#each [1, -1] as side (side)}
					<circle cx={xx(active.at + side * span * 0.004)} cy={yy(answer)} r="3.2" class="hole" />
				{/each}
			{/if}

			<text x={PAD.l + 2} y={PAD.t + 3} class="lab">
				第 {level} 层：({active.num[level].text}) ÷ ({active.den[level].text})
			</text>
			<text x={PAD.l + 2} y={PAD.t + 16} class="lab faint">虚线是更浅的层</text>
			{#if answer !== null}
				<text x={W - PAD.r} y={yy(answer) - 4} class="lab amber" text-anchor="end">
					洞上的高度 = {num(answer, 4)}
				</text>
			{:else}
				<text x={W - PAD.r} y={H - 16} class="lab tone" text-anchor="end">
					{blocked ? '这一条根本没有切线可言' : '洞上的高度还问不出来'}
				</text>
			{/if}
			<text x={PAD.l + 2} y={H - 16} class="lab faint">虚线是更浅的层</text>
			<text x={W - PAD.r} y={H - 16} class="lab faint" text-anchor="end">
				{active.variable} 轴 {num(active.at - span, 2)} … {num(active.at + span, 2)}
			</text>
			<!-- say out loud where the vertical ruler starts: these windows are narrow on purpose -->
			<text x={W - PAD.r} y={H - 4} class="lab faint" text-anchor="end">
				纵轴 {num(drawn.lo, 3)} … {num(drawn.hi, 3)}（不从 0 起）
			</text>
		</svg>

		<div class="readout">
			<p class="line">
				已经上了 <span class="mono accent">{applied}</span> 次洛必达，现在研究
				<span class="mono">({active.num[level].text}) ÷ ({active.den[level].text})</span><br />
				在 {active.variable} = {active.atText} 上：分子
				<span class="mono">{num(at?.num, 4)}</span>、分母
				<span class="mono">{num(at?.den, 4)}</span>
			</p>
			<p class="line verdict">
				{#if answer !== null}
					洞上的高度 = <span class="mono accent">{num(answer)}</span><br />
					<span class="faint">第 {applied} 层代 x = {active.atText} 直接得出来的，不用再逼近</span>
				{:else if blocked}
					上不去：{active.block}<br />
					<span class="faint">
						规则的前提破了，这一题得换办法（第 9 章的宽度图也会告诉你没有极限）
					</span>
				{:else}
					下一步能给出：<span class="mono">{num(next)}</span><br />
					<span class="faint">
						{applied === 0
							? '按「再上一次」，分子分母各自换成自己的斜率——前提是分母的斜率不是 0'
							: '分母的斜率仍然是 0，所以还得再来一次'}
					</span>
				{/if}
			</p>
			<div class="rows">
				<div class="row head">
					<span>层</span>
					<span>分子在洞上</span>
					<span>分母在洞上</span>
					<span>还是 0 ÷ 0？</span>
				</div>
				{#each rungIndex as lv (lv)}
					{const row = $derived(formAt(active, lv))}
					<div class={['row', { now: lv === level }]}>
						<span class="mono">{lv}</span>
						<span class="mono">{num(row?.num, 4)}</span>
						<span class="mono">{num(row?.den, 4)}</span>
						<span class="mono">
							{row && Math.abs(row.num) < 1e-9 && Math.abs(row.den) < 1e-9 ? '是' : '否'}
						</span>
					</div>
				{/each}
			</div>
			<p class="hint">
				{blocked
					? '这里连「斜率之比」都写不出来。问题于是回到第 9 章：宽度不肯缩到 0，就没有极限可言。'
					: `最深那一层（第 ${deep} 层）在 ${active.variable} = ${active.atText} 上终于有了值：把数代进去，就是这一章的全部内容。`}
			</p>
		</div>
	</div>

	<ol class="statements my-3">
		<li>
			{active.ratio} 在 {active.variable} = {active.atText} 上是 0 ÷ 0——原式在这里没有值，图上是个洞
		</li>
		<li>
			第 {level} 层研究的是 ({active.num[level].text}) ÷ ({active.den[level].text})；把
			{active.variable} = {active.atText} 代进去得到 {num(at?.num, 4)} ÷ {num(at?.den, 4)}
		</li>
		<li class={answer !== null ? 'tone-good' : blocked ? 'tone-bad' : 'tone-wait'}>
			{#if answer !== null}
				上了 {applied} 次之后分母不再等于 0，比值 = {num(
					answer
				)}：这就是洞上的高度——各层曲线全都往它倒
			{:else if blocked}
				规则用不上：{active.block}。所以「斜率之比」这句话在这里根本不成立
			{:else if applied === 0}
				手里还只有原式：它在洞上是 0 ÷ 0。按「再上一次洛必达」，把上下同时换成它们离开 0 的速度
			{:else}
				上了 {applied} 次仍然是 0 ÷ 0：两条曲线在洞上都还没离开 0，请再上一次洛必达
			{/if}
		</li>
		<li class="dim">
			换掉的从来只是「研究哪一条曲线」，不是那个极限——第 9 章的宽度图上，这几条曲线的宽度一起缩到 0
		</li>
	</ol>

	<div class="mt-2 flex flex-wrap items-center gap-2">
		<button
			class={['ctrl go', { off: blocked || answer !== null || exhausted }]}
			disabled={blocked || answer !== null || exhausted}
			onclick={() => (applied = Math.min(applied + 1, levels - 1))}
		>
			再上一次洛必达
		</button>
		<button
			class="ctrl"
			disabled={applied === 0}
			onclick={() => (applied = Math.max(applied - 1, 0))}
		>
			退回一层
		</button>
		{#each LIST as item (item.id)}
			<button
				class={['ctrl', { on: item.id === fnId }]}
				onclick={() => pick(item)}
				title={item.note}
			>
				{item.ratio}
			</button>
		{/each}
	</div>

	<figcaption class="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">{caption}</figcaption>
</figure>

<style lang="postcss">
	.hopladder {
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
		stroke-width: 2.1;
	}

	.curve.ghost {
		stroke: var(--fg-faint);
		stroke-width: 1.3;
	}

	.curve.blocked {
		stroke: var(--red);
	}

	/* the height every rung leans to */
	.answer {
		stroke: var(--plot-amber);
		stroke-width: 1.2;
		stroke-dasharray: 4 3;
	}

	.hole {
		fill: var(--bg-panel);
		stroke: var(--plot-amber);
		stroke-width: 1.6;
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

	.amber {
		fill: var(--plot-amber);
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

	.accent {
		color: var(--accent);
	}

	.readout .faint {
		font-size: 0.7rem;
		color: var(--fg-faint);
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

	.tone-wait {
		color: var(--fg-muted);
	}

	.tone-bad {
		color: var(--red);
	}

	.dim {
		color: var(--fg-faint);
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

	.ctrl:hover:not(:disabled) {
		border-color: var(--accent-border);
		color: var(--fg);
	}

	.ctrl.on {
		border-color: var(--accent);
		color: var(--accent);
		background: var(--accent-soft);
	}

	.ctrl.go {
		border-color: var(--accent-border);
		color: var(--accent);
	}

	.ctrl.off,
	.ctrl:disabled {
		cursor: not-allowed;
		opacity: 0.45;
	}
</style>
