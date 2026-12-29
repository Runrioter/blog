import type { AppTypes } from '$app/types';

export type TerminalProfile = {
	historyKey: string;
	dirs: Record<string, string[]>;
	files: Record<string, string>;
	// kit 3: AppTypes['Path'] is callable; ReturnType<...> is the path union.
	internalRoutes: Record<string, ReturnType<AppTypes['Path']>>;
	helpExamples: string[];
	hint: string;
	introLines: (date: string) => string[];
};

/**
 * Single persistent shell profile for the global agent terminal (left pane).
 *
 * The virtual filesystem mirrors the real route tree, and `internalRoutes`
 * covers every section landing and article so `open <target>` works no
 * matter which document the right pane is showing.
 */
export const shellTerminalProfile: TerminalProfile = {
	historyKey: 'runrioter-agent-history-v1',
	dirs: {
		'/': [
			'ai',
			't2i',
			'css',
			'aws',
			'dev',
			'linear-algebra',
			'calculus',
			'about',
			'about.md',
			'topics',
			'README.md',
			'profile.txt',
			'focus.txt',
			'writing-style.txt',
			'links.txt'
		],
		'/topics': ['ai', 't2i', 'css', 'aws', 'dev', 'linear-algebra', 'calculus', 'about.md'],
		'/ai': [
			'basics.md',
			'system-instructions.md',
			'agent-design.md',
			'formatting.md',
			'transformers.md',
			'paged-attention.md',
			'training-parallelism.md',
			'splash.md',
			'llm.md'
		],
		'/t2i': ['open-source-text-to-image-models.md', 'text-to-image-leaderboards.md', 'dit.md'],
		'/css': ['bfc.md', 'contain.md', 'flex.md', 'position.md'],
		'/aws': ['cloudformation.md'],
		'/dev': [
			'makefile-shell-quoting.md',
			'mdsvex.md',
			'pi-packages.md',
			'pi-roam.md',
			'typescript-type-system.md'
		],
		'/linear-algebra': [
			'vectors.md',
			'span.md',
			'linear-transforms.md',
			'matrix-multiplication.md',
			'3d-transformations.md',
			'determinants.md',
			'inverses.md',
			'cross-products.md',
			'change-of-basis.md',
			'eigenvalues.md',
			'abstract-vector-spaces.md'
		],
		'/calculus': [
			'essence-of-calculus.md',
			'derivative-paradox.md',
			'power-rule-geometry.md',
			'trig-derivative-geometry.md',
			'product-and-chain-rules.md',
			'eulers-number.md',
			'implicit-differentiation.md',
			'limits-and-continuity.md',
			'epsilon-delta-limits.md',
			'lhopitals-rule.md',
			'integration.md',
			'area-and-slope.md',
			'higher-order-derivatives.md',
			'taylor-series.md',
			'taylor-geometric-view.md',
			'derivatives-as-transforms.md'
		],
		'/about': ['profile.txt', 'focus.txt', 'writing-style.txt', 'links.txt']
	},
	files: {
		'/README.md': [
			'Runrioter Blog',
			'',
			'- Topics: calculus / linear algebra / AI / T2I / CSS / AWS',
			'- Style: terminal-inspired, practical, source-driven',
			"- Navigate with 'open <route>', or click the document pane",
			"- Try 'help' for available commands"
		].join('\n'),
		'/profile.txt': [
			'Name: Runrioter',
			'Identity: Human-made, AI-free',
			'Role: Developer, writer, builder'
		].join('\n'),
		'/focus.txt': 'CSS layout / AWS infrastructure / AI prompt engineering',
		'/writing-style.txt': [
			'- Practical templates over vague concepts',
			'- Explicit engineering trade-offs',
			'- Short path from idea to implementation'
		].join('\n'),
		'/links.txt': ['GitHub: https://github.com/Runrioter'].join('\n'),
		'/ai/intro': 'AI prompt engineering: from first principles to agent-ready prompts.',
		'/ai/llm': 'LLM: token, next-token prediction, sampling, and how prompts steer generation.',
		'/ai/transformers':
			'Transformers v5: model-definition framework — pipeline, serve, Trainer, quantization, parallelism, modular models.',
		'/ai/paged-attention':
			'PagedAttention: OS-style paging for KV cache — blocks, block table, copy-on-write sharing, continuous batching.',
		'/ai/training-parallelism':
			'Training parallelism: DP, DDP, ZeRO, FSDP2, TP, PP, EP, SP/CP — what each shards, communication cost, how to combine.',
		'/ai/splash':
			'Splash: Inco AI local inference engine for Apple silicon — model-specialized kernels, DFlash 2 drafting, paged KV, benchmarks.',
		'/t2i/intro': 'Text-to-image: open-weight models, companies, licenses, and leaderboards.',
		'/css/intro': 'CSS layout: BFC, contain, flexbox, positioning, predictable behavior.',
		'/aws/intro': 'AWS: deployable and rollback-friendly infrastructure notes.',
		'/dev/intro': 'Dev engineering: build tooling, make/shell syntax boundaries, debugging notes.',
		'/linear-algebra/intro':
			'Linear algebra, 3Blue1Brown order: vectors, span, transformations, matrices, eigenvalues.',
		'/calculus/intro':
			'Calculus, 3Blue1Brown order: rings → integral, a nudge → derivative, and the two are inverses.',
		'/ai/basics': 'Prompt basics: objective, constraints, context, and expected output.',
		'/ai/system-instructions':
			'System instructions: define authority, safety boundary, and response contract.',
		'/ai/agent-design':
			'Agent design: tool usage rules, failure handling, and retry/validation strategy.',
		'/ai/formatting': 'Formatting: output schema, markdown structure, and parseable sections.',
		'/t2i/open-source-text-to-image-models':
			'Open-source text-to-image models: families, companies, licenses, and official links.',
		'/t2i/text-to-image-leaderboards':
			'T2I leaderboards: Artificial Analysis, arena.ai, DesignArena, OpenCompass, benchmarks, and how to read them.',
		'/t2i/dit':
			'DiT: from U-Net diffusion to Transformer backbones — patchify, adaLN-Zero, Gflops scaling, MMDiT, FLUX, Sora.',
		'/css/bfc': 'BFC: isolate float interaction and avoid margin-collapsing surprises.',
		'/css/contain': 'Contain: use layout/paint/style containment to reduce side effects.',
		'/css/flex': 'Flexbox: main axis, cross axis, alignment, and shrink/grow trade-offs.',
		'/css/position': 'Positioning: static/relative/absolute/fixed/sticky and containing blocks.',
		'/aws/cloudformation':
			'CloudFormation: declarative infra with change sets and rollback-first deployment.',
		'/dev/makefile-shell-quoting':
			'Makefile/shell quoting: why a backslash escape inside $(...) broke the release log.',
		'/dev/mdsvex':
			'mdsvex: markdown with Svelte in it — parser/render pipeline, plugin bundles, the 36-construct atlas.',
		'/dev/pi-packages':
			'Pi packages: authoring guide — directory conventions, pi manifest, dependency rules, changelog protocol, resource filters.',
		'/dev/pi-roam':
			'Pi Roam: the platform model — a Pi, places and things, roles and ticks, sessions and agents, apps and plugins.',
		'/dev/typescript-type-system':
			'TypeScript type construction, layered: literals → mapped/conditional types → inference limits, then a real resolve() ts(2345) post-mortem.',
		'/linear-algebra/vectors':
			'Vectors: three readings (arrow / ordered list / abstract), coordinates, addition, scaling.',
		'/linear-algebra/span':
			'Linear combinations, span, and basis vectors — what s·v + t·w reaches; dependent vs independent.',
		'/linear-algebra/linear-transforms':
			'Linear transformations & matrices — columns are where î and ĵ land; drag the grid.',
		'/linear-algebra/matrix-multiplication':
			'Matrix multiplication as composition — BA applies A then B; watch the basis journey.',
		'/linear-algebra/3d-transformations':
			'3D transformations — a 3×3 matrix is where î, ĵ, k̂ land; spin the cube.',
		'/linear-algebra/determinants':
			'The determinant — one number for how much area a transform stretches; ad − bc, and why 0 means squashed.',
		'/linear-algebra/inverses':
			'Inverses, column space and null space — rank, nullity, and why Ax = b has one, infinitely many, or no solutions.',
		'/linear-algebra/cross-products':
			'Cross products in the light of duality — x · (v × w) is a determinant, so the weird formula writes itself.',
		'/linear-algebra/change-of-basis':
			'Coordinates are a recipe, not a property — M converts between bases, and A′ = M⁻¹AM describes one map in two frames.',
		'/linear-algebra/eigenvalues':
			'Eigenvectors and eigenvalues — the directions a map refuses to turn, and the basis that makes it diagonal.',
		'/linear-algebra/abstract-vector-spaces':
			'What makes a vector a vector? Add anything you can add and scale — polynomials, functions, signals — and every chapter still holds.',
		'/calculus/essence-of-calculus':
			'Calculus ch.1: unroll a circle into strips under y = 2πr — integrals, derivatives and the FTC all show up in one area problem.',
		'/calculus/derivative-paradox':
			"Calculus ch.2: velocity needs two moments — the derivative is what ds/dt approaches, i.e. the tangent's slope (and |x| has none at 0).",
		'/calculus/power-rule-geometry':
			'Calculus ch.3: nudge a square and a cube — the power rule just counts slabs of x^(n-1)·dx, and 1/x is a puddle of fixed area.',
		'/calculus/trig-derivative-geometry':
			'Calculus ch.4: walk the unit circle — the stride triangle is similar to the one defining sin/cos, so d(sin)=cos·dθ (radians only).',
		'/calculus/product-and-chain-rules':
			'Calculus ch.5: a product is a rectangle whose two sides both move; a composition passes one nudge down three number lines.',
		'/calculus/eulers-number':
			'Calculus ch.6: a^t pulls t out of the quotient, leaving ln a; e is the one base where that constant is 1, so (e^t)′ = e^t.',
		'/calculus/implicit-differentiation':
			'Calculus ch.7: an equation is a level set — push both sides by the same step, demand the changes match, and dy/dx falls out (radians irrelevant here).',
		'/calculus/limits-and-continuity':
			'Calculus ch.8: draw the difference quotient as a function of h — the derivative is the height of its hole, and ε–δ is the game you must always win.',
		'/calculus/epsilon-delta-limits':
			'Calculus ch.9: how wide do the outputs spread inside |x − a| ≤ δ? If that width curve never drops to zero, there is no limit to talk about.',
		'/calculus/lhopitals-rule':
			'Calculus ch.10: at a hole both halves leave 0 at their own rate — the shared dx cancels, so the height of the hole is a ratio of two slopes.',
		'/calculus/integration':
			'Calculus ch.11: pretend the velocity is constant on each slice, add the rectangles, and let dt shrink — the area is the distance, and its slope is the curve you started from.',
		'/calculus/area-and-slope':
			'Calculus ch.12: the average of a continuous variable is area over width — and also the secant slope of its antiderivative, which is why the two ideas are one.',
		'/calculus/higher-order-derivatives':
			'Calculus ch.13: the second derivative is how the slope is changing — curvature on a graph, acceleration in a vehicle, and jerk one rung further down.',
		'/calculus/taylor-series':
			'Calculus ch.14: match the value, then the slope, then the curvature — each term buys one more derivative at a point, and that local data rebuilds the function nearby.',
		'/calculus/taylor-geometric-view':
			'Calculus ch.15: the second-order term is a triangle — a rectangle of height f(a), plus half base times height, which is the trapezoid under the tangent.',
		'/calculus/derivatives-as-transforms':
			'Calculus ch.16 (finale): a derivative is how much a neighbourhood gets stretched — and |f′| < 1 at a fixed point is why the infinite fraction lands on φ.'
	},
	internalRoutes: {
		home: '',
		'/': '',
		// directories (sections and the about pseudo-dir) keep bare names
		ai: 'ai',
		t2i: 't2i',
		css: 'css',
		aws: 'aws',
		dev: 'dev',
		'linear-algebra': 'linear-algebra',
		calculus: 'calculus',
		about: 'about.md',
		'/ai': 'ai',
		'/t2i': 't2i',
		'/css': 'css',
		'/aws': 'aws',
		'/dev': 'dev',
		'/linear-algebra': 'linear-algebra',
		'/calculus': 'calculus',
		'/about': 'about.md',
		// articles are .md files — bare article names are NOT accepted (0 compat)
		'about.md': 'about.md',
		'/about.md': 'about.md',
		'basics.md': 'ai/basics.md',
		'system-instructions.md': 'ai/system-instructions.md',
		'agent-design.md': 'ai/agent-design.md',
		'formatting.md': 'ai/formatting.md',
		'llm.md': 'ai/llm.md',
		'transformers.md': 'ai/transformers.md',
		'paged-attention.md': 'ai/paged-attention.md',
		'training-parallelism.md': 'ai/training-parallelism.md',
		'splash.md': 'ai/splash.md',
		'open-source-text-to-image-models.md': 't2i/open-source-text-to-image-models.md',
		'text-to-image-leaderboards.md': 't2i/text-to-image-leaderboards.md',
		'dit.md': 't2i/dit.md',
		'/ai/basics.md': 'ai/basics.md',
		'/ai/system-instructions.md': 'ai/system-instructions.md',
		'/ai/agent-design.md': 'ai/agent-design.md',
		'/ai/formatting.md': 'ai/formatting.md',
		'/ai/llm.md': 'ai/llm.md',
		'/ai/transformers.md': 'ai/transformers.md',
		'/ai/paged-attention.md': 'ai/paged-attention.md',
		'/ai/training-parallelism.md': 'ai/training-parallelism.md',
		'/ai/splash.md': 'ai/splash.md',
		'/t2i/open-source-text-to-image-models.md': 't2i/open-source-text-to-image-models.md',
		'/t2i/text-to-image-leaderboards.md': 't2i/text-to-image-leaderboards.md',
		'/t2i/dit.md': 't2i/dit.md',
		'bfc.md': 'css/bfc.md',
		'contain.md': 'css/contain.md',
		'flex.md': 'css/flex.md',
		'position.md': 'css/position.md',
		'/css/bfc.md': 'css/bfc.md',
		'/css/contain.md': 'css/contain.md',
		'/css/flex.md': 'css/flex.md',
		'/css/position.md': 'css/position.md',
		'cloudformation.md': 'aws/cloudformation.md',
		'/aws/cloudformation.md': 'aws/cloudformation.md',
		'makefile-shell-quoting.md': 'dev/makefile-shell-quoting.md',
		'/dev/makefile-shell-quoting.md': 'dev/makefile-shell-quoting.md',
		'mdsvex.md': 'dev/mdsvex.md',
		'/dev/mdsvex.md': 'dev/mdsvex.md',
		'pi-packages.md': 'dev/pi-packages.md',
		'/dev/pi-packages.md': 'dev/pi-packages.md',
		'pi-roam.md': 'dev/pi-roam.md',
		'/dev/pi-roam.md': 'dev/pi-roam.md',
		'typescript-type-system.md': 'dev/typescript-type-system.md',
		'/dev/typescript-type-system.md': 'dev/typescript-type-system.md',
		'vectors.md': 'linear-algebra/vectors.md',
		'/linear-algebra/vectors.md': 'linear-algebra/vectors.md',
		'span.md': 'linear-algebra/span.md',
		'/linear-algebra/span.md': 'linear-algebra/span.md',
		'linear-transforms.md': 'linear-algebra/linear-transforms.md',
		'/linear-algebra/linear-transforms.md': 'linear-algebra/linear-transforms.md',
		'matrix-multiplication.md': 'linear-algebra/matrix-multiplication.md',
		'/linear-algebra/matrix-multiplication.md': 'linear-algebra/matrix-multiplication.md',
		'3d-transformations.md': 'linear-algebra/3d-transformations.md',
		'/linear-algebra/3d-transformations.md': 'linear-algebra/3d-transformations.md',
		'determinants.md': 'linear-algebra/determinants.md',
		'/linear-algebra/determinants.md': 'linear-algebra/determinants.md',
		'inverses.md': 'linear-algebra/inverses.md',
		'/linear-algebra/inverses.md': 'linear-algebra/inverses.md',
		'cross-products.md': 'linear-algebra/cross-products.md',
		'/linear-algebra/cross-products.md': 'linear-algebra/cross-products.md',
		'change-of-basis.md': 'linear-algebra/change-of-basis.md',
		'/linear-algebra/change-of-basis.md': 'linear-algebra/change-of-basis.md',
		'eigenvalues.md': 'linear-algebra/eigenvalues.md',
		'/linear-algebra/eigenvalues.md': 'linear-algebra/eigenvalues.md',
		'abstract-vector-spaces.md': 'linear-algebra/abstract-vector-spaces.md',
		'/linear-algebra/abstract-vector-spaces.md': 'linear-algebra/abstract-vector-spaces.md',
		'essence-of-calculus.md': 'calculus/essence-of-calculus.md',
		'/calculus/essence-of-calculus.md': 'calculus/essence-of-calculus.md',
		'derivative-paradox.md': 'calculus/derivative-paradox.md',
		'/calculus/derivative-paradox.md': 'calculus/derivative-paradox.md',
		'power-rule-geometry.md': 'calculus/power-rule-geometry.md',
		'/calculus/power-rule-geometry.md': 'calculus/power-rule-geometry.md',
		'trig-derivative-geometry.md': 'calculus/trig-derivative-geometry.md',
		'/calculus/trig-derivative-geometry.md': 'calculus/trig-derivative-geometry.md',
		'product-and-chain-rules.md': 'calculus/product-and-chain-rules.md',
		'/calculus/product-and-chain-rules.md': 'calculus/product-and-chain-rules.md',
		'eulers-number.md': 'calculus/eulers-number.md',
		'/calculus/eulers-number.md': 'calculus/eulers-number.md',
		'implicit-differentiation.md': 'calculus/implicit-differentiation.md',
		'/calculus/implicit-differentiation.md': 'calculus/implicit-differentiation.md',
		'limits-and-continuity.md': 'calculus/limits-and-continuity.md',
		'/calculus/limits-and-continuity.md': 'calculus/limits-and-continuity.md',
		'epsilon-delta-limits.md': 'calculus/epsilon-delta-limits.md',
		'/calculus/epsilon-delta-limits.md': 'calculus/epsilon-delta-limits.md',
		'lhopitals-rule.md': 'calculus/lhopitals-rule.md',
		'/calculus/lhopitals-rule.md': 'calculus/lhopitals-rule.md',
		'integration.md': 'calculus/integration.md',
		'/calculus/integration.md': 'calculus/integration.md',
		'area-and-slope.md': 'calculus/area-and-slope.md',
		'/calculus/area-and-slope.md': 'calculus/area-and-slope.md',
		'higher-order-derivatives.md': 'calculus/higher-order-derivatives.md',
		'/calculus/higher-order-derivatives.md': 'calculus/higher-order-derivatives.md',
		'taylor-series.md': 'calculus/taylor-series.md',
		'/calculus/taylor-series.md': 'calculus/taylor-series.md',
		'taylor-geometric-view.md': 'calculus/taylor-geometric-view.md',
		'/calculus/taylor-geometric-view.md': 'calculus/taylor-geometric-view.md',
		'derivatives-as-transforms.md': 'calculus/derivatives-as-transforms.md',
		'/calculus/derivatives-as-transforms.md': 'calculus/derivatives-as-transforms.md'
	},
	helpExamples: [
		'whoami',
		'cat README.md',
		'ls -la topics/',
		'cat ai/intro',
		'cd css',
		'open about.md',
		'open github'
	],
	// ≤40 chars for the same no-wrap-on-mobile rule as introLines.
	hint: 'Try: help, open about.md, open github',
	introLines: (date) => [
		// Version = the released `v*` git tag, injected at compile time
		// (see vite.config.ts → __APP_VERSION__, app.d.ts).
		`Runrioter Blog Agent v${__APP_VERSION__}`,
		`Date: ${date}`,
		'',
		// Keep every line ≤ ~40 chars: narrow (mobile) grids must never wrap
		// them, because a later font-settle refit re-splits wrapped lines at
		// the hard column edge (mid-word "clic│k"). wrapToCols stays as the
		// safety net for wider-but-still-tight grids.
		'Navigate: open <target>, cd <dir>,',
		'or just click links in the docs.',
		'Docs follow every navigation.',
		'Type help to list available commands.'
	]
};
