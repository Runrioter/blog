<script lang="ts">
	/**
	 * Footer toggle for the embedded terminal, styled as an iTerm2-like icon.
	 * Drawn inline so it picks up the site theme tokens — the window frame,
	 * the macOS traffic lights and the `>` prompt all use app.css variables,
	 * with the orange --accent carrying the iTerm2 identity. Clicking keeps
	 * the original behaviour: aria-pressed reflects the terminal visibility.
	 */
	let {
		active = false,
		onclick = () => {}
	}: {
		active?: boolean;
		onclick?: () => void;
	} = $props();
</script>

<button
	class={['term-toggle', { active }]}
	aria-pressed={active}
	aria-label={active ? 'Close terminal' : 'Open terminal'}
	title={active ? 'Close terminal' : 'Open terminal'}
	{onclick}
>
	<svg viewBox="0 0 24 24" class="term-icon" aria-hidden="true">
		<rect class="icon-win" x="2.5" y="2.5" width="19" height="19" rx="4.5" />
		<circle class="icon-dot icon-dot-r" cx="6.2" cy="6" r="0.9" />
		<circle class="icon-dot icon-dot-y" cx="9" cy="6" r="0.9" />
		<circle class="icon-dot icon-dot-g" cx="11.8" cy="6" r="0.9" />
		<path class="icon-prompt" d="M7.2 11.6h1.7l3 2.6-3 2.6H7.2l3-2.6z" />
		<rect class="icon-cursor" x="13.4" y="11.7" width="2.4" height="5" rx="0.5" />
	</svg>
</button>

<style>
	/* No frame: the icon renders at the same 2rem size as the SvelteKit logo
	 * beside it (Avatar img is h-8 w-8), so the two sit flush on the footer. */
	.term-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: none;
		background: none;
		cursor: pointer;
		border-radius: 4px;
	}

	.term-icon {
		width: 2rem;
		height: 2rem;
	}

	.term-icon .icon-win {
		fill: var(--bg-deep);
		stroke: var(--border);
		stroke-width: 1.2;
	}

	.term-icon .icon-dot-r {
		fill: var(--red);
	}

	.term-icon .icon-dot-y {
		fill: var(--yellow);
	}

	/* the third traffic light leans on the site accent (iTerm2's green) */
	.term-icon .icon-dot-g {
		fill: var(--accent);
	}

	.term-icon .icon-prompt {
		fill: var(--accent);
	}

	.term-icon .icon-cursor {
		fill: var(--fg);
	}

	.term-toggle:hover .term-icon {
		opacity: 0.85;
	}

	.term-toggle:hover .term-icon .icon-prompt {
		fill: var(--accent-hover);
	}

	.term-toggle.active .term-icon .icon-win {
		stroke: color-mix(in oklab, var(--accent) 60%, transparent);
	}

	.term-toggle.active .term-icon .icon-prompt {
		fill: var(--accent-hover);
	}

	/* blinking terminal cursor while the terminal is open */
	.term-toggle.active .term-icon .icon-cursor {
		fill: var(--accent-hover);
		animation: icon-blink 1.1s step-end infinite;
	}

	@keyframes icon-blink {
		50% {
			opacity: 0;
		}
	}

	.term-toggle:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
</style>
