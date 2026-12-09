<script lang="ts">
	import { resolve } from '$app/paths';
	import SectionToc from '#lib/components/SectionToc.svelte';
	import { resolveArgs, type Route } from '#lib/routes.ts';
	import { tocItems as items } from './toc';

	/**
	 * Chapter map, following 3Blue1Brown's "Essence of Calculus" order
	 * (https://www.3blue1brown.com/?topic=calculus).
	 *
	 * The row numbers are the source's own chapter numbers (chapter 9 is the
	 * epsilon-delta follow-up, chapter 10 L'Hôpital, chapters 15–16 the two
	 * supplements), so a row number and the 「第 N 章」 inside that article can
	 * never drift apart. Planned topics carry no route — `resolve()` cannot be
	 * handed a path that does not exist yet — so those rows stay plain text;
	 * adding the route string is the only step needed to publish a chapter.
	 */
	const roadmap: { zh: string; en: string; route?: Route }[] = [
		{
			zh: '微积分的本质：圆的面积',
			en: 'The Essence of Calculus',
			route: 'calculus/essence-of-calculus.md'
		},
		{
			zh: '导数的悖论：一个瞬间里哪来的变化率',
			en: 'The paradox of the derivative',
			route: 'calculus/derivative-paradox.md'
		},
		{
			zh: '用几何推出求导公式',
			en: 'Derivative formulas through geometry',
			route: 'calculus/power-rule-geometry.md'
		},
		{
			zh: '三角函数的导数（图解）',
			en: 'Trig derivatives through geometry',
			route: 'calculus/trig-derivative-geometry.md'
		},
		{
			zh: '链式法则与乘法法则',
			en: 'Visualizing the chain rule and product rule',
			route: 'calculus/product-and-chain-rules.md'
		},
		{
			zh: '欧拉数 e 有何特别？',
			en: "What's so special about Euler's number e?",
			route: 'calculus/eulers-number.md'
		},
		{
			zh: '隐函数求导在做什么',
			en: "Implicit differentiation, what's going on here?",
			route: 'calculus/implicit-differentiation.md'
		},
		{
			zh: '极限、洛必达与连续',
			en: "Limits, L'Hôpital's rule, and epsilon delta definitions of limits",
			route: 'calculus/limits-and-continuity.md'
		},
		{
			zh: '（ε, δ）语言下的极限',
			en: '(ε, δ) "epsilon delta" definitions of limits',
			route: 'calculus/epsilon-delta-limits.md'
		},
		{
			zh: '洛必达法则',
			en: "L'Hôpital's rule",
			route: 'calculus/lhopitals-rule.md'
		},
		{
			zh: '积分与微积分基本定理',
			en: 'Integration and the fundamental theorem of calculus',
			route: 'calculus/integration.md'
		},
		{
			zh: '面积和斜率有什么关系？',
			en: 'What does area have to do with slope?',
			route: 'calculus/area-and-slope.md'
		},
		{
			zh: '高阶导数',
			en: 'Higher order derivatives',
			route: 'calculus/higher-order-derivatives.md'
		},
		{
			zh: '泰勒级数',
			en: 'Taylor series',
			route: 'calculus/taylor-series.md'
		},
		{
			zh: '泰勒级数的几何视角',
			en: 'Taylor series (geometric view)',
			route: 'calculus/taylor-geometric-view.md'
		},
		{
			zh: '看导数的另一种方式',
			en: 'The other way to visualize derivatives',
			route: 'calculus/derivatives-as-transforms.md'
		}
	];
</script>

<svelte:head>
	<title>微积分 | Runrioter Blog</title>
	<meta
		name="description"
		content="微积分教程：按 3Blue1Brown《微积分的本质》的章节排布推进，从圆面积引出积分与导数，配上可拖动的逼近演示。"
	/>
</svelte:head>

<SectionToc
	title="微积分"
	description="先让一个圆的面积把你带到微积分门口：环拉直成条带、条带站进 y = 2πr 下方，近似就变成了 πR²。按 3Blue1Brown《微积分的本质》的顺序推进，每章配可拖动演示和课后练习。"
	{items}
/>

<div class="mt-10">
	<h2 class="roadmap-title">章节路线图</h2>
	<p class="mb-3 text-sm leading-relaxed text-[var(--fg-muted)]">
		排布对齐 3Blue1Brown 的
		<a href="https://www.3blue1brown.com/?topic=calculus" rel="noopener external" target="_blank">
			微积分系列
		</a>；序号就是各章正文里的「第 N 章」（含
		ε–δ、洛必达两支续章与两篇补充），已完成的行可以直接点开，还没对应文章的只作为计划列出。终端里
		<code>cd calculus</code> 看当前文件，<code>open essence-of-calculus.md</code> 打开第 1 章。
	</p>
	<ol class="roadmap">
		{#each roadmap as chapter, i (chapter.en)}
			<li class={chapter.route ? 'done' : ''}>
				<span class="num">{String(i + 1).padStart(2, '0')}</span>
				{#if chapter.route}
					<a class="zh" href={resolve(...resolveArgs(chapter.route))}>{chapter.zh}</a>
				{:else}
					<span class="zh">{chapter.zh}</span>
				{/if}
				<span class="en">{chapter.en}</span>
			</li>
		{/each}
	</ol>
</div>

<style>
	.roadmap-title {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--fg-muted);
		margin: 0 0 0.5rem;
		padding-bottom: 0.4rem;
		border-bottom: 1px solid var(--border-soft);
	}

	.roadmap {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		counter-reset: none;
	}

	.roadmap li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem;
		font-size: 0.9rem;
		color: var(--fg-faint);
		margin: 0;
	}

	.roadmap .num {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		color: var(--fg-faint);
	}

	.roadmap .zh {
		color: inherit;
	}

	/* the row is a link even though it sits in a list of numbers, so give it a resting cue */
	.roadmap a.zh {
		text-decoration: none;
		border-bottom: 1px dotted var(--border);
	}

	.roadmap a.zh:hover,
	.roadmap a.zh:focus-visible {
		color: var(--link);
		border-bottom-color: var(--link);
		border-bottom-style: solid;
	}

	.roadmap .en {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		opacity: 0.75;
	}

	.roadmap li.done {
		color: var(--fg);
	}

	.roadmap li.done .num::after {
		content: ' ▸';
		color: var(--bullet);
	}

	code {
		font-family: var(--font-mono);
		font-size: 0.85em;
		color: var(--link);
		background: var(--code-bg);
		border-radius: 0.25rem;
		padding: 0.08em 0.3em;
	}
</style>
