<script lang="ts">
	import SectionToc from '#lib/components/SectionToc.svelte';
	import { tocItems as items } from './toc';

	/**
	 * Chapter map, following 3Blue1Brown's "Essence of Linear Algebra" order
	 * (https://www.3blue1brown.com/?topic=linear-algebra). `done` marks the
	 * chapters already published below; flip it on as chapters get written.
	 */
	const roadmap: { zh: string; en: string; done: boolean }[] = [
		{ zh: '向量', en: 'Vectors', done: true },
		{
			zh: '线性组合、张成与基向量',
			en: 'Linear combinations, span, and basis vectors',
			done: false
		},
		{ zh: '线性变换与矩阵', en: 'Linear transformations and matrices', done: false },
		{ zh: '矩阵乘法即复合变换', en: 'Matrix multiplication as composition', done: false },
		{ zh: '三维空间中的变换', en: 'Three-dimensional transformations', done: false },
		{ zh: '行列式', en: 'Determinants', done: false },
		{
			zh: '逆矩阵、列空间与零空间',
			en: 'Inverse matrices, column space and null space',
			done: false
		},
		{ zh: '点积与对偶', en: 'Dot products and duality', done: false },
		{ zh: '叉积', en: 'Cross products', done: false },
		{ zh: '基变换', en: 'Change of basis', done: false },
		{ zh: '特征向量与特征值', en: 'Eigenvectors and eigenvalues', done: false },
		{ zh: '抽象向量空间', en: 'Abstract vector spaces (But what is a vector?)', done: false }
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
			target="_blank">线性代数系列</a
		>；已完成的章节会同时出现在上面的目录里。终端里 <code>cd linear-algebra</code> 看当前文件，<code
			>open vectors.md</code
		>
		直接打开第 1 章。
	</p>
	<ol class="roadmap">
		{#each roadmap as chapter, i (chapter.en)}
			<li class={chapter.done ? 'done' : ''}>
				<span class="num">{String(i + 1).padStart(2, '0')}</span>
				<span class="zh">{chapter.zh}</span>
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
