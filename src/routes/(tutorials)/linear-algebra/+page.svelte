<script lang="ts">
	import { resolve } from '$app/paths';
	import SectionToc from '#lib/components/SectionToc.svelte';
	import { resolveArgs, type Route } from '#lib/routes.ts';
	import { tocItems as items } from './toc';

	/**
	 * Chapter map, following 3Blue1Brown's "Essence of Linear Algebra" order
	 * (https://www.3blue1brown.com/?topic=linear-algebra).
	 *
	 * Two rules this list exists to keep:
	 *
	 * 1. **Row order is the published chapter numbering.** A planned topic that never becomes its
	 *    own article must not take a row: 「点积与对偶」 is taught inside the cross-product chapter,
	 *    and keeping it here shifted every later number one ahead of the articles — row 08 read
	 *    「点积与对偶」 (permanently unclickable) while 第 8 章 was actually 叉积.
	 * 2. **A finished chapter names its route**, so there is no boolean flag to forget to flip and
	 *    every finished row links. Planned chapters carry no route — `resolve()` cannot be handed a
	 *    path that does not exist — so those rows stay plain text.
	 */
	const roadmap: { zh: string; en: string; route?: Route }[] = [
		{ zh: '向量', en: 'Vectors', route: 'linear-algebra/vectors.md' },
		{
			zh: '线性组合、张成与基向量',
			en: 'Linear combinations, span, and basis vectors',
			route: 'linear-algebra/span.md'
		},
		{
			zh: '线性变换与矩阵',
			en: 'Linear transformations and matrices',
			route: 'linear-algebra/linear-transforms.md'
		},
		{
			zh: '矩阵乘法即复合变换',
			en: 'Matrix multiplication as composition',
			route: 'linear-algebra/matrix-multiplication.md'
		},
		{
			zh: '三维空间中的变换',
			en: 'Three-dimensional transformations',
			route: 'linear-algebra/3d-transformations.md'
		},
		{ zh: '行列式', en: 'Determinants', route: 'linear-algebra/determinants.md' },
		{
			zh: '逆矩阵、列空间与零空间',
			en: 'Inverse matrices, column space and null space',
			route: 'linear-algebra/inverses.md'
		},
		{
			zh: '叉积（含点积与对偶）',
			en: 'Cross products (with dot products and duality)',
			route: 'linear-algebra/cross-products.md'
		},
		{ zh: '基变换', en: 'Change of basis', route: 'linear-algebra/change-of-basis.md' },
		{
			zh: '特征向量与特征值',
			en: 'Eigenvectors and eigenvalues',
			route: 'linear-algebra/eigenvalues.md'
		},
		{
			zh: '抽象向量空间',
			en: 'Abstract vector spaces (But what is a vector?)',
			route: 'linear-algebra/abstract-vector-spaces.md'
		}
	];
</script>

<svelte:head>
	<title>线性代数 | Runrioter Blog</title>
	<meta
		name="description"
		content="线性代数教程：按 3Blue1Brown《线性代数的本质》的章节排布推进，从向量、张成与基开始，配上可拖拽的几何演示。"
	/>
</svelte:head>

<SectionToc
	title="线性代数"
	description="几何与代数互为翻译：向量、变换、矩阵、行列式、特征值——按 3Blue1Brown《线性代数的本质》的顺序推进，每章配可拖拽的坐标演示和课后练习。"
	{items}
/>

<div class="mt-10">
	<h2 class="roadmap-title">章节路线图</h2>
	<p class="mb-3 text-sm leading-relaxed text-[var(--fg-muted)]">
		排布对齐 3Blue1Brown 的
		<a
			href="https://www.3blue1brown.com/?topic=linear-algebra"
			rel="noopener external"
			target="_blank"
		>
			线性代数系列
		</a>；序号就是各章正文里的「第 N
		章」，已完成的行可以直接点开（与上面的目录一一对应），还没对应文章的只作为计划列出。终端里
		<code>cd linear-algebra</code> 看当前文件，<code>open vectors.md</code> 直接打开第 1 章。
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
