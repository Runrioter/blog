<script lang="ts">
	import SectionToc from '#lib/components/SectionToc.svelte';
	import { tocItems } from './toc';
</script>

<svelte:head>
	<title>文生图（T2I） | Runrioter Blog</title>
	<meta
		name="description"
		content="开源文生图模型与评测榜单：模型家族、背后公司、许可证要点，以及可自行查看排行的评测网站。"
	/>
</svelte:head>

<SectionToc
	title="文生图（T2I）"
	description="开源文生图模型全景：按公司梳理模型家族与官方入口，并整理可自行查看排行的评测榜单。"
	items={tocItems}
/>
