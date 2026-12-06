<script lang="ts">
	import avatar from '#lib/images/avatar.png';
	import RotatableAvatar from '#lib/components/RotatableAvatar.svelte';
	import { getTheme, setTheme, type ThemeChoice } from '#lib/theme.svelte.ts';

	const options: { value: ThemeChoice; label: string }[] = [
		{ value: 'light', label: 'Light theme' },
		{ value: 'dark', label: 'Dark theme' },
		{ value: 'auto', label: 'Auto theme (follows system)' }
	];

	const labels: Record<ThemeChoice, string> = {
		light: 'light',
		dark: 'dark',
		auto: 'auto'
	};

	// One button by default; it opens the three choices towards the left (the bar is
	// right-anchored, so growing means the left edge moves) and closes again on pick.
	let open = $state(false);
	let toggle: HTMLButtonElement | undefined = $state();

	function clickOutside(node: HTMLElement) {
		const onPointerDown = (event: PointerEvent) => {
			if (open && !node.contains(event.target as Node)) open = false;
		};
		document.addEventListener('pointerdown', onPointerDown, true);
		return { destroy: () => document.removeEventListener('pointerdown', onPointerDown, true) };
	}

	function pick(value: ThemeChoice) {
		setTheme(value);
		open = false;
		toggle?.focus();
	}

	function onkeys(event: KeyboardEvent) {
		if (event.key === 'Escape' && open) {
			event.stopPropagation();
			open = false;
			toggle?.focus();
		}
	}
</script>

<header>
	<div class="left">
		<RotatableAvatar logo={avatar} alt="Runrioter" />
		<p class="label">Runrioter Blog</p>
	</div>

	<div class="right">
		<div class="theme-switcher" class:open role="group" aria-label="Color theme" use:clickOutside>
			<button
				type="button"
				class="ts-toggle"
				bind:this={toggle}
				aria-expanded={open}
				aria-label={open ? 'Close theme options' : `Change colour theme (${labels[getTheme()]})`}
				onclick={() => (open = !open)}
				onkeydown={onkeys}
			>
				{@render glyph(getTheme())}
			</button>

			<div class="ts-options" inert={!open}>
				<div class="ts-cluster">
					{#each options as option (option.value)}
						<button
							type="button"
							class="ts-btn"
							class:active={getTheme() === option.value}
							aria-label={option.label}
							aria-pressed={getTheme() === option.value}
							title={option.label}
							onclick={() => pick(option.value)}
							onkeydown={onkeys}
						>
							{@render glyph(option.value)}
						</button>
					{/each}
				</div>
			</div>
		</div>
	</div>
</header>

{#snippet glyph(value: ThemeChoice)}
	{#if value === 'light'}
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="8" cy="8" r="3.2" />
			<path
				d="M8 0.8v1.8M8 13.4v1.8M0.8 8h1.8M13.4 8h1.8M2.9 2.9l1.3 1.3M11.8 11.8l1.3 1.3M13.1 2.9l-1.3 1.3M4.2 11.8l-1.3 1.3"
			/>
		</svg>
	{:else if value === 'dark'}
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path
				d="M13.2 9.9A5.6 5.6 0 0 1 6.1 2.8a.6.6 0 0 0-.8-.7 6.4 6.4 0 1 0 8.6 8.6.6.6 0 0 0-.7-.8z"
			/>
		</svg>
	{:else}
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="8" cy="8" r="6.2" />
			<path d="M8 1.8v12.4A6.2 6.2 0 0 1 8 1.8z" />
		</svg>
	{/if}
{/snippet}

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		/* a real gap, so an opened theme pill never touches the title on narrow screens */
		gap: 0.75rem;
	}

	.left {
		min-width: 0;
	}

	.left,
	.right {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.label {
		margin: 0;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.8rem;
		font-family: var(--font-mono);
		font-weight: 600;
		color: var(--fg-muted);
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}

	/* row-reverse keeps the toggle pinned to the right edge while the options it reveals
	   grow leftwards, and keeps the tab order toggle → options like the visuals read */
	.theme-switcher {
		display: flex;
		flex-direction: row-reverse;
		align-items: center;
		/* no gap while collapsed: a flex gap is still reserved next to a zero-width option
		   box, which made the resting pill 2px wider than tall (an ellipse with the icon
		   visibly off-centre). The gap only appears once the options exist. */
		gap: 0;
		padding: 2px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--bg-panel);
	}

	.ts-toggle,
	.ts-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 1.55rem;
		height: 1.55rem;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: transparent;
		cursor: pointer;
		color: var(--fg-faint);
	}

	.ts-toggle {
		width: 1.7rem;
		height: 1.7rem;
		color: var(--fg-muted);
	}

	.ts-toggle:hover,
	.ts-btn:hover {
		color: var(--fg);
	}

	.ts-btn.active {
		background: var(--accent-soft);
		color: var(--accent);
	}

	/* while open the active option already carries the accent — two glowing dots read as a bug */
	.ts-toggle[aria-expanded='true'] {
		color: var(--fg-muted);
	}

	.ts-toggle svg,
	.ts-btn svg {
		width: 0.85rem;
		height: 0.85rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.ts-toggle:focus-visible,
	.ts-btn:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}

	/* The options clip to zero width when closed and slide open beside the toggle (an fr-based
	   grid cannot size this way — the wrapper is a shrink-to-fit flex item). visibility is
	   stepped, delayed on close, so collapsed options leave the a11y tree and the hit-test. */
	.ts-options {
		display: flex;
		overflow: hidden;
		max-width: 0;
		visibility: hidden;
		transition:
			max-width 180ms ease,
			visibility 0s linear 180ms;
	}

	.theme-switcher.open {
		gap: 2px;
	}

	.theme-switcher.open .ts-options {
		/* three 1.55rem buttons + two 2px gaps */
		max-width: 5rem;
		visibility: visible;
		transition:
			max-width 180ms ease,
			visibility 0s;
	}

	.ts-cluster {
		display: flex;
		gap: 2px;
		flex: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.ts-options {
			transition: none;
		}
	}
</style>
