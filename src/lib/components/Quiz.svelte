<script lang="ts">
	/**
	 * Self-check question used by the linear algebra chapters (mirrors the
	 * "Check / What could it be…" interaction on 3Blue1Brown lesson pages).
	 * Options are plain strings so they can be authored inline in vault notes;
	 * pick one to reveal whether it is right, `explain` shows once solved.
	 */
	let {
		question = '',
		options,
		answer,
		hint = '',
		explain = ''
	}: {
		question?: string;
		options: string[];
		answer: number;
		hint?: string;
		explain?: string;
	} = $props();

	let picked = $state<number | null>(null);
	let revealed = $state(false);

	const solved = () => picked !== null && picked === answer;
	const done = () => solved() || revealed;
	const letters = 'ABCDEF';

	function pick(i: number) {
		if (done()) return;
		picked = i;
	}

	function reset() {
		picked = null;
		revealed = false;
	}
</script>

<div class="quiz my-8">
	{#if question}
		<p class="quiz-question">{question}</p>
	{/if}

	<ul class="options flex flex-col gap-1.5">
		{#each options as option, i (i)}
			<li>
				<button
					type="button"
					class="option"
					class:wrong={picked === i && !solved()}
					class:right={(solved() || revealed) && i === answer}
					disabled={done()}
					onclick={() => pick(i)}
				>
					<span class="mark">{letters[i]}</span>
					<span class="flex-1 text-left">{option}</span>
					{#if (solved() || revealed) && i === answer}
						<span class="font-bold">✓</span>
					{:else if picked === i && !solved()}
						<span class="font-bold">✕</span>
					{/if}
				</button>
			</li>
		{/each}
	</ul>

	<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
		{#if !done()}
			<button type="button" class="ctrl" onclick={() => (revealed = true)}>看答案</button>
			{#if hint}
				<span class="text-xs text-[var(--fg-faint)]">{hint}</span>
			{/if}
		{:else}
			<span
				role="status"
				class="text-sm {solved() ? 'text-emerald-600 dark:text-emerald-400' : ''}"
			>
				{solved() ? '对了。' : '正确答案已标出。'}
			</span>
			<button type="button" class="ctrl" onclick={reset}>重来</button>
		{/if}
	</div>

	{#if done() && explain}
		<p class="explain mt-2 border-t text-sm">{explain}</p>
	{/if}
</div>

<style>
	.quiz {
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		padding: 0.9rem 1rem 1rem;
		background: var(--bg-panel);
	}

	/* Prose would draw typographic bullets + indentation around these option
	 * buttons; they are a list of controls, not prose (the scoped class outranks
	 * typography's zero-specificity `:where(ul)` selector). */
	.options {
		list-style: none;
		margin: 0;
		padding-left: 0;
	}

	.options li {
		margin: 0;
	}

	.quiz-question {
		margin: 0 0 0.7rem;
		color: var(--fg);
		font-size: 0.95rem;
		line-height: 1.6;
	}

	.option {
		border: 1px solid var(--border);
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.625rem;
		cursor: pointer;
		border-radius: 0.25rem;
		padding: 0.375rem 0.625rem;
		text-align: left;
		font-family: var(--font-mono);
		font-size: 0.875rem;
		border-color: var(--border);
		color: var(--fg-muted);
		background: var(--bg-deep);
	}

	.option:hover:not(:disabled) {
		border-color: var(--accent-border, var(--border));
		color: var(--fg);
	}

	.option:disabled {
		cursor: default;
	}

	.option .mark {
		color: var(--fg-faint);
	}

	.option.right {
		border-color: color-mix(in oklab, #16a34a 55%, transparent);
		color: #15803d;
		background: color-mix(in oklab, #16a34a 10%, transparent);
	}

	.option.wrong {
		border-color: color-mix(in oklab, var(--red) 55%, transparent);
		color: var(--red);
		background: color-mix(in oklab, var(--red) 8%, transparent);
	}

	.ctrl {
		cursor: pointer;
		border-radius: 0.25rem;
		border-width: 1px;
		border-style: solid;
		padding: 0.1rem 0.5rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		border-color: var(--border);
		color: var(--fg-muted);
		background: transparent;
	}

	.ctrl:hover {
		color: var(--fg);
		border-color: var(--fg-faint);
	}

	.explain {
		padding-top: 0.6rem;
		border-top-color: var(--border-soft);
		color: var(--fg-muted);
		line-height: 1.7;
	}
</style>
