<script lang="ts">
	import avatar from '#lib/images/avatar.png';
	import RotatableAvatar from '#lib/components/RotatableAvatar.svelte';
	import { eyeHost, taiji, type TaijiSide } from '#lib/theme-mark.ts';
	import { getTheme, setTheme, type ThemeChoice } from '#lib/theme.svelte.ts';

	// The mark itself is the control: one click advances the cycle 太極 (auto) → yang half
	// (light) → yin half (dark) → 太極 again. No popover, so there is nothing to open, close,
	// or keep out of the a11y tree — and no state that could disagree with the theme module.
	const CYCLE: ThemeChoice[] = ['auto', 'light', 'dark'];

	const NAMES: Record<ThemeChoice, string> = {
		auto: 'auto (follows the system)',
		light: 'light',
		dark: 'dark'
	};

	function nextChoice(current: ThemeChoice): ThemeChoice {
		return CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length];
	}

	const hint = (current: ThemeChoice): string =>
		`Colour theme: ${NAMES[current]} — click for ${NAMES[nextChoice(current)]}`;

	function cycle() {
		setTheme(nextChoice(getTheme()));
	}

	/** Seeds to paint for a choice: the yin dot lives in the white lobe and the yang dot in the
	   black one, so even a lone half still carries a dot (「白半里那颗黑点」). */
	function seedsFor(value: ThemeChoice) {
		const painted: TaijiSide = value === 'dark' ? 'yin' : 'yang';
		return taiji.eyes.filter((eye) => value === 'auto' || eyeHost(eye) === painted);
	}
</script>

<header>
	<div class="left">
		<RotatableAvatar logo={avatar} alt="Runrioter" />
		<p class="label">Runrioter Blog</p>
	</div>

	<div class="right">
		<button
			type="button"
			class="ts-toggle"
			aria-label={hint(getTheme())}
			title={hint(getTheme())}
			onclick={cycle}
		>
			{@render glyph(getTheme())}
		</button>
	</div>
</header>

<!-- Blocky taiji (see #lib/theme-mark.ts): light = the yang lobe, dark = the yin lobe, auto =
     both. Each painted lobe keeps the seed sown in it, so a lone half still shows its dot. -->
{#snippet glyph(value: ThemeChoice)}
	{@const seeds = seedsFor(value)}
	<svg viewBox={taiji.viewBox} aria-hidden="true" shape-rendering="crispEdges">
		{#if value !== 'light'}
			<path class="yin" d={taiji.yin.fill} />
		{/if}
		{#if value !== 'dark'}
			<path class="yang" d={taiji.yang.fill} />
		{/if}
		{#each seeds as eye (eye.d)}
			<path class={eye.side} d={eye.d} />
		{/each}
		{#if value !== 'light'}
			<path class="edge" d={taiji.yin.outline} />
		{/if}
		{#if value !== 'dark'}
			<path class="edge" d={taiji.yang.outline} />
		{/if}
		{#each seeds as eye (eye.d)}
			<path class="edge" d={eye.d} />
		{/each}
	</svg>
{/snippet}

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		/* a real gap, so the theme mark never touches the title on narrow screens */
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

	/* The mark is the button: no capsule, no disc behind a selection. The box is 3rem — the same
	   dead margin RotatableAvatar's wrapper puts around the 2rem picture (h-12 w-12 centring an
	   h-8 w-8 img) — so the ink sits equally far off both header edges; an e2e test measures it.
	   Nothing paints a border-radius, but the focus ring below follows the glyph. */
	.ts-toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 3rem;
		height: 3rem;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		cursor: pointer;
		color: var(--fg-muted);
	}

	.ts-toggle:hover {
		color: var(--fg);
	}

	/* The taiji carries its own flat fills, so it ignores the button's text colour, and
	   overflow: visible stops the viewBox from cropping half of its own hairline. */
	.ts-toggle svg {
		width: 2rem;
		height: 2rem;
		overflow: visible;
	}

	/* pressing dips the mark, so a click that repaints the whole site has some physical
	   feedback. No rotation: the glyph must never suggest it is about to spin. */
	.ts-toggle:active svg {
		transform: scale(0.92);
		transition: transform 90ms ease;
	}

	.yin {
		fill: var(--taiji-yin);
	}

	.yang {
		fill: var(--taiji-yang);
	}

	/* 1 device px hairline (non-scaling) around every silhouette: without it the white lobe
	   disappears on light paper and the black lobe on dark paper. currentColor ties it to the
	   button state — the only affordance left now that the fills are fixed black and white. */
	.edge {
		fill: none;
		stroke: currentColor;
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	/* -8px pulls the ring back onto the glyph instead of the 3rem hit box */
	.ts-toggle:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -0.5rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.ts-toggle:active svg {
			transform: none;
		}
	}
</style>
