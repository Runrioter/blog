import { expect, test, type Page } from '@playwright/test';

// The terminal starts hidden; document links, breadcrumbs and the theme
// switcher work without it. Terminal-dependent interactions open it first via
// the footer toggle.
async function openTerminal(page: Page) {
	// the toggle is a switch, not a one-way opener: skip it when already open
	if ((await page.locator('.term-toggle').getAttribute('aria-pressed')) !== 'true') {
		await page.locator('.term-toggle').click();
	}
	await page.waitForSelector('.terminal-host .xterm-rows > div');
}

test('terminal is hidden by default and toggled by the footer button', async ({ page }) => {
	await page.goto('/');
	// Desktop shell: document on top full width, terminal collapsed.
	await expect(page.locator('.agent-terminal')).toHaveClass(/collapsed/);
	await expect(page.locator('.agent-docs h1')).toHaveText('Runrioter Blog');
	const docsWidth = await page.evaluate(
		() => document.querySelector('.agent-docs')?.getBoundingClientRect().width ?? 0
	);
	const shellWidth = await page.evaluate(
		() => document.querySelector('.terminal-shell')?.getBoundingClientRect().width ?? 0
	);
	expect(docsWidth).toBeGreaterThan(shellWidth * 0.95); // near-full width
	await expect(page.locator('.term-toggle')).toBeVisible();
	await expect(page.locator('.term-toggle')).toHaveAttribute('aria-pressed', 'false');

	// Open: terminal block appears at the bottom with its status bar.
	await openTerminal(page);
	await expect(page.locator('.agent-terminal')).not.toHaveClass(/collapsed/);
	await expect(page.locator('.term-toggle')).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.term-statusbar')).toContainText('Browser:');
	await expect(page.locator('.term-statusbar')).toContainText('Kit:');
	// Terminal sits at the bottom edge (docs above it).
	const shell = (await page.locator('.terminal-shell').boundingBox()) ?? { y: 0, height: 0 };
	const term = (await page.locator('.agent-terminal').boundingBox()) ?? { y: 0, height: 0 };
	expect(term.y + term.height).toBeGreaterThan(shell.y + shell.height - 4);

	// The grid must be fitted to the pane (fit regression guard).
	const dims = await page.evaluate(() => {
		const host = document.querySelector('.terminal-host');
		const screen = host?.querySelector('.xterm-screen');
		return { host: host?.clientHeight ?? 0, screen: screen?.getBoundingClientRect().height ?? 0 };
	});
	expect(dims.screen).toBeGreaterThanOrEqual(dims.host - 24);

	// Close via the status bar ✕; the session survives a reopen (same rows).
	const before = await page.locator('.terminal-host .xterm-rows > div').count();
	await page.locator('.term-close').click();
	await expect(page.locator('.agent-terminal')).toHaveClass(/collapsed/);
	await expect(page.locator('.term-toggle')).toHaveAttribute('aria-pressed', 'false');
	await openTerminal(page);
	await expect(page.locator('.terminal-host .xterm-rows > div')).toHaveCount(before);
});

test('typescript type-system article: dense code samples stay inside the mobile doc pane', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	// document-pane navigation (a hard load of a `.md` route gets served as text/markdown
	// by `vite preview`, which is a preview-server artifact — the suite always navigates soft)
	await page.getByRole('link', { name: 'Dev 工程实践', exact: true }).first().click();
	await page.getByRole('link', { name: 'TypeScript 类型构造全景', exact: false }).first().click();
	await expect(page).toHaveURL(/\/dev\/typescript-type-system\.md$/);
	// .last(): the outgoing /dev landing route is still in the DOM right after the fade
	await expect(page.locator('.agent-docs h1').last()).toContainText('TypeScript');
	expect(await page.locator('.agent-docs pre').count()).toBeGreaterThan(20);
	await expect(page.locator('.agent-docs table').first()).toBeVisible();
	const overflow = () =>
		page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		});
	// the widest block (a ~920px code sample) may scroll inside its own box, never widen the pane
	await page.locator('.agent-docs pre').last().scrollIntoViewIfNeeded();
	expect(await overflow()).toBe(0);
	await page.locator('.agent-docs h1').last().scrollIntoViewIfNeeded();
	expect(await overflow()).toBe(0);
});

test('t2i model article: the model table scrolls inside its own box on mobile', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await page.getByRole('link', { name: '文生图（T2I）', exact: true }).first().click();
	await expect(page).toHaveURL(/\/t2i$/);
	await page.getByRole('link', { name: '开源文生图模型全景', exact: false }).first().click();
	await expect(page).toHaveURL(/\/t2i\/open-source-text-to-image-models\.md$/);
	await expect(page.locator('.agent-docs h1').last()).toContainText('开源文生图模型全景');
	// one table holds every model; the TableScroll wrapper scrolls it horizontally
	await expect(page.locator('.agent-docs table')).toHaveCount(1);
	const overflow = () =>
		page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		});
	const wrapper = page.locator('.table-scroll');
	await wrapper.scrollIntoViewIfNeeded();
	const dims = await wrapper.evaluate((el) => ({
		client: el.clientWidth,
		scroll: el.scrollWidth
	}));
	expect(dims.scroll).toBeGreaterThan(dims.client);
	expect(await overflow()).toBe(0);
	await page.locator('.agent-docs h1').last().scrollIntoViewIfNeeded();
	expect(await overflow()).toBe(0);
});

test('footer badges link to the real official sites', async ({ page }) => {
	await page.goto('/');
	// regression guard: this badge once pointed at sveltejs.dev, which does not resolve
	const badge = page.locator('footer a').filter({ has: page.locator('img[alt="Svelte"]') });
	await expect(badge).toHaveCount(1);
	await expect(badge).toHaveAttribute('href', 'https://svelte.dev');
	await expect(badge).toHaveAttribute('target', '_blank');
	await expect(badge).toHaveAttribute('rel', /noopener/);

	// the repository mark moved out of the top bar and sits right of the Svelte badge
	const links = page.locator('footer a');
	await expect(links).toHaveCount(2);
	await expect(links.nth(0)).toHaveAttribute('href', 'https://svelte.dev');
	await expect(links.nth(1)).toHaveAttribute('href', 'https://github.com/Runrioter/blog');
	await expect(links.nth(1)).toHaveAttribute('rel', /noopener/);
	await expect(page.locator('header a')).toHaveCount(0);

	// the repository mark rides the bottom-right corner, it is not part of the centred group
	const geometry = await page.evaluate(() => {
		const box = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
		const bar = box('.footer-bar');
		const main = box('.footer-main');
		const repo = box('.footer-repo');
		return {
			repoRightGap: Math.round(bar.right - repo.right),
			repoCentreOffset: Math.round(repo.left + repo.width / 2 - (bar.left + bar.width / 2)),
			mainOffCentre: Math.round(main.left + main.width / 2 - (bar.left + bar.width / 2))
		};
	});
	// flush right, clearly off centre — and moving it must not nudge the centred group
	expect(geometry.repoRightGap).toBeLessThanOrEqual(1);
	expect(geometry.repoCentreOffset).toBeGreaterThan(100);
	expect(Math.abs(geometry.mainOffCentre)).toBeLessThan(2);
});

test('clicking a TOC link navigates the document pane and echoes in the terminal', async ({
	page
}) => {
	await page.goto('/');
	await openTerminal(page);
	await page.getByRole('link', { name: '基础概念' }).click();
	await expect(page).toHaveURL(/\/ai\/basics\.md$/);
	await expect(
		page.locator('.doc-scroll').getByRole('heading', { name: '基础概念' })
	).toBeVisible();
	// the terminal echoes the navigation as if it were a command
	await expect(page.locator('.xterm-rows')).toContainText('open ai/basics.md');
});

test('navigating to a new page resets the document pane scroll to the top', async ({ page }) => {
	await page.goto('/');
	const pane = page.locator('.agent-docs');
	// scroll the home TOC down, then follow a document-pane link
	await pane.evaluate((el) => (el.scrollTop = 600));
	expect(await pane.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
	await page.getByRole('link', { name: 'TypeScript 类型构造全景', exact: false }).first().click();
	await expect(page).toHaveURL(/\/dev\/typescript-type-system\.md$/);
	await expect.poll(async () => pane.evaluate((el) => el.scrollTop)).toBe(0);
	// scroll the article down, then navigate away through the breadcrumb
	await pane.evaluate((el) => (el.scrollTop = 800));
	expect(await pane.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
	await page.locator('.breadcrumb .crumb').filter({ hasText: '~' }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect.poll(async () => pane.evaluate((el) => el.scrollTop)).toBe(0);
});

test('sitemap.xml lists every page from the route tree', async ({ request }) => {
	const res = await request.get('/sitemap.xml');
	expect(res.status()).toBe(200);
	expect(res.headers()['content-type']).toContain('xml');
	const xml = await res.text();
	// the base is empty in the local preview build (BASE_PATH is unset)
	expect(xml).toContain('<loc>https://www.megorich.com/</loc>');
	expect(xml).toContain('<loc>https://www.megorich.com/about.md</loc>');
	expect(xml).toContain('<loc>https://www.megorich.com/ai/basics.md</loc>');
	expect(xml).toContain('<loc>https://www.megorich.com/t2i/dit.md</loc>');
	// one <url> per +page file in the route tree
	expect((xml.match(/<url>/g) ?? []).length).toBeGreaterThan(50);
});

test('terminal open command navigates', async ({ page }) => {
	await page.goto('/');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open about.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/about\.md$/);
	// {#key} + fade keeps the outgoing doc in the DOM for 140ms, so filter to the new one
	await expect(page.locator('.agent-docs h1').filter({ hasText: 'About' })).toHaveText('About');
});

test('breadcrumb path navigates and highlights on hover', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: '基础概念' }).first().click();
	await expect(page).toHaveURL(/\/ai\/basics\.md$/);
	// The path indicator is now the breadcrumb: ~ / ai / basics.md (article
	// segments keep the .md suffix, mirroring the URL and terminal naming)
	const crumbs = page.locator('.breadcrumb .crumb');
	await expect(crumbs).toHaveText(['~', 'ai', 'basics.md']);
	// Ancestor segment: clicking "ai" jumps to the AI section
	await crumbs.filter({ hasText: 'ai' }).click();
	await expect(page).toHaveURL(/\/ai$/);
	// Root segment: clicking ~ jumps home
	await page.locator('.breadcrumb .crumb').filter({ hasText: '~' }).click();
	await expect(page).toHaveURL(/\/$/);
	// Hovering a crumb highlights it green (clickable affordance) — the exact
	// accent comes from the theme token (dark #ff3e00, light #c2410c).
	await page.getByRole('link', { name: '基础概念' }).first().click();
	const aiCrumb = page.locator('.breadcrumb .crumb').filter({ hasText: 'ai' });
	await aiCrumb.hover();
	const accent = await page.evaluate(() => {
		const hex = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
		const n = parseInt(hex.slice(1), 16);
		return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
	});
	await expect(aiCrumb).toHaveCSS('color', accent);
});

test('long terminal lines wrap inside the pane instead of clipping', async ({ page }) => {
	await page.goto('/');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('a'.repeat(120));
	await page.keyboard.press('Enter');
	await page.waitForTimeout(300);
	// The grid must not be wider than the pane: if the column fit is wrong the
	// screen overflows the host and every line tail gets clipped.
	const dims = await page.evaluate(() => {
		const host = document.querySelector('.terminal-host');
		const screen = host?.querySelector('.xterm-screen');
		return { host: host?.clientWidth ?? 0, screen: screen?.getBoundingClientRect().width ?? 0 };
	});
	expect(dims.screen).toBeLessThanOrEqual(dims.host + 2);
});

test('typing a wrapped line does not balloon the terminal history', async ({ page }) => {
	await page.goto('/');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('a'.repeat(120));
	await page.waitForTimeout(300);
	// A redraw bug re-writes the prompt+buffer on every keystroke; past the
	// wrap edge the overflow lands on fresh rows, so the visible buffer fills
	// with junk prompt lines. The fixed in-place redraw keeps the input in its
	// original block (one prompt line, wrapped).
	const promptRows = await page.evaluate(
		() =>
			[...document.querySelectorAll('.terminal-host .xterm-rows > div')].filter((r) =>
				(r.textContent ?? '').includes('~ $')
			).length
	);
	expect(promptRows).toBeLessThan(6);
});

test('dragging the divider resizes the terminal pane', async ({ page }) => {
	await page.goto('/');
	await openTerminal(page);
	const readHeight = () =>
		page.evaluate(
			() => document.querySelector('.agent-terminal')?.getBoundingClientRect().height ?? 0
		);
	const before = await readHeight();
	const box = (await page.locator('.pane-divider').boundingBox()) ?? undefined;
	if (!box) throw new Error('divider not found');
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2, box.y - 120, { steps: 8 }); // up → taller terminal
	await page.mouse.up();
	const after = await readHeight();
	expect(after).toBeGreaterThan(before);
	// after the drag the terminal must still fit its (new) pane width
	const dims = await page.evaluate(() => {
		const host = document.querySelector('.terminal-host');
		const screen = host?.querySelector('.xterm-screen');
		return { host: host?.clientWidth ?? 0, screen: screen?.getBoundingClientRect().width ?? 0 };
	});
	expect(dims.screen).toBeLessThanOrEqual(dims.host + 2);
});

test('on mobile the shell fills the viewport and the terminal shows in flow', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	// The app is viewport-height on mobile (document pane scrolls inside it)
	// so an open terminal always appears in the viewport, never pushed out of
	// sight by a long article.
	const app = (await page.locator('.app').boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
	expect(app.height).toBeGreaterThanOrEqual(843);
	expect(app.height).toBeLessThanOrEqual(845);
	await openTerminal(page);
	const body = (await page.locator('.agent-body').boundingBox()) ?? {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
	const rect = (await page.locator('.agent-terminal').boundingBox()) ?? {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
	// in-flow block below the document, ~32% of the shell body like desktop
	expect(rect.y).toBeGreaterThanOrEqual(body.y - 1);
	expect(rect.height).toBeGreaterThan(body.height * 0.28);
	expect(rect.height).toBeLessThan(body.height * 0.36);
	// the document pane still has room and scrolls inside the viewport
	const docs = (await page.locator('.agent-docs').boundingBox()) ?? {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
	expect(docs.height).toBeGreaterThan(100);
	// The footer toggle is still visible and closes the terminal.
	await expect(page.locator('.term-toggle')).toBeVisible();
	await page.locator('.term-toggle').click();
	await expect(page.locator('.agent-terminal')).toHaveClass(/collapsed/);
});

test('theme switcher toggles light/dark and persists', async ({ page }) => {
	await page.goto('/');
	await openTerminal(page);
	await page.waitForTimeout(1200);

	// default: auto (= light in the headless runner) — no .dark class
	await expect
		.poll(async () => page.evaluate(() => document.documentElement.className))
		.not.toContain('dark');

	const fg = () =>
		page.evaluate(() => {
			const s = document.querySelector('.xterm-rows span');
			return s ? getComputedStyle(s).color : '';
		});

	const picker = page.getByRole('button', { name: /Colour theme:/ });

	// each click advances the cycle; auto -> light costs no .dark class
	await picker.click();
	await expect.poll(async () => page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
	await expect(page.locator('html')).not.toHaveClass(/dark/);
	await expect.poll(fg).toBe('rgb(31, 35, 40)'); // #1f2328 light foreground

	// light -> dark: html gets .dark, localStorage persists, the terminal repaints
	await picker.click();
	await expect(page.locator('html')).toHaveClass(/dark/);
	await expect.poll(async () => page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');
	await expect.poll(fg).toBe('rgb(201, 209, 217)'); // #c9d1d9 dark foreground

	// dark survives a reload (the app.html inline script applies it before first paint)
	await page.reload({ waitUntil: 'networkidle' });
	await openTerminal(page);
	await expect(page.locator('html')).toHaveClass(/dark/);
	await expect.poll(async () => page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');
});

test('linear algebra chapter: nav, real MathML, interactive plane and quiz', async ({ page }) => {
	await page.goto('/');
	// home TOC → section landing → article (document-pane navigation)
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	const chapter = page.getByRole('link', { name: '向量：从箭头到有序数字' }).first();
	await expect(chapter).toBeVisible();
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/vectors\.md$/);

	// math is rendered by temml to MathML (no raw LaTeX leaking into the page)
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('math').count()).toBeGreaterThan(40);
	await expect(page.locator('.agent-docs')).not.toContainText('\\vec');
	// mdsvex inline math is a dollar-wrapped code span; a bare $…$ silently
	// renders as literal text, so no dollar sign may survive into the page.
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	// interactive plane: arrow-keying a tip updates the algebraic readout
	const plane = page.locator('figure.plane').first();
	await plane.scrollIntoViewIfNeeded();
	const readout = plane.locator('.readout');
	await expect(readout).toContainText('a + b = (4, 1)');
	await plane.locator('circle.handle').first().focus();
	await page.keyboard.press('ArrowUp');
	await expect(readout).toContainText('a + b = (4, 2)');

	// quiz: a wrong pick is marked, the right answer reveals the explanation
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /A \(-4, 7\)/ }).click();
	await expect(quiz.locator('.option.wrong')).toHaveCount(1);
	await quiz.getByRole('button', { name: /C \(7, -4\)/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();
	await expect(quiz.locator('.explain')).toContainText('第一个数是 7');

	// math + tables + diagrams must never widen the document pane
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('terminal opens an article of the new section by name', async ({ page }) => {
	await page.goto('/');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open vectors.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/linear-algebra\/vectors\.md$/);
});

test('terminal opens the TypeScript tutorial by name (terminal-profiles wiring)', async ({
	page
}) => {
	await page.goto('/');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls dev/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('typescript-type-system.md');
	await page.keyboard.type('open typescript-type-system.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/dev\/typescript-type-system\.md$/);
});

test('span chapter: lattice collapse, 3D dependence flip, quiz and math', async ({ page }) => {
	await page.goto('/');
	// same nav path as the vectors chapter: home → section landing → article
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	const chapter = page.getByRole('link', { name: /线性组合、张成/ }).first();
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/span\.md$/);

	// math is real MathML and no bare $ leaks into the rendered page
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('math').count()).toBeGreaterThan(20);
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	// SpanPlane: independent by default; the collinear preset collapses the span
	const plane = page.locator('figure.plane').first();
	await plane.scrollIntoViewIfNeeded();
	await expect(plane.locator('.verdict')).toContainText('整个平面');
	await plane.getByRole('button', { name: '让 w 与 v 共线' }).click();
	await expect(plane.locator('.verdict')).toContainText('共线');
	// the s slider drives the highlighted combination readout
	await plane.locator('input[aria-label="标量 s"]').fill('2');
	await expect(plane.locator('.readout')).toContainText('s = 2');

	// Span3D: u starts on the sheet (dependent); lifting it out flips the verdict
	const plane3 = page.locator('figure.plane3d').first();
	await plane3.scrollIntoViewIfNeeded();
	await expect(plane3.locator('.verdict')).toContainText('线性相关');
	await plane3.getByRole('button', { name: '把 u 抬出平面' }).click();
	await expect(plane3.locator('.verdict')).toContainText('线性无关');

	// the first quiz (which pair spans only a line) still answers correctly
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /w = \(-1, -1\.5\)/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// math + diagrams must not widen the document pane
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('linear transforms chapter: grid deformation, matrix readout, quiz and math', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	const chapter = page.getByRole('link', { name: /线性变换与矩阵/ }).first();
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/linear-transforms\.md$/);

	// math is real MathML and no bare $ leaks into the rendered page
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('math').count()).toBeGreaterThan(40);
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const plane = page.locator('figure.plane').first();
	await plane.scrollIntoViewIfNeeded();

	// the drag handle is focusable and nudges the basis (î' (1,0) → (1,1))
	await plane.locator('circle.handle').first().focus();
	await page.keyboard.press('ArrowUp');
	await expect(plane.locator('.matrix-row')).toContainText('î → (1, 1)');

	// a preset rewrites the matrix columns: 90° rotation → î'(0,1), ĵ'(-1,0)
	await plane.getByRole('button', { name: '旋转90°' }).click();
	await expect(plane.locator('.matrix-row')).toContainText('î → (0, 1)');
	await expect(plane.locator('.matrix-row')).toContainText('ĵ → (-1, 0)');

	// dependent columns collapse the plane → the warning appears
	await plane.getByRole('button', { name: '压扁(相关)' }).click();
	await expect(plane.locator('.warn')).toContainText('线性相关');

	// the first quiz (which is NOT linear → translation) answers correctly
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /平移/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// math + the diagram must not widen the document pane
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('matrix multiplication chapter: composition, order swap, quiz and math', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	const chapter = page.getByRole('link', { name: /矩阵乘法即复合变换/ }).first();
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/matrix-multiplication\.md$/);

	// math is real MathML and no bare $ leaks into the rendered page
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('math').count()).toBeGreaterThan(40);
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const plane = page.locator('figure.plane').first();
	await plane.scrollIntoViewIfNeeded();

	// default order (rotate then shear): product column 1 = shear·(0,1) = (1,1)
	await expect(plane.locator('.explain')).toContainText('(1, 1)');

	// the stage slider walks the composition to "complete" — at stage 2 the
	// intermediate basis-image markers (only rendered then) appear
	await plane.locator('input[aria-label="复合阶段"]').fill('2');
	await expect(plane.locator('.mid circle')).toHaveCount(2);

	// swapping the order changes the product — noncommutativity, live
	await plane.getByRole('button', { name: '先剪切 后旋转' }).click();
	await expect(plane.locator('.explain')).toContainText('(0, 1)');

	// the first quiz (î after rotate-then-shear → (1,1)) answers correctly
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /\(1, 1\)/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// math + the diagram must not widen the document pane
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('3d transformations chapter: cube presets, matrix readout, quiz and math', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	const chapter = page.getByRole('link', { name: /三维空间中的变换/ }).first();
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/3d-transformations\.md$/);

	// math is real MathML and no bare $ leaks into the rendered page
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('math').count()).toBeGreaterThan(20);
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const fig = page.locator('figure.plane3d').first();
	await fig.scrollIntoViewIfNeeded();

	// squish preset: k̂ collapses to the zero vector (column 3 → 0)
	await fig.getByRole('button', { name: '压扁到xy平面' }).click();
	await expect(fig.locator('.readout')).toContainText('k̂ → (0, 0, 0)');

	// rotation about y: î points down
	await fig.getByRole('button', { name: '绕y轴转90°' }).click();
	await expect(fig.locator('.readout')).toContainText('î → (0, 0, -1)');

	// the yaw slider is present
	await expect(fig.locator('input[aria-label="旋转视角"]')).toBeVisible();

	// the first quiz (matrix × vector → (1,-2,0)) answers correctly
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /\(1, -2, 0\)/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// math + the diagram must not widen the document pane
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});
test('determinants chapter: the demo reads determinants and presets drive it', async ({ page }) => {
	// Reach the article by clicking (like every other test here): `vite preview` labels the
	// prerendered `determinants.md.html` as text/markdown from the request pathname — a kit
	// bug (upstream PR #17946) that only bites `page.goto('/….md')`, never production.
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	// target by href: names are ambiguous across the fading-out previous route
	// scope to the section TOC: the roadmap under it links to the same chapter
	const chapter = page.locator('.desc + ul a[href$="determinants.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/determinants\.md$/);

	// the fading-out previous route is still mounted for 140ms — wait until only this one remains
	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('行列式');
	await expect(page.getByRole('heading', { name: 'Puzzle：ad − bc 凭什么算面积？' })).toBeVisible();

	// temml renders the math; no raw markdown dollars survive
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const fig = page.locator('figure.det').first();
	await fig.scrollIntoViewIfNeeded();

	// at rest the matrix is the identity: area 1, orientation kept
	await expect(fig.locator('.readout')).toContainText('面积 = |det| = 1');
	await expect(fig).toContainText('保持朝向');

	// the shaded cell really is the image of the dashed unit square (regression guard: an
	// untransformed origin vertex once drew it from the top-left corner of the board).
	// Both rects are read in one evaluation — the route chunk's CSS can land between two
	// separate calls and skew a cross-time pixel ratio.
	const boxes = () =>
		page.evaluate(() => {
			const rect = (sel: string) => document.querySelector(sel)?.getBoundingClientRect();
			return { unit: rect('polygon.unit-square'), image: rect('polygon.image-square') };
		});
	const rest = await boxes();
	expect(Math.abs(rest.image!.width - rest.unit!.width)).toBeLessThan(2);
	expect(Math.abs(rest.image!.height - rest.unit!.height)).toBeLessThan(2);

	// presets drive the same state the drag handles do
	await fig.getByRole('button', { name: '拉伸2×3' }).click();
	await expect(fig.locator('.readout strong')).toHaveText('6');
	// the same cell is 2 × 3 after the stretch preset — measured against the unit square
	// at the same instant, so the figure's own scale cancels out
	const stretched = await boxes();
	expect(stretched.image!.width / stretched.unit!.width).toBeCloseTo(2, 1);
	expect(stretched.image!.height / stretched.unit!.height).toBeCloseTo(3, 1);
	await expect(fig.locator('.readout')).toContainText('面积 = |det| = 6');

	await fig.getByRole('button', { name: '镜像x→-x' }).click();
	await expect(fig.locator('.readout strong')).toHaveText('-1');
	await expect(fig).toContainText('镜像翻转');

	await fig.getByRole('button', { name: '压扁成线段' }).click();
	await expect(fig.locator('.readout strong')).toHaveText('0');
	await expect(fig).toContainText('压扁成一条线');
	// degenerate: the transformed lattice is not drawn (it collapsed to a line)
	expect(await fig.locator('polyline').count()).toBe(0);

	// the columns are keyboard-operable
	const handle = fig.locator('circle[role="button"]').first();
	await handle.focus();
	await page.keyboard.press('ArrowUp');
	await expect(fig.locator('.readout')).toContainText('L(î) = (1, 1)');

	// first quiz: [[3,0],[1,2]] → area 6
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: '6' }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// neither the demo nor the math may widen the document pane
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});
test('inverses chapter: column space, null space and the three solution outcomes', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	// scope to the section TOC: the roadmap under it links to the same chapter
	const chapter = page.locator('.desc + ul a[href$="inverses.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/inverses\.md$/);

	// the fading-out section TOC is still mounted for a moment — wait until only this page remains
	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('逆矩阵、列空间与零空间');
	await expect(page.getByRole('heading', { name: /3 个方程 2 个未知数/ })).toBeVisible();

	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const fig = page.locator('figure.solver').first();
	await fig.scrollIntoViewIfNeeded();
	const statements = fig.locator('.statements');

	// identity: full column space, trivial null space, one preimage for every b
	await expect(statements).toContainText('列空间 = 整个平面（秩 2）');
	await expect(statements).toContainText('零空间 = 只有原点');
	await expect(statements).toContainText('A x = b 有唯一解 x = (3, 2)');
	await expect(fig.locator('.readout')).toContainText('det = 1');
	await expect(statements).toContainText('秩 + 零度 = 2（对 2×2 永远是 2）');

	// projection: rank drops, the null space is a line, and b=(3,2) is out of reach
	await fig.getByRole('button', { name: '投影到x轴' }).click();
	await expect(statements).toContainText('列空间 = 沿 (1, 0) 的直线（秩 1）');
	await expect(statements).toContainText('零空间 = 沿 (0, 1) 的直线被吞成 0（零度 1）');
	await expect(statements).toContainText('A x = b 无解：b 不在列空间里');
	// SVG shapes report as "hidden" to Playwright, so assert on the element itself:
	// the wide accent band is the column space, the dashed line is the null space
	await expect(fig.locator('polyline.column-space-line')).toHaveCount(1);
	await expect(fig.locator('polyline.column-space-line')).toHaveCSS('stroke-width', '7px');
	await expect(fig.locator('polyline.null-space-line')).toHaveCount(1);
	// a collapsed plane draws no transformed lattice, only the column-space band
	expect(await fig.locator('polyline:not(.column-space-line):not(.null-space-line)').count()).toBe(
		0
	);

	// nudge b back onto the column space (third handle, two steps down) → infinitely many
	const targetHandle = fig.locator('circle[role="button"]').nth(2);
	await targetHandle.focus();
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowDown');
	await expect(fig.locator('.readout')).toContainText('b = (3, 0)');
	await expect(statements).toContainText('A x = b 有无穷多解：特解 (3, 0) + t·(0, 1)');

	// first quiz: the singular matrix is [2, 4; 0, 0]
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: '[2, 4; 0, 0]' }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: the demo, the rank/nullity statements and every display formula must fit a
	// 390px pane (a wide \text{} in an equivalence once pushed the pane into sideways scroll)
	await page.setViewportSize({ width: 390, height: 844 });
	await fig.getByRole('button', { name: '两列重合' }).click();
	await expect(statements).toContainText('无穷多解');
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});
test('cross products chapter: the duality readout agrees and the sine factor is the area', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	// scope to the section TOC: the roadmap under it links to the same chapter
	const chapter = page.locator('.desc + ul a[href$="cross-products.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/cross-products\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('叉积');

	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const fig = page.locator('figure.plane3d').first();
	await fig.scrollIntoViewIfNeeded();
	const readout = fig.locator('.readout');

	// rest state: θ=60°, |w|=2, so the cell area is |v||w|sinθ = 2·2·(√3/2)
	await expect(readout).toContainText('v = (2, 0, 0)');
	await expect(readout).toContainText('w = (1, 1.73, 0)');
	await expect(readout).toContainText('v×w = (0, 0, 3.46)');
	await expect(readout).toContainText('面积 = |v×w| = 3.46');
	await expect(readout).toContainText('∠(v,w) = 60° · |v||w|·sin∠ = 3.46（等于上面的面积）');
	// perpendicular to both inputs, always
	await expect(readout).toContainText('v·(v×w) = 0 · w·(v×w) = 0');

	// the duality claim: x·(v × w) and det[v w x] are computed independently and agree
	await fig.getByRole('button', { name: 'w 抬起 45°' }).click();
	// lifting w out of the ground plane opens the real angle past the 60° azimuth
	await expect(readout).toContainText('∠(v,w) = 69.3°');
	const dual = await readout.innerText();
	const pair = /x·\(v×w\) = (-?[\d.]+) = det\[v w x\] = (-?[\d.]+)/.exec(dual);
	expect(pair).not.toBeNull();
	const [dotSide, detSide] = [Number(pair![1]), Number(pair![2])];
	expect(detSide).not.toBe(0); // a genuinely three-dimensional box, not a trivial zero
	expect(dotSide).toBeCloseTo(detSide, 2);

	// anti-commutativity: swapping the inputs flips the arrow but keeps the area
	await fig.getByRole('button', { name: 'θ=90°（面积最大）' }).click();
	await expect(readout).toContainText('v×w = (0, 0, 4)');
	const swap = fig.getByRole('button', { name: '交换 v、w' });
	await expect(swap).toHaveAttribute('aria-pressed', 'false');
	await swap.click();
	await expect(swap).toHaveAttribute('aria-pressed', 'true');
	await expect(readout).toContainText('v×w = (0, 0, -4)');
	await expect(readout).toContainText('面积 = |v×w| = 4');

	// parallel inputs collapse the cross product to zero, with the reason spelled out
	await fig.getByRole('button', { name: '两向量平行' }).click();
	await expect(readout).toContainText('v×w = (0, 0, 0)');
	await expect(fig).toContainText('叉积只能是零向量');

	// first quiz
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: '(-3, 6, -3)' }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: sliders, the three-component formulas and the readout must not force sideways scroll
	await page.setViewportSize({ width: 390, height: 844 });
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('change of basis chapter: two readings of one arrow, then A′ = M⁻¹AM collapses', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	// scope to the section TOC: the roadmap under it links to the same chapter
	const chapter = page.locator('.desc + ul a[href$="change-of-basis.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/change-of-basis\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('基变换');

	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// every inline formula went through temml — no literal dollar survives in the prose
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const fig = page.locator('figure.basis').first();
	await fig.scrollIntoViewIfNeeded();
	const statements = fig.locator('.statements');
	const readout = statements.locator('li').first();

	// rest state: the basis is î, ĵ, so both coordinate systems must read the same numbers
	await expect(readout).toContainText('v 在标准基下 = (3, 2)');
	await expect(readout).toContainText('v 在 B 基下 = (3, 2)');

	// an oblique basis: one arrow, two recipes — and the recipe visibly rebuilds the arrow
	await fig.getByRole('button', { name: '斜基 (1,1),(0,1)' }).click();
	await expect(readout).toContainText('v 在 B 基下 = (3, -1)');
	await expect(statements.locator('li').nth(1)).toContainText('3·b₁ + -1·b₂ = (3, 2)');
	await expect(fig.locator('.readout')).toContainText('det(M) = 1');

	// the chapter's payoff: describing the map in its own basis turns fractions into a diagonal
	await fig.getByRole('button', { name: '反射 y=2x + 它自己的基' }).click();
	await expect(fig.locator('.readout')).toContainText('b₁ = (1, 2)');
	await expect(statements.locator('li').last()).toContainText('A′ = M⁻¹AM = [(1, 0), (0, -1)]');

	// two collinear vectors cannot serve as a basis (chapter 7: the column space is one line)
	await fig.getByRole('button', { name: '共线（不是基）' }).click();
	await expect(statements).toContainText('det(M) = 0');

	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: '(3, -1)' }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: two overlaid grids, a skewed lattice and the similarity readout still fit 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await fig.getByRole('button', { name: '45° 斜网格' }).click();
	await expect(statements.locator('li').first()).toContainText('v 在 B 基下');
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('linear algebra roadmap is numbered like the articles and finished rows link', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);

	const tocHrefs = await page
		.locator('p.desc + ul a')
		.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
	expect(tocHrefs.length).toBeGreaterThan(0);

	// the roadmap must not carry a phantom row: its links are exactly the published chapters, in
	// the same order (a planned topic that will never be its own article used to sit here as row
	// 08, which pushed every later number one ahead of the "第 N 章" in the prose)
	const roadmapHrefs = await page
		.locator('.roadmap a.zh')
		.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
	expect(roadmapHrefs).toEqual(tocHrefs);

	const rows = page.locator('.roadmap li');
	await expect(rows).toHaveCount(11);
	await expect(rows.nth(7)).toContainText('08');
	await expect(rows.nth(7).locator('a')).toHaveText('叉积（含点积与对偶）');
	await expect(rows.nth(8)).toContainText('09');
	await expect(rows.nth(8).locator('a')).toHaveText('基变换');
	await expect(rows.nth(9)).toContainText('10');
	await expect(rows.nth(9).locator('a')).toHaveText('特征向量与特征值');

	// the last row used to be a planned chapter kept as plain text; once it ships it must link too
	const last = rows.nth(10);
	await expect(last).toContainText('11');
	await expect(last.locator('a')).toHaveText('抽象向量空间');

	// a finished row is a real navigation target
	await rows.nth(7).locator('a').click();
	await expect(page).toHaveURL(/\/linear-algebra\/cross-products\.md$/);
	await expect(page.locator('article h1')).toHaveCount(1);
});

test('eigenvalue chapter: invariant lines, the three cases, and a probe parked on an eigen line', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	// scope to the section TOC: the roadmap under it links to the same chapter
	const chapter = page.locator('.desc + ul a[href$="eigenvalues.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/eigenvalues\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('特征向量与特征值');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` means an inline formula never reached temml (a pipe inside table math once did exactly this)
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const fig = page.locator('figure.eigen').first();
	await fig.scrollIntoViewIfNeeded();
	const statements = fig.locator('.statements');

	// rest state: a stretch along the axes, so both eigen lines and their factors read exactly
	await expect(statements).toContainText('特征多项式 λ² − 4λ + 3（tr = 4、det = 3），判别式 = 4');
	await expect(statements).toContainText('λ1 = 3，方向 (1, 0)');
	await expect(statements).toContainText('λ2 = 1，方向 (0, 1)');
	// an ordinary vector leaves its line: that contrast is the whole definition
	await expect(statements).toContainText('x = (2, 3) → A·x = (6, 3)');
	await expect(statements).toContainText('像离开了原来的直线');

	// park the probe on the x axis — the image stays collinear, so it becomes an eigenvector
	await fig.locator('.handle').nth(2).focus();
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowDown');
	await expect(statements).toContainText('x = (2, 0) → A·x = (6, 0)');
	await expect(statements).toContainText('这就是特征向量');

	// reflection: λ = ±1 and chapter 9's diagonal description falls out of the eigenbasis
	await fig.getByRole('button', { name: '反射 y=2x' }).click();
	await expect(statements).toContainText('λ1 = 1，方向 (1, 2)');
	await expect(statements).toContainText('λ2 = -1，方向 (2, -1)（反向缩放 1×）');
	await expect(statements).toContainText('A′ = M⁻¹AM = [(1, 0), (0, -1)]');

	// a double root with a single invariant line cannot be diagonalised
	await fig.getByRole('button', { name: '剪切' }).click();
	await expect(statements).toContainText('重根 λ = 1，只有 (1, 0) 这一条不变直线');
	await expect(statements).toContainText('无法对角化');

	// rotation reports the complex pair instead of inventing a direction
	await fig.getByRole('button', { name: '旋转90°' }).click();
	// the zero trace drops out of the polynomial instead of printing "+ 0λ"
	await expect(statements).toContainText('特征多项式 λ² + 1（tr = 0、det = 1），判别式 = -4');
	await expect(statements).toContainText('λ = 0 ± 1i');
	await expect(statements).toContainText('没有任何实不变直线');

	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: '旋转 90°' }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: the eigen table, the preset row and every display formula stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await fig.getByRole('button', { name: 'Fibonacci' }).click();
	await expect(statements).toContainText('1.62');
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('abstract vector spaces: polynomials as vectors, and a basis you can slide', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	// scope to the section TOC: the roadmap under it links to the same chapter
	const chapter = page.locator('.desc + ul a[href$="abstract-vector-spaces.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/linear-algebra\/abstract-vector-spaces\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('抽象向量空间');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	const fig = page.locator('figure.polspace').first();
	await fig.scrollIntoViewIfNeeded();
	const statements = fig.locator('.statements');

	// f = x² − 1 read in the standard basis, and the shift matrix verifies chapter 9's direction
	await expect(statements).toContainText('f（标准基 {1, x, x²}）= (-1, 0, 1)');
	await expect(statements).toContainText('M·[f]_B = (-1, 0, 1)');

	// sliding the expansion centre is a change of basis: same curve, new coordinates
	const sliders = fig.locator('input[type="range"]');
	await sliders.nth(3).focus();
	await page.keyboard.press('ArrowRight');
	await expect(statements).toContainText('下的坐标 = (0, 2, 1)');
	await expect(statements).toContainText('高度 f(h) = 0、斜率 f′(h) = 2');

	// differentiation stays the same matrix in every shifted basis — verified against direct differentiation
	await expect(statements).toContainText('d/dx 在这组基下的矩阵恒为 [[0,1,0], [0,0,2], [0,0,0]]');
	await expect(statements).toContainText('而直接求导得 2x');

	// a linear polynomial: the same machinery, dim P₂ still 3
	await fig.getByRole('button', { name: 'f = 2x − 1（直线）' }).click();
	await expect(statements).toContainText('f（标准基 {1, x, x²}）= (-1, 2, 0)');

	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: '6' }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: the widest display formulas and the coefficient sliders must fit 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await fig.getByRole('button', { name: 'f = x + 2x²' }).click();
	await expect(statements).toContainText('(0, 1, 2)');
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('the linear algebra chapters form a walkable chain via the footer 下一章 link', async ({
	page
}) => {
	// slug → h1 text, in published order (row order of the roadmap)
	const chain: [string, string][] = [
		['vectors', '向量'],
		['span', '张成'],
		['linear-transforms', '线性变换'],
		['matrix-multiplication', '矩阵乘法'],
		['3d-transformations', '三维空间'],
		['determinants', '行列式'],
		['inverses', '逆矩阵'],
		['cross-products', '叉积'],
		['change-of-basis', '基变换'],
		['eigenvalues', '特征向量'],
		['abstract-vector-spaces', '抽象向量空间']
	];

	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	await expect(page).toHaveURL(/\/linear-algebra$/);
	await page.locator('.desc + ul a[href$="vectors.md"]').click();

	const next = page.locator('li', { hasText: /^下一章：/ }).locator('a');
	for (const [index, [slug, title]] of chain.entries()) {
		await expect(page).toHaveURL(new RegExp(`/linear-algebra/${slug}\\.md$`));
		// a keyed route transition leaves the outgoing page mounted for a moment — wait it out
		await expect(page.locator('article h1')).toHaveCount(1);
		await expect(page.locator('article h1')).toContainText(title);

		if (index === chain.length - 1) {
			// the finale must not point at a chapter that does not exist
			await expect(next).toHaveCount(0);
			await expect(page.locator('li', { hasText: /^上一章：/ })).toContainText('特征向量与特征值');
			break;
		}

		await expect(next, `${slug} must link forward to ${chain[index + 1][0]}`).toHaveCount(1);
		await next.click();
	}
});

test('calculus chapter 1: rings pile up into the triangle, a nudge turns into the derivative', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	await expect(page).toHaveURL(/\/calculus$/);
	const chapter = page.locator('.desc + ul a[href$="essence-of-calculus.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/essence-of-calculus\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('微积分的本质');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` means an inline formula never reached temml
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	// demo 1: the ring sum is short by exactly πR·dr, and it is πR·dr that shrinks
	const rings = page.locator('figure.rings').first();
	await rings.scrollIntoViewIfNeeded();
	const ringLines = rings.locator('.statements');
	await expect(ringLines).toContainText('dr = R ÷ N = 1 ÷ 8 = 0.125');
	await expect(ringLines).toContainText('Σ 2πr·dr（矩形，用内圈周长） = 2.7489');
	await expect(ringLines).toContainText('圆面积 πR² = 3.1416');
	await expect(ringLines).toContainText('πR·dr = 0.3927');

	const ringCount = rings.locator('input[type="range"]').first();
	await ringCount.focus();
	for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowLeft');
	await expect(ringLines).toContainText('dr = R ÷ N = 1 ÷ 3 = 0.3333');
	await expect(ringLines).toContainText('Σ 2πr·dr（矩形，用内圈周长） = 2.0944');

	// trapezoids whose top edge rides the line tile the triangle: the same sum, no shortfall
	await rings.getByRole('button', { name: '精确梯形' }).click();
	await expect(ringLines).toContainText('Σ 梯形面积（上边贴住直线） = 3.1416');
	await expect(ringLines).toContainText('每一条上边就是直线本身');

	// demo 2: dA/dx walks onto f(x) as dx shrinks; a constant curve has no gap at all
	const areaFn = page.locator('figure.areafn').first();
	await areaFn.scrollIntoViewIfNeeded();
	const areaLines = areaFn.locator('.statements');
	await expect(areaLines).toContainText('面积函数 A(x) = x³ ÷ 3，右端点 x = 3 ⇒ A(3) = 9.0000');
	await expect(areaLines).toContainText('dA ÷ dx = 9.0300，与 f(x) = 9 差 0.33%');
	const nudges = areaFn.locator('input[type="range"]').nth(1);
	await nudges.focus();
	await page.keyboard.press('ArrowRight');
	await expect(areaLines).toContainText('dA ÷ dx = 9.0030，与 f(x) = 9 差 0.03%');
	await areaFn.getByRole('button', { name: 'f(t) = 4' }).click();
	await expect(areaLines).toContainText('不偏不倚就是 f(x)');

	// the ring-area quiz (mirrors the Check widget on the original lesson)
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /A πr² · dr/ }).click();
	await expect(quiz.locator('.option.wrong')).toHaveCount(1);
	await quiz.getByRole('button', { name: /C 2πr · dr/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: both two-panel figures and every display formula stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await rings.locator('input[type="range"]').first().focus();
	for (let i = 0; i < 6; i += 1) await page.keyboard.press('ArrowRight');
	await areaFn.getByRole('button', { name: 'f(t) = t²' }).click();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 2: a secant pivots into the tangent, and |x| refuses to cooperate', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	await expect(page).toHaveURL(/\/calculus$/);
	const chapter = page.locator('.desc + ul a[href$="derivative-paradox.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/derivative-paradox\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('导数的悖论');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	// demo 1: the secant's ratio carries a residue; the tangent it approaches does not
	const secant = page.locator('figure.secant').first();
	await secant.scrollIntoViewIfNeeded();
	const lines = secant.locator('.statements');
	await expect(lines).toContainText('s(2) = 8，s(2.01) = 8.120601');
	await expect(lines).toContainText('割线斜率 = Δs ÷ dt = 0.120601 ÷ 0.01 = 12.0601');
	await expect(lines).toContainText('切线斜率（精确）s′(t) = 3t² = 12');
	await expect(lines).toContainText('两者相差 0.0601');

	const nudges = secant.locator('input[type="range"]').nth(1);
	await nudges.focus();
	await page.keyboard.press('ArrowRight');
	await expect(lines).toContainText('割线斜率 = Δs ÷ dt = 0.012006 ÷ 0.001 = 12.0060');
	await expect(lines).toContainText('两者相差 0.0060');

	// a corner never straightens: the two one-sided slopes refuse to meet
	await secant.getByRole('button', { name: '尖角 |x|' }).click();
	await expect(lines).toContainText('左边斜率 -1、右边斜率 1');
	await expect(lines).toContainText('导数不存在');
	await expect(lines).toContainText('永远不会变直');

	// demo 2: the slope of the top band is the height of the bottom one
	const slope = page.locator('figure.slopecurve').first();
	await slope.scrollIntoViewIfNeeded();
	const slopeLines = slope.locator('.statements');
	await expect(slopeLines).toContainText('s(1) = 1.000000，s(1.001) = 1.003003（dt = 0.001）');
	await expect(slopeLines).toContainText('电脑这么量：Δs ÷ dt = 3.003001');
	await expect(slopeLines).toContainText('此刻 s′(1) = 3');

	// the paradox at t = 0: slope 0, yet the car does cover ground after it
	const spot = slope.locator('input[type="range"]').first();
	await spot.focus();
	for (let i = 0; i < 10; i += 1) await page.keyboard.press('ArrowLeft');
	await expect(slopeLines).toContainText('s′(0) = 0');
	await expect(slopeLines).toContainText('确实走了 0.001 m');

	await slope.getByRole('button', { name: '尖角 |x|' }).click();
	await expect(slopeLines).toContainText('左支恒为 -1、右支恒为 1');
	await expect(slopeLines).toContainText('s′(0) 不存在');

	// the tangent-sign quiz (mirrors the Check widget on the original lesson)
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /A 在减速/ }).click();
	await expect(quiz.locator('.option.wrong')).toHaveCount(1);
	await quiz.getByRole('button', { name: /B 在倒退/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: both figures and the expanded-cube display math stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await secant.getByRole('button', { name: '磨圆的尖角' }).click();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 3: the power rule counts slabs, and 1/x trades equal areas', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="power-rule-geometry.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/power-rule-geometry\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('求导公式的几何');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` means an inline formula never reached temml
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	// demo 1: the square's ledger — one first-order term, one junk square, dying fast
	const frame = page.locator('figure.powerrule').first();
	await frame.scrollIntoViewIfNeeded();
	const lines = frame.locator('.statements');
	await expect(lines).toContainText('x = 2，dx = 0.01 ⇒ Δ = (x + dx)² − x² = 0.040100');
	await expect(lines).toContainText('一阶项 2x·dx = 0.040000，破项共 0.000100（占 Δ 的 0.249%）');
	await expect(lines).toContainText('Δ ÷ dx = 4.0100 → 趋近值 2x = 4.0000');
	await expect(frame.locator('.ledger')).toContainText('dx²');

	// x³ is chapter 2's algebra redrawn as three faces — the very same 12.0601 residue
	await frame.getByRole('button', { name: 'x³' }).click();
	await expect(lines).toContainText('一阶项 3x²·dx = 0.120000，破项共 0.000601（占 Δ 的 0.498%）');
	await expect(lines).toContainText('Δ ÷ dx = 12.0601 → 趋近值 3x² = 12.0000');

	const nudges = frame.locator('input[type="range"]').nth(1);
	await nudges.focus();
	await page.keyboard.press('ArrowRight');
	await expect(lines).toContainText('Δ ÷ dx = 12.0300');

	// past the drawable dimensions the picture stops pretending and just counts slabs
	await frame.getByRole('button', { name: 'x⁵' }).click();
	await expect(lines).toContainText('薄片恰好 5 张、每张一样大');
	await frame.getByRole('button', { name: 'x¹' }).click();
	await expect(lines).toContainText('一维没有破项');

	// demo 2: the gained column and the shaved row are one and the same number
	const puddle = page.locator('figure.puddle').first();
	await puddle.scrollIntoViewIfNeeded();
	const puddleLines = puddle.locator('.statements');
	await expect(puddleLines).toContainText('面积锁死在 1：宽 x = 2 ⇒ 高 1 ÷ x = 0.5000');
	await expect(puddleLines).toContainText('高掉到 0.497512，也就是 d(1/x) = −0.002488');
	await expect(puddleLines).toContainText(
		'右边多出来的一竖条 0.004975 ＝ 顶上必须削掉的一横条 0.004975'
	);

	const pw = puddle.locator('input[type="range"]').nth(1);
	await pw.focus();
	for (let i = 0; i < 2; i += 1) await page.keyboard.press('ArrowRight');
	await expect(puddleLines).toContainText('d(1/x) ÷ dx = −0.24988 → 趋近值 −1 ÷ x² = −0.2500');
	await puddle.getByRole('button', { name: 'x = 3' }).click();
	await expect(puddleLines).toContainText('宽 x = 3 ⇒ 高 1 ÷ x = 0.3333');

	// the slab-count quiz (mirrors the Check widget on the original lesson)
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /A 6/ }).click();
	await expect(quiz.locator('.option.wrong')).toHaveCount(1);
	await quiz.getByRole('button', { name: /C 4/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// mobile: the ledger, both figures and the expansion table stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await frame.getByRole('button', { name: 'x⁴' }).click();
	await puddle.getByRole('button', { name: 'x = 1' }).click();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 4: the stride triangle on the unit circle, and a ruler made of degrees', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="trig-derivative-geometry.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/trig-derivative-geometry\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('三角函数的导数');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` means an inline formula never reached temml
	expect(await page.locator('.agent-docs').innerText()).not.toContain('$');

	/** Every <text> must stay inside its own viewBox — the labels of this figure move with θ, so
	 *  one angle that pushes a tag off-canvas is a real bug (it happened at 2π/3). */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>(
				'.sinenudge svg, .waveslopes svg'
			)) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push((text.textContent ?? '').trim());
				}
			}
			return out;
		});

	// demo 1: walk the circle, and read cos off a pair of similar triangles
	const circle = page.locator('figure.sinenudge').first();
	await circle.scrollIntoViewIfNeeded();
	const lines = circle.locator('.statements');
	await expect(lines).toContainText('θ = π/6 = 0.5236 rad ⇒ sin θ = 0.5000，cos θ = 0.8660');
	await expect(lines).toContainText('沿圆周走 dθ = 0.01 ⇒ 高度变化 d(sin θ) = 0.008635');
	await expect(lines).toContainText('d(sin θ) ÷ dθ = 0.8635 → 趋近值 cos θ = 0.8660');
	expect(await spilledLabels()).toEqual([]);

	// a finer stride walks the measured ratio onto cos θ
	const steps = circle.locator('input[type="range"]').nth(1);
	await steps.focus();
	await page.keyboard.press('ArrowRight');
	await expect(lines).toContainText('dθ = 0.005 ⇒ 高度变化 d(sin θ) = 0.004324');
	await expect(lines).toContainText('d(sin θ) ÷ dθ = 0.8648 → 趋近值 cos θ = 0.8660');

	// past π/2 the height falls — the same ratio, now negative, no sign case-work
	await circle.getByRole('button', { name: '2π/3', exact: true }).click();
	await expect(lines).toContainText('sin θ = 0.8660，cos θ = −0.5000');
	await expect(lines).toContainText('沿圆周走 dθ = 0.005 ⇒ 高度变化 d(sin θ) = −0.002511');
	await expect(lines).toContainText('d(sin θ) ÷ dθ = −0.5022 → 趋近值 cos θ = −0.5000');
	await expect(lines).toContainText('此刻 cos θ < 0');

	// the whole circle, sampled: no label may leave its panel
	const angle = circle.locator('input[type="range"]').first();
	for (const value of ['0', '0.79', '1.57', '2.36', '3.14', '3.93', '4.71', '5.5', '6.28']) {
		await angle.fill(value);
		const bad = await spilledLabels();
		expect(bad, `labels spilled at θ = ${value}`).toEqual([]);
	}

	// demo 2: measure a slope everywhere and see what shape comes out
	const waves = page.locator('figure.waveslopes').first();
	await waves.scrollIntoViewIfNeeded();
	const waveLines = waves.locator('.statements');
	await expect(waveLines).toContainText('量到的斜率');
	await expect(waveLines).toContainText('0.8635');
	await expect(waveLines).toContainText('cos θ = 0.8660，−sin θ = −0.5000，sin θ = 0.5000');

	// the cosine overlay and the hand-measured curve are the same ink at this step size
	const near = await waves.evaluate((root) => {
		const svg = root.querySelector('svg')!;
		const y = (sel: string) => {
			const b = (svg.querySelector(sel) as SVGGraphicsElement).getBBox();
			return [b.y, b.y + b.height];
		};
		return { slope: y('path.slope'), ghost: y('path.ghost') };
	});
	expect(Math.abs(near.slope[0] - near.ghost[0])).toBeLessThan(3);
	expect(Math.abs(near.slope[1] - near.ghost[1])).toBeLessThan(3);

	await waves.getByRole('button', { name: '只看测量值' }).click();
	expect(await waves.locator('path.ghost').count()).toBe(0);
	await waves.getByRole('button', { name: '对照 −sin θ' }).click();
	expect(await waves.locator('path.ghost').count()).toBe(1);

	// at the trough of the descent the tangent is as steep downward as it gets
	await waves.getByRole('button', { name: 'π', exact: true }).click();
	await expect(waveLines).toContainText('−1.0000');

	// degrees: same shape, one number shorter everywhere — the stride is no longer dθ of arc
	await waves.getByRole('button', { name: 'π/6' }).click();
	await waves.getByRole('button', { name: '按度量' }).click();
	await expect(waveLines).toContainText('θ = 30°');
	await expect(waveLines).toContainText('0.0151');
	await expect(waveLines).toContainText('(π/180)·cos θ');
	await expect(waveLines).toContainText('矮了 1 ÷ (π/180) = 57.29578 倍');
	expect(await spilledLabels()).toEqual([]);
	await waves.getByRole('button', { name: '按弧度量' }).click();

	// the identity quiz (mirrors the Check widget on the original lesson)
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /A 圆心角/ }).click();
	await expect(quiz.locator('.option.wrong')).toHaveCount(1);
	await quiz.getByRole('button', { name: /B 沿半径/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// the footnote quiz, whose whole point is the ruler
	const last = page.locator('.quiz').last();
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /A cos θ/ }).click();
	await expect(last.locator('.option.wrong')).toHaveCount(1);
	await last.getByRole('button', { name: /B .{0,2}π\/180/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: both figures, the ruler table and the term table stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await circle.getByRole('button', { name: 'π/4' }).click();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 5: a product is a rectangle with two moving sides, a chain is one nudge travelling', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="product-and-chain-rules.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/product-and-chain-rules\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('乘法法则与链式法则');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` means an inline formula never reached temml (props are not markdown either)
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');

	/** Both figures carry labels that move with x and dx, so no <text> may leave its viewBox. */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>(
				'.productrect svg, .chainlines svg'
			)) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push((text.textContent ?? '').trim());
				}
			}
			return out;
		});

	// demo 1: the rectangle splits into two bands plus a corner — an identity, not an approximation
	const rect = page.locator('figure.productrect').first();
	await rect.scrollIntoViewIfNeeded();
	const lines = rect.locator('.statements');
	await expect(lines).toContainText(
		'左边 g = sin x = 0.8415（导数 cos x = 0.5403）｜右边 h = x² = 1.0000（导数 2x = 2.0000）'
	);
	await expect(lines).toContainText(
		'推一下 dx = 0.01：顶上那条 0.016914 ＋ 右边那条 0.005361 ＋ 那个角 0.00010775 ＝ Δ = 0.022382'
	);
	await expect(lines).toContainText(
		'Δ ÷ dx = 2.2382 → 趋近值 g·h′ + h·g′ = 2.2232（也就是「x² sin x」的导数）'
	);
	const ledger = rect.locator('.ledger');
	await expect(ledger).toContainText('左 d 右（高在长）· sin x × d(x²) = 0.016914');
	await expect(ledger).toContainText('三块相加 ＝ 真实变化 Δ = 0.022382');
	expect(await spilledLabels()).toEqual([]);

	// shrinking dx buys accuracy: the corner's share of Δ collapses, the ratio walks onto the limit
	const junkShare = async () => {
		const text = await ledger.innerText();
		return Number(/占 Δ 的 ([\d.]+)%/.exec(text)?.[1] ?? Number.NaN);
	};
	const coarse = await junkShare();
	const steps = rect.locator('input[type="range"]').nth(1);
	await steps.focus();
	await page.keyboard.press('ArrowRight');
	await expect(lines).toContainText('dx = 0.005：顶上那条 0.008436');
	expect(await junkShare()).toBeLessThan(coarse);

	// x · x² must reproduce chapter 3's cube, down to the last residue digit — same dx, same residue
	await steps.fill('5'); // back to dx = 0.01, chapter 3's step
	await rect.getByRole('button', { name: 'x · x²', exact: true }).click();
	await expect(lines).toContainText('Δ ÷ dx = 12.0601 → 趋近值 g·h′ + h·g′ = 12.0000');

	// sin · sin is chapter 4's exercise: the two bands are equal, and their sum is 1
	await rect.getByRole('button', { name: 'sin x · sin x', exact: true }).click();
	await expect(lines).toContainText('顶上那条 0.004975 ＋ 右边那条 0.004975');
	await expect(lines).toContainText('Δ ÷ dx = 0.9999 → 趋近值 g·h′ + h·g′ = 1.0000');

	// a constant side does not move, so one band and the corner are exactly zero
	await rect.getByRole('button', { name: '2 · sin x', exact: true }).click();
	await expect(lines).toContainText('右边那条 0.000000 ＋ 那个角 0.00000000');
	await expect(lines).toContainText('趋近值 g·h′ + h·g′ = 1.0806');

	// demo 2: one nudge, three number lines, two sensitivities that cancel dh
	const chain = page.locator('figure.chainlines').first();
	await chain.scrollIntoViewIfNeeded();
	const chainLines = chain.locator('.statements');
	await expect(chainLines).toContainText(
		'x = 1.000 推到 1.010 ⇒ 中间那条数轴从 1.0000 动到 1.0201'
	);
	await expect(chainLines).toContainText('敏感度₁ = Δh ÷ dx = 2.0100 → 趋近值 2x = 2.0000');
	await expect(chainLines).toContainText('敏感度₂ = Δf ÷ Δh = 0.5318 → 趋近值 0.5403');
	await expect(chainLines).toContainText(
		'整条链 Δf ÷ dx = 1.0689 ＝ 2.0100 × 0.5318 → 趋近值 1.0806'
	);

	// the ring is 「multiply the two sensitivities」; it lands on the measured bar exactly,
	// because Δh appears once upstairs and once downstairs — cancellation, not coincidence
	const landed = await chain.evaluate((root) => {
		const bars = root.querySelectorAll<SVGLineElement>('line.bar');
		const ring = root.querySelector<SVGCircleElement>('circle.ring');
		const last = bars[bars.length - 1];
		return { ring: Number(ring?.getAttribute('cx')), end: Number(last?.getAttribute('x2')) };
	});
	expect(landed.end).toBeGreaterThan(0);
	expect(Math.abs(landed.ring - landed.end)).toBeLessThan(0.51);

	// swap the order and the answer swaps with it — this is chapter 4's exercise, now explained
	await chain.getByRole('button', { name: '(sin x)²' }).click();
	await expect(chainLines).toContainText('敏感度₁ = Δh ÷ dx = 0.7036 → 趋近值 cos x = 0.7071');
	await expect(chainLines).toContainText('敏感度₂ = Δf ÷ Δh = 1.4212 → 趋近值 1.4142');
	await expect(chainLines).toContainText(
		'整条链 Δf ÷ dx = 0.9999 ＝ 0.7036 × 1.4212 → 趋近值 1.0000'
	);

	// the sweep both figures fear least: every pair, every slider extreme
	const rectX = rect.locator('input[type="range"]').first();
	for (const pair of ['sin x · x²', 'x · x²', 'sin x · sin x', '2 · sin x']) {
		await rect.getByRole('button', { name: pair, exact: true }).click();
		for (const value of ['0.3', '1', '2.6']) {
			await rectX.fill(value);
			for (const step of ['0', '3', '6']) {
				await steps.fill(step);
				const bad = await spilledLabels();
				expect(bad, `product labels spilled for ${pair} at x = ${value}`).toEqual([]);
			}
		}
	}
	const chainX = chain.locator('input[type="range"]').first();
	for (const pair of ['sin(x²)', '(sin x)²']) {
		await chain.getByRole('button', { name: pair }).click();
		for (const value of ['-1.5', '0', '2.4']) {
			await chainX.fill(value);
			for (const step of ['0', '3', '6']) {
				await chain.locator('input[type="range"]').nth(1).fill(step);
				const bad = await spilledLabels();
				expect(bad, `chain labels spilled for ${pair} at x = ${value}`).toEqual([]);
			}
		}
	}

	// sum rule quiz: the sign of cos′ is the trap
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /B 4x³ \+ sin x/ }).click();
	await expect(quiz.locator('.option.wrong')).toHaveCount(1);
	await quiz.getByRole('button', { name: /A 4x³ − sin x/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// inside-out quiz: the middle line computes first, and hands its answer to the outer one
	const middle = page.locator('.quiz').nth(1);
	await middle.scrollIntoViewIfNeeded();
	await middle.getByRole('button', { name: /A sin 2/ }).click();
	await expect(middle.locator('.option.wrong')).toHaveCount(1);
	await middle.getByRole('button', { name: /B sin 4/ }).click();
	await expect(middle.getByText('对了。')).toBeVisible();

	// last quiz: forgetting the shrinking band is exactly the 15 answer
	const last = page.locator('.quiz').last();
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /B 15/ }).click();
	await expect(last.locator('.option.wrong')).toHaveCount(1);
	await last.getByRole('button', { name: /A 11/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: both panels, the ledger and the term tables stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await rect.getByRole('button', { name: 'x · x²', exact: true }).click();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 6: the constant does not care where you look, and one base makes it 1', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="eulers-number.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/eulers-number\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('费解的常数 e');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml (props are not markdown either)
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');

	/** Both figures relabel themselves as the base, moment and step move, so no <text> may leave
	 *  its viewBox — this caught a title clipped by the CJK ascent and a label under the ln curve. */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.expnudge svg, .findeuler svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push((text.textContent ?? '').trim());
				}
			}
			return out;
		});

	// demo 1: the nudge factors into 当前高度 × a constant that has no t left in it
	const nudge = page.locator('figure.expnudge').first();
	await nudge.scrollIntoViewIfNeeded();
	const lines = nudge.locator('.statements');
	await expect(lines).toContainText(
		'a = 2.0000，t = 1.000，dt = 0.01 ⇒ 高度 a^t = 2.000000，推一下 Δ = 0.013911'
	);
	await expect(lines).toContainText(
		'Δ = 高度 × (a^dt − 1) = 2.000000 × 0.00695555 = 0.013911 —— 恒等式'
	);
	await expect(lines).toContainText('Δ ÷ dt = 1.3911（量到的斜率）→ 趋近值 a^t · ln a = 1.3863');
	await expect(lines).toContainText(
		'括号里那一坨 (a^dt − 1) ÷ dt = 0.695555 → 极限 ln a = 0.693147'
	);

	// five moments, one number: the bars are equal because t pulled all the way out
	const spread = await nudge.evaluate((root) => {
		const bars = [...root.querySelectorAll<SVGRectElement>('rect.bar')];
		const hs = bars.map((r) => r.getBBox().height);
		return { n: hs.length, max: Math.max(...hs) - Math.min(...hs) };
	});
	expect(spread.n).toBe(5);
	expect(spread.max).toBeLessThan(0.01);

	// a finer nudge walks the measured constant down onto ln 2
	const steps = nudge.locator('input[type="range"]').nth(1);
	await steps.focus();
	await page.keyboard.press('ArrowRight');
	await expect(lines).toContainText('(a^dt − 1) ÷ dt = 0.694350 → 极限 ln a = 0.693147');

	// base e is the one whose constant is 1, and the demo says so — at the opening step size again
	await steps.fill('5'); // back to dt = 0.01, the step the article quotes
	await nudge.getByRole('button', { name: 'e^t', exact: true }).click();
	await expect(lines).toContainText('(a^dt − 1) ÷ dt = 1.005017 → 极限 ln a = 1.000000');
	await expect(lines).toContainText('这正是 e 的定义：常数是 1');

	// base 8 is the log-arithmetic showcase: three times ln 2, blurred only by first-order error
	await nudge.getByRole('button', { name: '8^t', exact: true }).click();
	await expect(lines).toContainText('→ 极限 ln a = 2.079442');

	// demo 2: scan the base until its constant is exactly 1
	const find = page.locator('figure.findeuler').first();
	await find.scrollIntoViewIfNeeded();
	const hunt = find.locator('.statements');
	await expect(hunt).toContainText(
		'底数 a = 3.0000：量到的常数 (a^dt − 1) ÷ dt = 1.104669（dt = 0.01）→ 极限 ln a = 1.098612'
	);
	await expect(hunt).toContainText('此刻 |ln a − 1| = 0.098612');
	await expect(hunt).toContainText('一直拖到常数为 1：那个位置就是 e');
	await expect(hunt).toContainText('换底只是水平缩放：a^t = e^(1.098612·t) ⇒ (a^t)′ = ln a · a^t');
	await expect(hunt).toContainText('长到 2 要 ln 2 ÷ ln a = 0.630930');

	// rewriting base 3 as e^(ln 3 · t) is not an approximation: the two curves are the same points,
	// so their path data agrees exactly once coordinates are rounded to hundredths
	const paths = await find.evaluate((root) => {
		const svg = root.querySelectorAll<SVGSVGElement>('svg')[0];
		const d = (sel: string) => svg.querySelector(sel)?.getAttribute('d') ?? '';
		return { solid: d('path.curve'), twin: d('path.twin') };
	});
	expect(paths.solid.length).toBeGreaterThan(100);
	expect(paths.solid).toBe(paths.twin);

	// parked on e: the gap closes, and the figure says so in the good tone
	await find.getByRole('button', { name: 'e^t', exact: true }).click();
	await expect(hunt).toContainText('此刻 |ln a − 1| = 0.000000');
	await expect(hunt).toContainText('你正站在 e = 2.718281828… 上');

	// base 2 needs exactly one unit of time to double — the definition, read back off the figure
	await find.getByRole('button', { name: '2^t', exact: true }).click();
	await expect(hunt).toContainText('长到 2 要 ln 2 ÷ ln a = 1.000000');

	// the sweep both figures must survive: every base, every moment, every step size
	const moments = nudge.locator('input[type="range"]').first();
	for (const name of ['2^t', '3^t', 'e^t', '8^t', '10^t']) {
		await nudge.getByRole('button', { name, exact: true }).click();
		for (const value of ['-2', '-0.5', '1.5', '3']) {
			await moments.fill(value);
			for (const step of ['0', '3', '6']) {
				await steps.fill(step);
				const bad = await spilledLabels();
				expect(bad, `nudge labels spilled for ${name} at t = ${value}`).toEqual([]);
			}
		}
	}
	const baseSlider = find.locator('input[type="range"]').first();
	const findSteps = find.locator('input[type="range"]').nth(1);
	for (const value of ['1.05', '1.2', '2', '2.718281828', '4', '7', '10.5']) {
		await baseSlider.fill(value);
		for (const step of ['0', '3', '6']) {
			await findSteps.fill(step);
			const bad = await spilledLabels();
			expect(bad, `hunt labels spilled at base ${value}`).toEqual([]);
		}
	}

	// the direction quiz: a whole day's average is not the derivative
	const quiz = page.locator('.quiz').first();
	await quiz.scrollIntoViewIfNeeded();
	await quiz.getByRole('button', { name: /C 正好等于高度/ }).click();
	await expect(quiz.locator('.option.wrong')).toHaveCount(1);
	await quiz.getByRole('button', { name: /A 斜率小于高度/ }).click();
	await expect(quiz.getByText('对了。')).toBeVisible();

	// exponential vs power: the two rules people mix up (chapter 3 versus this chapter)
	const middle = page.locator('.quiz').nth(1);
	await middle.scrollIntoViewIfNeeded();
	await middle.getByRole('button', { name: /A t · 3/ }).click();
	await expect(middle.locator('.option.wrong')).toHaveCount(1);
	await middle.getByRole('button', { name: /B .{0,3}ln 3/ }).click();
	await expect(middle.getByText('对了。')).toBeVisible();

	// the log-arithmetic quiz: cubing the base triples its constant
	const last = page.locator('.quiz').last();
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /D 正好等于 3/ }).click();
	await expect(last.locator('.option.wrong')).toHaveCount(1);
	await last.getByRole('button', { name: /C 2\.0794/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: both panels, the two tables and the answer block stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await find.getByRole('button', { name: '10^t', exact: true }).click();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 7: a level set, and one step both sides of an equation must survive', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="implicit-differentiation.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/implicit-differentiation\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('隐函数求导');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml (props are not markdown either)
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');

	/** Both figures relabel themselves as the standing point, direction and step move, so no <text>
	 *  may leave its viewBox — the same guard that caught figure 6's clipped CJK title. */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.levelset svg, .bothsides svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push((text.textContent ?? '').trim());
				}
			}
			return out;
		});

	const setRange = (label: string, value: string) =>
		page.locator(`input[aria-label="${label}"]`).evaluate((el: HTMLInputElement, v: string) => {
			el.value = v;
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);

	// demo 1: the level set — a step has a direction now, and only one direction keeps S still
	const terrain = page.locator('figure.levelset');
	await terrain.scrollIntoViewIfNeeded();
	const lines = terrain.locator('.statements li');
	await expect(lines).toHaveCount(4);
	await expect(lines.nth(0)).toContainText('站在 (3.0000, 4.0000)');
	await expect(lines.nth(1)).toContainText('(dx, dy) = (0.6000, 0.0000)');
	await expect(lines.nth(1)).toContainText('= +3.600000');
	await expect(lines.nth(2)).toContainText('ΔS = +3.960000');
	await expect(lines.nth(2)).toContainText('+0.360000 = dx² + dy²');
	await expect(lines.nth(3)).toContainText('dy ÷ dx = −0.7500');

	// the payoff: turn onto the tangent and the linear part is exactly zero…
	await terrain.getByRole('button', { name: '沿切线走' }).click();
	await expect(lines.nth(1)).toContainText('(dx, dy) = (0.4800, −0.3600)');
	await expect(lines.nth(1)).toContainText('= +0.000000');
	await expect(terrain.getByText('线性部分是 0')).toBeVisible();
	// …while the real S still climbed by exactly the square of the step
	await expect(lines.nth(2)).toContainText('ΔS = +0.360000');

	// the opposite direction — straight out along the radius — changes it the most: 2x·dx + 2y·dy
	// with (dx, dy) = 0.6 · (0.6, 0.8) is 2·3·0.36 + 2·4·0.48
	await terrain.getByRole('button', { name: '沿半径向外' }).click();
	await expect(terrain.locator('.line').first()).toContainText('= +6.000000');

	for (const at of ['-4.9', '-3', '0', '1', '2.4', '4.9']) {
		await setRange('在圆上的位置', at);
		for (const phi of ['-3.14', '-1.57', '-0.4', '0', '0.8', '2.4'])
			await setRange('推这一步的方向', phi);
		for (const len of ['0.05', '0.6', '1.6']) await setRange('推这一步的长度', len);
		const bad = await spilledLabels();
		expect(bad, `terrain labels at x = ${at}`).toEqual([]);
	}

	// demo 2: push both sides and make their changes match
	await terrain.getByRole('button', { name: '回到 (3, 4)' }).click();
	const sides = page.locator('figure.bothsides');
	await sides.scrollIntoViewIfNeeded();
	const rows = sides.locator('.statements li');
	await expect(rows).toHaveCount(5);
	await expect(rows.nth(0)).toContainText('此刻 x = 3.0000 ⇒ y = 4.0000');
	await expect(rows.nth(1)).toContainText('左边动了 +0.000625');
	await expect(rows.nth(2)).toContainText('= −0.750000');
	// the drawn branch's own derivative, measured separately, agrees to six places
	await expect(rows.nth(3)).toContainText('自己求导得 −0.750000');
	// and the gap between tangent and curve is second order: 7.8e−5 at dx = 0.02
	await expect(rows.nth(4)).toContainText('−0.015000');
	await expect(rows.nth(4)).toContainText('−0.015078');

	// e^y = x is y = ln x: the recipe returns 1/x without ever being told which function it is
	await sides.getByRole('button', { name: 'e^y = x', exact: true }).click();
	await expect(rows.nth(0)).toContainText('y = 0.6931');
	await expect(rows.nth(2)).toContainText('= 0.500000，也就是 1 ÷ e^y = 1 ÷ x');

	// the source's exercise: the hyperbola at (1, √2) has slope exactly 1 ÷ √2
	await sides.getByRole('button', { name: 'y² − x² = 1', exact: true }).click();
	await expect(rows.nth(0)).toContainText('y = 1.4142');
	await expect(rows.nth(2)).toContainText('= 0.707107');

	// chapter 5's product rule is still in the room: sin(x)·y² differentiates as a product
	await sides.getByRole('button', { name: 'sin(x) · y² = x', exact: true }).click();
	await expect(rows.nth(1)).toContainText('dx·cos(x)·y² − 1');
	await expect(rows.nth(2)).toContainText('= 0.710137');

	// a curve has an end; near it there is no room for the whole step, and the figure says so
	// (the first version walked off the circle and handed the SVG a NaN)
	await setRange('曲线上的位置 x', '2.75');
	await setRange('推一步的大小 dx', '0');
	await expect(sides.locator('.slider').nth(1)).toContainText('曲线到头');
	const off = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.bothsides [d], .bothsides line'
		)) {
			for (const name of ['x1', 'y1', 'x2', 'y2']) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
			if ((el.getAttribute('d') ?? '').includes('NaN')) bad++;
		}
		return bad;
	});
	expect(off).toBe(0);

	for (const id of ['x² + y² = 25', 'sin(x) · y² = x', 'y² − x² = 1', 'e^y = x']) {
		await sides.getByRole('button', { name: id, exact: true }).click();
		const min = await sides.locator('input[aria-label="曲线上的位置 x"]').getAttribute('min');
		const max = await sides.locator('input[aria-label="曲线上的位置 x"]').getAttribute('max');
		for (let k = 0; k <= 8; k++) {
			const at = Number(min) + ((Number(max) - Number(min)) * k) / 8;
			await setRange('曲线上的位置 x', at.toFixed(3));
			for (const dx of ['0', '3', '6']) await setRange('推一步的大小 dx', dx);
			const bad = await spilledLabels();
			expect(bad, `${id} labels at x = ${at.toFixed(2)}`).toEqual([]);
		}
	}

	// quizzes: a circle is not a function; y² needs the chain rule; y³ + y solves in one line
	const first = page.locator('.quiz').first();
	await first.scrollIntoViewIfNeeded();
	await first.getByRole('button', { name: /A 抛物线/ }).click();
	await expect(first.getByText('对了。')).toHaveCount(0);
	await first.getByRole('button', { name: /B 圆 x² \+ y² = 25/ }).click();
	await expect(first.getByText('对了。')).toBeVisible();

	const second = page.locator('.quiz').nth(1);
	await second.scrollIntoViewIfNeeded();
	await second.getByRole('button', { name: /^A 2x/ }).click();
	// a wrong pick only marks itself — the reader is meant to try again, not to be told the answer
	await expect(second.locator('.option.wrong')).toHaveCount(1);
	await second.getByRole('button', { name: /^B 2x \+ 2y/ }).click();
	await expect(second.getByText('对了。')).toBeVisible();

	const last = page.locator('.quiz').nth(2);
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /A 3y² \+ 1/ }).click();
	await last.getByRole('button', { name: /B 1 ÷ \(3y² \+ 1\)/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: both panels, three tables and the answer block stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await sides.getByRole('button', { name: 'x² + y² = 25', exact: true }).click();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 8: the derivative is the height of a hole, ε–δ is a game you always win', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="limits-and-continuity.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/limits-and-continuity\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('极限');
	await expect(page.locator('math').first()).toBeVisible();
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml (props are not markdown either)
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');

	/** Both figures relabel themselves as the nudge, the tolerance and the window move, so no <text>
	 *  may leave its viewBox (the guard that already caught figure 6's clipped CJK title). */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.diffquot svg, .epsdel svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (label: string, value: string, root?: ReturnType<typeof page.locator>) =>
		(root ?? page)
			.locator(`input[aria-label="${label}"]`)
			.evaluate((el: HTMLInputElement, v: string) => {
				el.value = v;
				el.dispatchEvent(new Event('input', { bubbles: true }));
			}, value);

	// demo 1: the difference quotient is a function of h, so the limit is a hole you can point at
	const cube = page.locator('figure.diffquot').first();
	await cube.scrollIntoViewIfNeeded();
	const lines = cube.locator('.statements li');
	await expect(lines).toHaveCount(4);
	await expect(lines.nth(0)).toContainText('g(h) = [ f(2 + h) − f(2) ] ÷ h');
	// chapter 3's binomial expansion is literally this curve, minus the one input h = 0
	await expect(lines.nth(1)).toContainText('g(h) = 12 + 6h + h²');
	await expect(lines.nth(2)).toContainText('差商离 12.0000 只剩 3.250000');
	const readout = cube.locator('.readout');
	await expect(readout).toContainText('此刻 h = 0.5000 ⇒ 差商 = 15.250000');
	// both columns squeeze toward 12 without ever landing on it
	await expect(readout).toContainText('+0.010 12.060100 −0.010 11.940100');
	await expect(cube.locator('svg')).toHaveAttribute(
		'aria-label',
		/h = 0 处是个洞，两边都朝 12\.0000 靠/
	);

	// the same |h| pushed from the left, one notch finer: 12 − 0.0599 (and never 12 itself)
	await cube.getByRole('button', { name: '从左边推' }).click();
	await setRange('那一推的大小', '7', cube);
	await expect(lines.nth(2)).toContainText('h 一路缩到 0.010，差商离 12.0000 只剩 0.059900');

	// e^x at 0 measures chapter 6's constant: the hole sits at 1, and one push of 0.01 — still from
	// the left, where we left it — reads 0.995017; pushing the same size right reads 1.005017
	await cube.getByRole('button', { name: 'e^x @ 0', exact: true }).click();
	await expect(readout).toContainText('此刻 h = −0.0100 ⇒ 差商 = 0.995017');
	await expect(lines.nth(1)).toContainText('右边给 1.005017、左边给 0.995017');
	await cube.getByRole('button', { name: '从右边推' }).click();
	await expect(readout).toContainText('此刻 h = 0.0100 ⇒ 差商 = 1.005017');

	// the second instance is chapter 2's corner: two ledges, so there is no height to name
	const corner = page.locator('figure.diffquot').nth(1);
	await corner.scrollIntoViewIfNeeded();
	await expect(corner.locator('.statements li').nth(1)).toContainText(
		'右边给 1.000000、左边给 −1.000000'
	);
	await expect(corner.locator('.statements li').nth(2)).toContainText(
		'h = +0.005 给 +1、h = −0.005 给 −1'
	);
	await expect(corner.locator('svg')).toHaveAttribute('aria-label', /左右两边停在不同高度/);

	for (const fig of [cube, corner]) {
		for (const preset of ['x³ @ 2', 'e^x @ 0', 'sin x @ 0', '|x| @ 0']) {
			await fig.getByRole('button', { name: preset, exact: true }).click();
			for (const mag of ['0', '4', '9']) await setRange('那一推的大小', mag, fig);
			await fig.getByRole('button', { name: '从左边推' }).click();
			for (const mag of ['1', '6']) await setRange('那一推的大小', mag, fig);
			const bad = await spilledLabels();
			expect(bad, `difference-quotient labels at ${preset}`).toEqual([]);
		}
	}

	// demo 2: ε is the opponent's tolerance, δ is ours — winning means every output lands inside
	const game = page.locator('figure.epsdel');
	await game.scrollIntoViewIfNeeded();
	const rows = game.locator('.statements li');
	await expect(rows).toHaveCount(4);
	await expect(rows.nth(0)).toContainText('输出离 12.0000 不超过 ε = 0.5000');
	await expect(rows.nth(1)).toContainText(
		'|h| ≤ 0.5000，输出真的只横跨 9.250000 … 15.250000，宽 6.000000'
	);
	// the closed form √(9+ε) − 3 says the widest window that survives ε = 0.5 is 0.08221
	await expect(rows.nth(2)).toContainText('|h| ≤ 0.08221 守得住');

	// the article's own quiz, checked in the figure: at ε = 0.007 the window |h| < 0.002 leaks and
	// |h| < 0.001 wins — so "0.001" is a real answer, not one rounded up to the edge
	await setRange('对方要求的带宽 epsilon', '6', game);
	await setRange('我方选的窗口 delta', '8', game);
	await expect(game.locator('.verdict')).toContainText('溢出 0.005004，而带子只有 ±0.0070');
	await expect(rows.nth(2)).toContainText('|h| ≤ 0.001166 守得住');
	await setRange('我方选的窗口 delta', '9', game);
	await expect(game.locator('.verdict')).toContainText('这一轮守住了');

	// a jump cannot be narrowed at all: the spread stays exactly 1 however small the window gets
	const outputWidth = async () => {
		const line = await rows.nth(1).innerText();
		return Number(line.slice(line.lastIndexOf('宽') + 1).trim());
	};
	await game.getByRole('button', { name: '1.5 + 0.5·(h ÷ |h|)', exact: true }).click();
	await expect(rows.nth(2)).toContainText('这一局无解');
	await expect(game.locator('.hint').first()).toContainText('找不到任何能守住的 δ');
	const frozen: number[] = [];
	for (const d of ['0', '5', '11']) {
		await setRange('我方选的窗口 delta', d, game);
		frozen.push(await outputWidth());
	}
	expect(frozen).toEqual([1, 1, 1]);

	// h·sin(1/h) oscillates just as hard but stays winnable: its spread shrinks with the window
	await game.getByRole('button', { name: 'h · sin(1 ÷ h)', exact: true }).click();
	await setRange('对方要求的带宽 epsilon', '0', game);
	const squeezed: number[] = [];
	for (const d of ['2', '6', '10']) {
		await setRange('我方选的窗口 delta', d, game);
		squeezed.push(await outputWidth());
	}
	expect(squeezed[0]).toBeGreaterThan(squeezed[1]);
	expect(squeezed[1]).toBeGreaterThan(squeezed[2]);
	await expect(game.locator('.verdict')).toContainText('这一轮守住了');

	// no figure may hand the SVG a NaN while the window slides under a floating-point floor
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>('.epsdel svg *')) {
			for (const name of ['x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'd']) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of ['((2+h)³ − 8) ÷ h', '1.5 + 0.5·(h ÷ |h|)', 'sin(1 ÷ h)', 'h · sin(1 ÷ h)']) {
		await game.getByRole('button', { name: fn, exact: true }).click();
		for (const eps of ['0', '4', '8']) await setRange('对方要求的带宽 epsilon', eps, game);
		for (const d of ['0', '6', '11']) await setRange('我方选的窗口 delta', d, game);
		const bad = await spilledLabels();
		expect(bad, `epsilon-delta labels at ${fn}`).toEqual([]);
	}

	// quizzes: h = 0 is undefined; a smaller h can be worse on paper; δ has to fit inside the closed form
	const first = page.locator('.quiz').first();
	await first.scrollIntoViewIfNeeded();
	await first.getByRole('button', { name: /A 12，因为两边都朝/ }).click();
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	await expect(first.locator('.option.wrong')).toHaveCount(1);
	await first.getByRole('button', { name: /B 没有定义/ }).click();
	await expect(first.getByText('对了。')).toBeVisible();

	const second = page.locator('.quiz').nth(1);
	await second.scrollIntoViewIfNeeded();
	await second.getByRole('button', { name: /A h = 1e-12/ }).click();
	await second.getByRole('button', { name: /B h = 1e-4/ }).click();
	await expect(second.getByText('对了。')).toBeVisible();

	const last = page.locator('.quiz').nth(2);
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /A \|h\| < 0\.5/ }).click();
	await expect(last.getByText('对了。')).toHaveCount(0);
	await last.getByRole('button', { name: /C \|h\| < 0\.001/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: two figures, four tables and the answer block all stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await cube.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 9: a limit is a width curve that falls to zero, and edges are asymmetric', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="epsilon-delta-limits.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/epsilon-delta-limits\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('（ε, δ）语言');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml (props are not markdown either)
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');

	/** Both figures relabel themselves as the window and the tolerance move, so no <text> may leave
	 *  its viewBox — the guard that already caught figure 6's clipped CJK title. */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.rangeplot svg, .squeeze svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (label: string, value: string, root?: ReturnType<typeof page.locator>) =>
		(root ?? page)
			.locator(`input[aria-label="${label}"]`)
			.evaluate((el: HTMLInputElement, v: string) => {
				el.value = v;
				el.dispatchEvent(new Event('input', { bubbles: true }));
			}, value);

	// demo 1: how wide the outputs spread is one number, and it can be plotted against δ
	const widths = page.locator('figure.rangeplot');
	await widths.scrollIntoViewIfNeeded();
	const lines = widths.locator('.statements li');
	await expect(lines).toHaveCount(4);
	// W = 12δ exactly for the hole quotient: half the window, half the spread
	await expect(lines.nth(1)).toContainText('δ = 0.0500 时 W = 0.600000');
	const readout = widths.locator('.readout');
	await expect(readout).toContainText('输出横跨 11.702500 … 12.302500');
	await expect(readout).toContainText('宽度变成原来的 2.000×');
	// the veto needs no guessed limit, and inverts to exactly ε ÷ 6 here (W ≤ 2ε ⇒ 12δ ≤ 2ε)
	await expect(lines.nth(2)).toContainText('对方要 2ε = 0.4000：把窗口收到 δ ≈ 0.033333');
	await expect(lines.nth(3)).toContainText('这条判据里没有出现 L');

	// the jump: halving the window changes nothing, so no band can ever hold it
	await widths.getByRole('button', { name: '1.5 + 0.5·(x ÷ |x|)', exact: true }).click();
	await expect(lines.nth(1)).toContainText('W(δ) ≡ 1');
	await expect(readout).toContainText('宽度变成原来的 1.000×');
	await setRange('对方要求的容差 epsilon', '4', widths);
	await expect(lines.nth(2)).toContainText('在任何窗口里都不肯低于它');

	// 1 ÷ x + x spreads the other way: a narrower window is a wider spread
	await widths.getByRole('button', { name: '1 ÷ x + x', exact: true }).click();
	await expect(lines.nth(1)).toContainText('光端点就张开 2 ÷ δ + 2δ');
	await setRange('窗口的一半 delta', '4', widths);
	await expect(readout).toContainText('宽度变成原来的 0.500×');

	// the second fillable hole, from the source's own exercise: limit one third
	await widths.getByRole('button', { name: '(x − 1) ÷ (x³ − 1)', exact: true }).click();
	await expect(lines.nth(1)).toContainText('W(δ) ≈ (2 ÷ 3)δ');
	await setRange('窗口的一半 delta', '4', widths);
	await expect(readout).toContainText('宽度变成原来的 2.000×');

	for (const fn of ['((2+x)³ − 8) ÷ x', '1.5 + 0.5·(x ÷ |x|)', '1 ÷ x + x', '(x − 1) ÷ (x³ − 1)']) {
		await widths.getByRole('button', { name: fn, exact: true }).click();
		for (const d of ['0', '4', '9']) await setRange('窗口的一半 delta', d, widths);
		for (const e of ['0', '3', '6']) await setRange('对方要求的容差 epsilon', e, widths);
		const bad = await spilledLabels();
		expect(bad, `width-curve labels at ${fn}`).toEqual([]);
	}

	// demo 2: the textbook rectangle, honest about a symmetric window giving an asymmetric interval
	const rect = page.locator('figure.squeeze');
	await rect.scrollIntoViewIfNeeded();
	const rows = rect.locator('.statements li');
	await expect(rows).toHaveCount(4);
	await expect(rows.nth(0)).toContainText('|x − 0| ≤ 0.0200，其中 0 本身不算');
	await expect(rows.nth(1)).toContainText('11.880400 … 12.120400，宽 W = 0.240000');
	// the two edges are 6δ + δ² and 6δ − δ² apart from the mid-line: never equal
	await expect(rows.nth(2)).toContainText('+0.120400 与 −0.119600：较远那条还在带子外');
	// and the widest band-winning window is exactly chapter 8's closed form √(9+ε) − 3 at ε = 0.1
	await expect(rect.locator('.readout')).toContainText('最宽能赢的是 δ ≈ 0.016621');
	const labels = await rect
		.locator('svg text')
		.evaluateAll((els) => els.map((el) => el.textContent));
	expect(labels).toContain('上沿离中线 +0.120400');
	expect(labels).toContain('下沿离中线 −0.119600');

	// filling the hole changes nothing: that is what 0 < |x − a| buys
	const windowLine = await rows.nth(1).innerText();
	await rect.getByRole('button', { name: /定义 f\(0\) = 500/ }).click();
	await expect(rows.nth(1)).toHaveText(windowLine);
	await expect(rect.locator('.hint').last()).toContainText('它从不看那一点');
	await rect.getByRole('button', { name: /重新拿掉/ }).click();

	// the other hole leans the opposite way (the curve descends, so the left edge is the high one)
	await rect.getByRole('button', { name: '(x − 1) ÷ (x³ − 1)', exact: true }).click();
	await setRange('窗口的一半 delta', '4', rect);
	await expect(rows.nth(2)).toContainText('+0.006756 与 −0.006579：都进了 ±0.1000 的带子');

	// the jump keeps its width whatever the window is
	await rect.getByRole('button', { name: '1.5 + 0.5·(x ÷ |x|)', exact: true }).click();
	for (const d of ['0', '4', '8']) {
		await setRange('窗口的一半 delta', d, rect);
		await expect(rows.nth(1)).toContainText('宽 W = 1.000000');
	}

	// no figure may hand the SVG a NaN while sliders slide past comfortable settings
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.rangeplot svg *, .squeeze svg *'
		)) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of ['((2+x)³ − 8) ÷ x', '1.5 + 0.5·(x ÷ |x|)', '(x − 1) ÷ (x³ − 1)']) {
		await rect.getByRole('button', { name: fn, exact: true }).click();
		for (const d of ['0', '4', '8']) await setRange('窗口的一半 delta', d, rect);
		for (const e of ['0', '3', '6']) await setRange('带子的半径 epsilon', e, rect);
		await rect.getByRole('button', { name: /定义|拿掉/ }).click();
		const bad = await spilledLabels();
		expect(bad, `squeeze-window labels at ${fn}`).toEqual([]);
	}

	// quizzes: the veto needs no L; δ is the boundary not ε ÷ 6; and the order of quantifiers is the point
	const first = page.locator('.quiz').first();
	await first.scrollIntoViewIfNeeded();
	await first.getByRole('button', { name: /A 那个极限不是我以为的数/ }).click();
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	await expect(first.locator('.option.wrong')).toHaveCount(1);
	await first.getByRole('button', { name: /B 极限不存在/ }).click();
	await expect(first.getByText('对了。')).toBeVisible();

	const second = page.locator('.quiz').nth(1);
	await second.scrollIntoViewIfNeeded();
	await second.getByRole('button', { name: /^B 0\.01/ }).click();
	await second.getByRole('button', { name: /C 比 0\.001 再小一丝/ }).click();
	await expect(second.getByText('对了。')).toBeVisible();

	const last = page.locator('.quiz').nth(2);
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /C 先取一个很小的 δ/ }).click();
	await last.getByRole('button', { name: /B 对方先出多小都行/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: both panels, the table and the answer block stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await widths.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 10: a hole is two slopes racing away from zero, one dx cancelling', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="lhopitals-rule.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/lhopitals-rule\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('洛必达法则');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml (props are not markdown either)
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');

	/** both figures relabel themselves as the nudge and the rung change, so no <text> may leave its box */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.hopnudge svg, .hopladder svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setNudge = (value: string) =>
		page
			.locator('figure.hopnudge input[aria-label="那一推的大小 dx"]')
			.evaluate((el: HTMLInputElement, v: string) => {
				el.value = v;
				el.dispatchEvent(new Event('input', { bubbles: true }));
			}, value);

	// demo 1: both halves leave 0 at their own rate, and the rates are computable
	const nudge = page.locator('figure.hopnudge');
	await nudge.scrollIntoViewIfNeeded();
	const lines = nudge.locator('.statements li');
	await expect(lines).toHaveCount(4);
	await expect(lines.nth(0)).toContainText('在 x = 1 上，sin(πx) 与 x² − 1 都等于 0');
	// measured increments next to what each tangent predicts (slope × dx)
	await expect(lines.nth(1)).toContainText(
		'分子实到 −0.309017、切线预测 −0.314159；分母实到 0.210000、切线预测 0.200000'
	);
	// the shared dx cancels: π·cos(π) ÷ 2 = −π/2, chapter 8's numeric −1.57 made exact
	await expect(lines.nth(2)).toContainText(
		'分子 = −3.1416 · dx，分母 = 2.0000 · dx：同一个 dx 一约，剩下 −1.570796；此刻量到的比值差 0.099287'
	);
	const readout = nudge.locator('.readout');
	await expect(readout).toContainText('量到的比 −1.471509 · 斜率之比 −1.570796');
	// both sides of the hole squeeze onto the same number as |dx| shrinks
	await expect(readout).toContainText('0.020 −1.554221 −1.585619');
	await expect(readout).toContainText('0.005 −1.566815 −1.574668');

	await setNudge('8');
	await expect(readout).toContainText('此刻 dx = 0.0010');
	await nudge.getByRole('button', { name: '从左边推' }).click();
	await expect(lines.nth(1)).toContainText('推 dx = −0.001：');

	// the √ preset talks about h, and it is chapter 8's rationalisation exercise
	await nudge.getByRole('button', { name: '(√(25 + h) − 5) ÷ h', exact: true }).click();
	await expect(lines.nth(0)).toContainText('在 h = 0 上，√(25 + h) − 5 与 h 都等于 0');
	await expect(lines.nth(2)).toContainText('同一个 dx 一约，剩下 0.100000');

	for (const fn of ['sin(πx) ÷ (x² − 1)', '(x³ − 1) ÷ (x − 1)', 'sin x ÷ x', 'ln x ÷ (x − 1)']) {
		await nudge.getByRole('button', { name: fn, exact: true }).click();
		for (const step of ['0', '4', '8']) await setNudge(step);
		await nudge.getByRole('button', { name: '从左边推' }).click();
		await setNudge('2');
		await nudge.getByRole('button', { name: '从右边推' }).click();
		const bad = await spilledLabels();
		expect(bad, `nudge labels at ${fn}`).toEqual([]);
	}

	// demo 2: still the same hole, climbed one rung at a time
	const ladder = page.locator('figure.hopladder');
	await ladder.scrollIntoViewIfNeeded();
	const rungs = ladder.locator('.statements li');
	await expect(rungs).toHaveCount(4);
	await expect(rungs.nth(0)).toContainText('sin(πx) ÷ (x² − 1) 在 x = 1 上是 0 ÷ 0');
	await expect(rungs.nth(2)).toContainText('手里还只有原式');
	const ledger = ladder.locator('.rows');
	await expect(ledger).toContainText('0 0.0000 0.0000 是');
	await expect(ledger).toContainText('1 −3.1416 2.0000 否');
	const apply = ladder.getByRole('button', { name: '再上一次洛必达' });
	await expect(apply).toBeEnabled();
	await apply.click();
	await expect(rungs.nth(2)).toContainText('上了 1 次之后分母不再等于 0，比值 = −1.570796');
	await expect(ladder.locator('.readout')).toContainText('洞上的高度 = −1.570796');
	// a rung that produced a number has nothing left to ask for
	await expect(apply).toBeDisabled();

	// (1 − cos x) ÷ x²: the first application is still 0 ÷ 0, which is licence to go on
	await ladder.getByRole('button', { name: '(1 − cos x) ÷ x²', exact: true }).click();
	await apply.click();
	await expect(rungs.nth(2)).toContainText('上了 1 次仍然是 0 ÷ 0');
	await expect(ledger).toContainText('1 0.0000 0.0000 是');
	await apply.click();
	await expect(rungs.nth(2)).toContainText('比值 = 0.500000');
	await ladder.getByRole('button', { name: '退回一层' }).click();
	await expect(rungs.nth(1)).toContainText('第 1 层研究的是 (sin x) ÷ (2x)');

	// three rungs deep, and the ledger shows exactly where the rule was still mute
	await ladder.getByRole('button', { name: '(x − sin x) ÷ x³', exact: true }).click();
	for (let i = 0; i < 3; i++) await apply.click();
	await expect(rungs.nth(2)).toContainText('比值 = 0.166667');
	await expect(ledger.locator('.row')).toHaveCount(5); // header + four rungs
	await expect(ledger).toContainText('3 1.0000 6.0000 否');

	// |x| ÷ x breaks a hypothesis, not just a calculation: the button stays off
	await ladder.getByRole('button', { name: '|x| ÷ x', exact: true }).click();
	await expect(apply).toBeDisabled();
	await expect(rungs.nth(2)).toContainText('规则用不上：|x| 在 0 处没有切线');
	await expect(ladder.locator('.hint').first()).toContainText('宽度不肯缩到 0');

	// no figure may hand the SVG a NaN while rungs and nudges move
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.hopnudge svg *, .hopladder svg *'
		)) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of ['sin(πx) ÷ (x² − 1)', '(1 − cos x) ÷ x²', '(x − sin x) ÷ x³', '|x| ÷ x']) {
		await ladder.getByRole('button', { name: fn, exact: true }).click();
		for (let i = 0; i < 4; i++) {
			if (await apply.isDisabled()) break;
			await apply.click();
		}
		const bad = await spilledLabels();
		expect(bad, `ladder labels at ${fn}`).toEqual([]);
	}

	// quizzes: the circularity trap, the inapplicable form, and "apply again"
	const first = page.locator('.quiz').first();
	await first.scrollIntoViewIfNeeded();
	await first.getByRole('button', { name: /A 因为三角函数还没学过/ }).click();
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	await expect(first.locator('.option.wrong')).toHaveCount(1);
	await first.getByRole('button', { name: /B 因为导数的定义本身/ }).click();
	await expect(first.getByText('对了。')).toBeVisible();

	const second = page.locator('.quiz').nth(1);
	await second.scrollIntoViewIfNeeded();
	await second.getByRole('button', { name: /B x 趋 0 时 \(1 − cos x\)/ }).click();
	await second.getByRole('button', { name: /C x 趋 1 时 \(x² \+ 1\)/ }).click();
	await expect(second.getByText('对了。')).toBeVisible();

	const last = page.locator('.quiz').nth(2);
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /A 算了，说明极限不存在/ }).click();
	await last.getByRole('button', { name: /B 再上一次：对 sin x 与 2x/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: both panels, the ledger and the answer block stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await nudge.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test("calculus chapter 11: rectangles walk onto the area, and the area's slope is the curve", async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="integration.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/integration\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('积分与基本定理');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml — quiz props are not markdown either
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');

	// the sync script owns the in-document TOC: a note that also asks for one must not render two
	await expect(page.locator('.agent-docs nav.toc')).toHaveCount(1);

	/** all three figures relabel themselves as sliders move, so no <text> may leave its viewBox */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>(
				'.riemann svg, .sliver svg, .ftc svg'
			)) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (root: ReturnType<typeof page.locator>, label: string, value: string) =>
		root.locator(`input[aria-label="${label}"]`).evaluate((el: HTMLInputElement, v: string) => {
			el.value = v;
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);

	// demo 1: eight slices, left edges — the sum is short by exactly 4/3 of a metre
	const rects = page.locator('figure.riemann');
	await rects.scrollIntoViewIfNeeded();
	const lines = rects.locator('.statements li');
	await expect(lines).toHaveCount(4);
	await expect(lines.nth(0)).toContainText('把它切成 8 段');
	await expect(lines.nth(1)).toContainText('每段宽 dt = 1.0000，面积和 = 84.000000');
	await expect(lines.nth(2)).toContainText('差 −1.333333');
	const readout = rects.locator('.readout');
	await expect(readout).toContainText('真值 85.333333');
	await expect(readout).toContainText('差 −1.333333（少了）');
	// the table is the convergence, row by row
	const table = rects.locator('.rows');
	await expect(table).toContainText('1 0.0000 −85.3333');
	await expect(table).toContainText('8 84.0000 −1.3333');
	await expect(table).toContainText('128 85.3281 −0.0052');
	// doubling n quarters the error on this parabola, because both of its ends sit on the axis
	await expect(rects.locator('.hint')).toContainText('1 ÷ 4.00');

	await setRange(rects, '切成的段数', '4');
	await expect(lines.nth(1)).toContainText('面积和 = 85.000000');
	await expect(rects.locator('.hint')).toContainText('1 ÷ 4.00');

	// a straight line's left rule only halves, and its midpoint rule is exact from the first slice
	await rects.getByRole('button', { name: 'v = 20 − 2.5t', exact: true }).click();
	await setRange(rects, '切成的段数', '3');
	await expect(lines.nth(2)).toContainText('差 10.000000');
	await expect(rects.locator('.hint')).toContainText('1 ÷ 2.00');
	await rects.getByRole('button', { name: '中点' }).click();
	await setRange(rects, '切成的段数', '0');
	await expect(readout).toContainText('面积和 80.000000');
	await expect(readout).toContainText('差 0.000000');

	// reversing first: the area below the axis counts as negative
	await rects.getByRole('button', { name: '左端点' }).click();
	await rects.getByRole('button', { name: 'v = 2t³ − 2t²', exact: true }).click();
	await setRange(rects, '切成的段数', '3');
	await expect(readout).toContainText('真值 0.281250');
	await expect(lines.nth(2)).toContainText('差 −0.188965');

	// demo 2: the area function's slope, measured, against the curve it should equal
	const sliver = page.locator('figure.sliver');
	await sliver.scrollIntoViewIfNeeded();
	const sliverLines = sliver.locator('.statements li');
	await expect(sliverLines).toHaveCount(4);
	await expect(sliver.locator('.readout')).toContainText('面积 A = 42.666667');
	await expect(sliver.locator('.readout')).toContainText('面积多出 1.599667');
	await expect(sliverLines.nth(2)).toContainText(
		'A 的斜率 ≈ 15.9967，而曲线高度是 16.0000——差 0.003333'
	);
	// the whole table converges onto v(T) = 16
	await expect(sliver.locator('.rows')).toContainText('1.000 15.6667 16.0000');
	await expect(sliver.locator('.rows')).toContainText('0.010 16.0000 16.0000');
	await setRange(sliver, '那一推的宽度 dT', '6');
	await expect(sliver.locator('.readout')).toContainText('斜率 15.999967');
	await expect(sliver.locator('.readout')).toContainText('还差 0.000033');
	// at the far end the sliver has no width left; the slope must still be a number, not NaN
	await setRange(sliver, '右端 T 的位置', '100');
	await expect(sliverLines.nth(2)).toContainText('A 的斜率 ≈ 0.0000');
	await setRange(sliver, '右端 T 的位置', '50');

	// demo 3: the area and the antiderivative's two heights, with C dragged around
	const ftc = page.locator('figure.ftc');
	await ftc.scrollIntoViewIfNeeded();
	const ftcLines = ftc.locator('.statements li');
	await expect(ftcLines).toHaveCount(4);
	await expect(ftc.locator('.readout')).toContainText('把 1.00 到 7.00 之间所有窄条加起来');
	await expect(ftc.locator('.readout')).toContainText('F(7.00) − F(1.00) = 81.6667 − 3.6667');
	await expect(ftc.locator('.readout')).toContainText('两边差 0.000000');
	for (const c of ['-60', '60']) {
		await setRange(ftc, '原函数上加的常数 C', c);
		await expect(ftcLines.nth(2)).toContainText('F(b) − F(a) = 78.000000');
	}
	// the source's own total: the whole eight seconds
	await setRange(ftc, '原函数上加的常数 C', '0');
	await setRange(ftc, '积分的左端 a', '0');
	await setRange(ftc, '积分的右端 b', '8');
	await expect(ftc.locator('.readout')).toContainText('85.333333');

	// no figure may hand the SVG a NaN while sliders and presets move
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.riemann svg *, .sliver svg *, .ftc svg *'
		)) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd',
				'points'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of ['v = t(8 − t)', 'v = 20 − 2.5t', 'v = 2t³ − 2t²']) {
		for (const root of [rects, sliver, ftc]) {
			await root.getByRole('button', { name: fn, exact: true }).click();
		}
		for (const step of ['0', '3', '7']) await setRange(rects, '切成的段数', step);
		for (const at of ['0', '50', '100']) await setRange(sliver, '右端 T 的位置', at);
		for (const d of ['0', '3', '6']) await setRange(sliver, '那一推的宽度 dT', d);
		const bad = await spilledLabels();
		expect(bad, `figure labels at ${fn}`).toEqual([]);
	}

	// quizzes: the strategy, the slice arithmetic, two antiderivatives, two distances, and the return trip
	const quizAnswers = [1, 0, 1, 3, 2, 1];
	const quizPicks = [
		/B 因为常量速度下的距离只是乘法/,
		/A 1\.75 米/,
		/B x³ \+ 5x/,
		/D 80 米/,
		/C 90\.67 米/,
		/B t = 4\/3/
	];
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	const first = page.locator('.quiz').first();
	await first.scrollIntoViewIfNeeded();
	await first.getByRole('button', { name: /A 因为真实的汽车速度本来就是跳变的/ }).click();
	await expect(first.locator('.option.wrong')).toHaveCount(1);

	for (let i = 0; i < quizAnswers.length; i++) {
		const quiz = page.locator('.quiz').nth(i);
		await quiz.scrollIntoViewIfNeeded();
		await quiz.getByRole('button', { name: quizPicks[i] }).click();
		await expect(quiz.getByText('对了。'), `quiz ${i}`).toBeVisible();
	}

	// mobile: three panels, six quizzes and the answer block stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await rects.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 12: the average is area over width, and also the secant slope', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="area-and-slope.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/area-and-slope\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('面积和斜率');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml — quiz props are not markdown either
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');
	// the sync script owns the in-document TOC: exactly one nav, never two
	await expect(page.locator('.agent-docs nav.toc')).toHaveCount(1);

	/** both figures relabel themselves as the sample count changes, so no <text> may leave its viewBox */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.sand svg, .slopes svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (root: ReturnType<typeof page.locator>, label: string, value: string) =>
		root.locator(`input[aria-label="${label}"]`).evaluate((el: HTMLInputElement, v: string) => {
			el.value = v;
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);

	// demo 1: the discrete average walks onto area ÷ width
	const sand = page.locator('figure.sand');
	await sand.scrollIntoViewIfNeeded();
	const lines = sand.locator('.statements li');
	await expect(lines).toHaveCount(4);
	await expect(lines.nth(0)).toContainText('把 0.00 到 3.14 切成 8 段');
	// sin on [0, π]: area 2, width π, so the average is 2/π
	await expect(lines.nth(1)).toContainText(
		'现在离散平均 = 0.640729；而面积 ÷ 宽度 = 0.636620，差 0.004109'
	);
	await expect(lines.nth(2)).toContainText('还差 0.004109');
	const readout = sand.locator('.readout');
	await expect(readout).toContainText('面积 ÷ 宽度 = 2.000000 ÷ 3.1416');
	await expect(readout).toContainText('= 0.636620');
	// the table is the convergence, row by row
	const table = sand.locator('.rows');
	await expect(table).toContainText('1 1.0000 0.3634');
	await expect(table).toContainText('8 0.6407 0.0041');
	await expect(table).toContainText('128 0.6366 0.0000');

	await setRange(sand, '采样点的个数', '4');
	await expect(lines.nth(1)).toContainText('离散平均 = 0.637644');
	await expect(lines.nth(2)).toContainText('已经贴上了');

	// the symmetric cubic averages its own centre height at every sample count
	await sand.getByRole('button', { name: '0.1x³ − 0.9x² + 1.8x + 4，0 到 6', exact: true }).click();
	await expect(lines.nth(1)).toContainText(
		'离散平均 = 4.000000；而面积 ÷ 宽度 = 4.000000，差 0.000000'
	);
	// a whole year of daylight: the sine part cancels, leaving the offset
	await sand.getByRole('button', { name: '日照 12 + 4sin(2π(t − 80) ÷ 365)', exact: true }).click();
	await expect(lines.nth(1)).toContainText('离散平均 = 12.000000');
	await expect(lines.nth(1)).not.toContainText('−0.000000');

	// demo 2: the same number as a slope
	const slopes = page.locator('figure.slopes');
	await slopes.scrollIntoViewIfNeeded();
	const slopeLines = slopes.locator('.statements li');
	await expect(slopeLines).toHaveCount(4);
	await expect(slopeLines.nth(0)).toContainText('这条曲线是原函数 F = −cos x');
	await expect(slopeLines.nth(1)).toContainText(
		'8 条切线的斜率平均 = 0.640729；两端连起来的割线斜率 = 0.636620，差 0.004109'
	);
	await expect(slopes.locator('.readout')).toContainText('两端连线：升高 2.000000 ÷ 水平 3.1416');
	await expect(slopes.locator('.rows')).toContainText('1 1.0000 0.6366');

	await slopes
		.getByRole('button', { name: '0.1x³ − 0.9x² + 1.8x + 4，0 到 6', exact: true })
		.click();
	await expect(slopeLines.nth(1)).toContainText('割线斜率 = 4.000000，差 0.000000');
	await expect(slopeLines.nth(2)).toContainText('两者相等');

	// no figure may hand the SVG a NaN while the sample count and presets move
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>('.sand svg *, .slopes svg *')) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd',
				'points'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of [
		'sin x，0 到 π',
		'−x² + 4x − 3，1 到 3',
		'0.1x³ − 0.9x² + 1.8x + 4，0 到 6',
		'日照 12 + 4sin(2π(t − 80) ÷ 365)'
	]) {
		for (const root of [sand, slopes]) {
			await root.getByRole('button', { name: fn, exact: true }).click();
		}
		for (const step of ['0', '2', '7']) {
			await setRange(sand, '采样点的个数', step);
			await setRange(slopes, '切线的条数', step);
		}
		const bad = await spilledLabels();
		expect(bad, `figure labels at ${fn}`).toEqual([]);
	}

	// quizzes: the source's average exercise, a full period cancelling, and a year of daylight
	const first = page.locator('.quiz').first();
	await first.scrollIntoViewIfNeeded();
	await first.getByRole('button', { name: /A 0\.666/ }).click();
	await expect(first.getByText('对了。')).toBeVisible();
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	await first.getByRole('button', { name: /重来/ }).click();
	await first.getByRole('button', { name: /B 0\.5/ }).click();
	await expect(first.locator('.option.wrong')).toHaveCount(1);

	const second = page.locator('.quiz').nth(1);
	await second.scrollIntoViewIfNeeded();
	await second.getByRole('button', { name: /B 0/ }).click();
	await expect(second.getByText('对了。')).toBeVisible();

	const last = page.locator('.quiz').nth(2);
	await last.scrollIntoViewIfNeeded();
	await last.getByRole('button', { name: /A 12 小时/ }).click();
	await expect(last.getByText('对了。')).toBeVisible();

	// mobile: both panels, the tables and the answer blocks stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await sand.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 13: the second derivative is the slope of the slope', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="higher-order-derivatives.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/higher-order-derivatives\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('高阶导数');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml — quiz props are not markdown either
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');
	// the sync script owns the in-document TOC: exactly one nav, never two
	await expect(page.locator('.agent-docs nav.toc')).toHaveCount(1);

	/** both figures relabel themselves as the marker and the step move, so no <text> may leave its box */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.stack svg, .twosteps svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (root: ReturnType<typeof page.locator>, label: string, value: string) =>
		root.locator(`input[aria-label="${label}"]`).evaluate((el: HTMLInputElement, v: string) => {
			el.value = v;
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);

	// demo 1: three rungs, and each panel's slope is the next panel's height
	const stack = page.locator('figure.stack');
	await stack.scrollIntoViewIfNeeded();
	const lines = stack.locator('.statements li');
	await expect(lines).toHaveCount(4);
	// f = x³ − 3x at x = 1: the slope is 0 but it is growing at 6 per unit
	await expect(lines.nth(1)).toContainText('现在 x = 1.00：f = −2.000、f′ = 0.000、f″ = 6.000');
	await expect(lines.nth(2)).toContainText('向上弯：斜率在增加，所以二阶导数为正');
	const readout = stack.locator('.readout');
	await expect(readout).toContainText('f″ 6.0000');
	await expect(readout).toContainText('f″ 的斜率（也就是 f‴）= 6.0000');
	const labels = await stack
		.locator('svg text')
		.evaluateAll((els) => els.map((el) => el.textContent));
	expect(labels).toContain('−2.00');
	expect(labels).toContain('0.00');
	expect(labels).toContain('6.00');

	// at the inflection point the bottom rung is zero, and the verdict says so instead of guessing
	await setRange(stack, '标记的位置', '50');
	await expect(lines.nth(1)).toContainText('x = 0.00：f = 0.000、f′ = −3.000、f″ = 0.000');
	await expect(lines.nth(2)).toContainText('这一刻斜率不变');

	// the motion preset opens on its teaching moment: the ship at t = 1 has zero acceleration
	await stack.getByRole('button', { name: '飞船 s = t⁴ − 4t³ + 6t²', exact: true }).click();
	await expect(lines.nth(1)).toContainText(
		't = 1.00：位置 s = 3.000、速度 v = 4.000、加速度 a = 0.000'
	);
	await expect(lines.nth(2)).toContainText('这一刻加速度为 0：速度暂时不变，推背感消失');
	await expect(readout).toContainText('jerk = 0.0000');

	await stack.getByRole('button', { name: '刹车 s = 20t − 2.5t²', exact: true }).click();
	await expect(lines.nth(2)).toContainText('正在减速：速度在减少（加速度 a = −5.000）');
	await expect(readout).toContainText('jerk = 0.0000');

	// demo 2: two steps, and the change of the change
	const steps = page.locator('figure.twosteps');
	await steps.scrollIntoViewIfNeeded();
	const stepLines = steps.locator('.statements li');
	await expect(stepLines).toHaveCount(4);
	await expect(stepLines.nth(0)).toContainText(
		'从 1.00 出发走两步，每步 dx = 0.1250：第一步改变 0.0488，第二步改变 0.1543'
	);
	await expect(stepLines.nth(1)).toContainText('两次改变之差 d(df) = 0.1055');
	await expect(stepLines.nth(2)).toContainText('d(df) ÷ dx² = 6.7500，f″ = 6.0000：差 0.7500');
	await expect(steps.locator('.readout')).toContainText('还差 0.7500');
	// the table is the point: d(df) shrinks fast while the quotient creeps toward f″
	const table = steps.locator('.rows');
	await expect(table).toContainText('0.1250 0.1055 6.7500');
	await expect(table).toContainText('0.0313 0.0060 6.1875');

	await setRange(steps, '每一步的大小 dx', '4');
	await expect(stepLines.nth(2)).toContainText('d(df) ÷ dx² = 6.1875');

	// where f″ = 0 the leading term is dx⁴, and the figure says so rather than repeating the dx² story
	await steps.getByRole('button', { name: '飞船 s = t⁴ − 4t³ + 6t²', exact: true }).click();
	await expect(stepLines.nth(1)).toContainText('这里 f″ = 0，所以它正比于 dx 的四次方');
	await expect(steps.locator('.hint')).toContainText('二阶导数确实什么都没说');

	// no figure may hand the SVG a NaN while the marker and the step move
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.stack svg *, .twosteps svg *'
		)) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd',
				'points'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of [
		'f = x³ − 3x',
		'f = sin x',
		'飞船 s = t⁴ − 4t³ + 6t²',
		'刹车 s = 20t − 2.5t²'
	]) {
		for (const root of [stack, steps]) {
			await root.getByRole('button', { name: fn, exact: true }).click();
		}
		for (const at of ['0', '50', '100']) await setRange(stack, '标记的位置', at);
		for (const at of ['0', '50', '95']) await setRange(steps, '起点 x 的位置', at);
		for (const dx of ['0', '2', '4']) await setRange(steps, '每一步的大小 dx', dx);
		const bad = await spilledLabels();
		expect(bad, `figure labels at ${fn}`).toEqual([]);
	}

	// quizzes: the two derivative steps, the meaning of f″ > 0, and what a = 0 does not mean
	const picks = [
		/A 4t³ − 12t² \+ 12t/,
		/D 12t² − 24t \+ 12/,
		/C 曲线向上弯/,
		/C 那一瞬间它不再加速/
	];
	for (let i = 0; i < picks.length; i++) {
		const quiz = page.locator('.quiz').nth(i);
		await quiz.scrollIntoViewIfNeeded();
		await quiz.getByRole('button', { name: picks[i] }).click();
		await expect(quiz.getByText('对了。'), `quiz ${i}`).toBeVisible();
	}
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	const last = page.locator('.quiz').nth(3);
	await last.getByRole('button', { name: /重来/ }).click();
	await last.getByRole('button', { name: /A 飞船停下了/ }).click();
	await expect(last.locator('.option.wrong')).toHaveCount(1);

	// mobile: both panels, the tables and the answer blocks stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await stack.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 14: a Taylor polynomial buys one derivative at a time', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="taylor-series.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/taylor-series\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('泰勒级数');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml — quiz props are not markdown either
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');
	// the sync script owns the in-document TOC: exactly one nav, never two
	await expect(page.locator('.agent-docs nav.toc')).toHaveCount(1);

	/** both figures relabel themselves as the degree and the input move, so no <text> may leave its box */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.taylor svg, .series svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (root: ReturnType<typeof page.locator>, label: string, value: string) =>
		root.locator(`input[aria-label="${label}"]`).evaluate((el: HTMLInputElement, v: string) => {
			el.value = v;
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);

	// demo 1: the quadratic for cos x, and the coefficient table that produced it
	const build = page.locator('figure.taylor');
	await build.scrollIntoViewIfNeeded();
	const lines = build.locator('.statements li');
	await expect(lines).toHaveCount(4);
	await expect(lines.nth(1)).toContainText('现在取到 2 次：1 − 0.5x²；在 x = 0.10 处误差 4.17e−6');
	await expect(lines.nth(2)).toContainText('误差已经小到看不出来');
	const readout = build.locator('.readout');
	await expect(readout).toContainText('真值 0.995004');
	await expect(readout).toContainText('多项式 0.995000');
	// f⁽ⁿ⁾(a), n! and their quotient: 1/1, 0/1, −1/2
	const table = build.locator('.rows');
	await expect(table).toContainText('0 1 1 1.0000');
	await expect(table).toContainText('1 0 1 0.0000');
	await expect(table).toContainText('2 −1 2 −0.5000');

	// the quartic adds x⁴/24 and drops the error to the ninth decimal
	await setRange(build, '多项式的次数', '4');
	await expect(lines.nth(1)).toContainText('1 − 0.5x² + 0.0417x⁴');
	await expect(lines.nth(1)).toContainText('误差 −1.39e-9');
	// a coefficient that rounds to zero must not be printed as "0x⁸"
	await setRange(build, '多项式的次数', '10');
	const tenth = await lines.nth(1).innerText();
	expect(tenth).not.toContain('0x');
	expect(tenth).toContain('1 − 0.5x² + 0.0417x⁴ − 0.0014x⁶');

	// sine has no even terms, so its quadratic is just x
	await build.getByRole('button', { name: 'sin x（在 0 处）', exact: true }).click();
	await setRange(build, '多项式的次数', '2');
	await expect(lines.nth(1)).toContainText('现在取到 2 次：x；');
	// ln only holds up inside its radius, and the hint says so
	await build.getByRole('button', { name: 'ln x（在 1 处）', exact: true }).click();
	await expect(build.locator('.hint')).toContainText('只在 a 附近一个半径之内有效');

	// demo 2: partial sums walking onto the value — and running away outside the radius
	const series = page.locator('figure.series');
	await series.scrollIntoViewIfNeeded();
	const sums = series.locator('.statements li');
	await expect(sums).toHaveCount(4);
	await expect(sums.nth(1)).toContainText('eˣ 在 x = 1.00：加到 24 项得 2.7183，真值 2.718282');
	await expect(sums.nth(2)).toContainText('在收敛半径内');
	await expect(series.locator('.readout')).toContainText('差 ≈0');
	const sumTable = series.locator('.rows');
	await expect(sumTable).toContainText('1 2.0000 −0.7183');
	await expect(sumTable).toContainText('8 2.7183 −3.06e-6');

	// ln x around 1 converges at 1.5 and blows up at 2.5
	await series.getByRole('button', { name: 'ln x（在 1 处）', exact: true }).click();
	await expect(sums.nth(2)).toContainText('在收敛半径内');
	await setRange(series, '代入的输入 x', '7');
	await expect(sums.nth(2)).toContainText('在收敛半径外');
	await expect(sums.nth(2)).toContainText('级数发散');
	await expect(series.locator('.readout')).toContainText('越加越远');

	// no figure may hand the SVG a NaN while the degree and the input move
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.taylor svg *, .series svg *'
		)) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd',
				'points'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of ['cos x（在 0 处）', 'sin x（在 0 处）', 'eˣ（在 0 处）', 'ln x（在 1 处）']) {
		await build.getByRole('button', { name: fn, exact: true }).click();
		for (const deg of ['0', '5', '10']) await setRange(build, '多项式的次数', deg);
		const bad = await spilledLabels();
		expect(bad, `taylor labels at ${fn}`).toEqual([]);
	}
	for (const fn of ['eˣ（在 0 处）', 'ln x（在 1 处）']) {
		await series.getByRole('button', { name: fn, exact: true }).click();
		for (const at of ['0', '4', '8']) await setRange(series, '代入的输入 x', at);
		const bad = await spilledLabels();
		expect(bad, `series labels at ${fn}`).toEqual([]);
	}

	// quizzes: the cubic for sine, why c₃ vanishes, and the alternating sign of −ln(1−x)
	const picks = [/C x − x³ ÷ 6/, /B 因为 cos 的三阶导数在 0 处等于 0/, /B x \+ x² ÷ 2/];
	for (let i = 0; i < picks.length; i++) {
		const quiz = page.locator('.quiz').nth(i);
		await quiz.scrollIntoViewIfNeeded();
		await quiz.getByRole('button', { name: picks[i] }).click();
		await expect(quiz.getByText('对了。'), `quiz ${i}`).toBeVisible();
	}
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	const last = page.locator('.quiz').nth(2);
	await last.getByRole('button', { name: /重来/ }).click();
	await last.getByRole('button', { name: /A x − x² ÷ 2 \+ x³ ÷ 3/ }).click();
	await expect(last.locator('.option.wrong')).toHaveCount(1);

	// mobile: both panels, the coefficient table and the answer blocks stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await build.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 15: the quadratic term is the triangle above the rectangle', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="taylor-geometric-view.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/taylor-geometric-view\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('泰勒级数的几何视角');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml — quiz props are not markdown either
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');
	// the sync script owns the in-document TOC: exactly one nav, never two
	await expect(page.locator('.agent-docs nav.toc')).toHaveCount(1);

	/** both figures relabel themselves as the right end moves, so no <text> may leave its box */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>('.areatri svg, .areaapprox svg')) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (root: ReturnType<typeof page.locator>, label: string, value: string) =>
		root.locator(`input[aria-label="${label}"]`).evaluate((el: HTMLInputElement, v: string) => {
			el.value = v;
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);

	// demo 1: rectangle plus triangle, and the sliver the triangle still misses
	const tri = page.locator('figure.areatri');
	await tri.scrollIntoViewIfNeeded();
	const lines = tri.locator('.statements li');
	await expect(lines).toHaveCount(4);
	// √t from a = 1 to x = 2: f(1) = 1, f′(1) = 0.5, so the triangle is ½ · 1 · 0.5
	await expect(lines.nth(1)).toContainText('底 x − a = 1.00，高 f′(a)·(x − a) = 0.5000');
	await expect(lines.nth(2)).toContainText('½ · 底 · 高 = 0.2500');
	await expect(lines.nth(2)).toContainText('切线下的梯形 = 1.2500');
	const readout = tri.locator('.readout');
	await expect(readout).toContainText('矩形 1.0000');
	await expect(readout).toContainText('三角形 0.2500');
	// the leftover is negative here: √t is concave, so the tangent sits above the curve
	await expect(lines.nth(3)).toContainText('红缝 −0.0310');
	await expect(readout).toContainText('三角形漏掉 −0.0310');
	const table = tri.locator('.rows');
	await expect(table).toContainText('0.25 0.2500 0.0156 −0.0006');
	await expect(table).toContainText('2.00 2.0000 1.0000 −0.2026');

	// the parabola is the clean case: the leftover is exactly (x − a)³ ÷ 3
	await tri.getByRole('button', { name: 'f = t²，a = 1', exact: true }).click();
	await expect(lines.nth(2)).toContainText('梯形 = 2.0000');
	await expect(table).toContainText('1.00 1.0000 1.0000 0.3333');

	// with f = sin t the rectangle vanishes entirely and only the triangle is left
	await tri.getByRole('button', { name: 'f = sin t，a = 0', exact: true }).click();
	await expect(readout).toContainText('矩形 0.0000');
	await expect(readout).toContainText('三角形 0.5000');

	// demo 2: the same three terms as three curves
	const approx = page.locator('figure.areaapprox');
	await approx.scrollIntoViewIfNeeded();
	const approxLines = approx.locator('.statements li');
	await expect(approxLines).toHaveCount(4);
	await expect(approx.locator('.readout')).toContainText('只留常数 0.6667（差 1.2190）');
	await expect(approx.locator('.readout')).toContainText('+ 矩形 1.6667（差 0.2190）');
	await expect(approx.locator('.readout')).toContainText('+ 三角形 1.9167（差 −0.0310）');
	await expect(approx.locator('.rows')).toContainText('1.00 0.2190 −0.0310');

	// no figure may hand the SVG a NaN while the right end moves
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.areatri svg *, .areaapprox svg *'
		)) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd',
				'points'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of ['f = √t，a = 1', 'f = t²，a = 1', 'f = eᵗ，a = 0', 'f = sin t，a = 0']) {
		for (const root of [tri, approx]) {
			await root.getByRole('button', { name: fn, exact: true }).click();
		}
		for (const at of ['0', '3', '7']) {
			await setRange(tri, '右端的位置', at);
			await setRange(approx, '右端的位置', at);
		}
		const bad = await spilledLabels();
		expect(bad, `figure labels at ${fn}`).toEqual([]);
	}

	// quizzes: what the triangle's height is, and which way a concave graph errs
	const first = page.locator('.quiz').first();
	await first.scrollIntoViewIfNeeded();
	await first.getByRole('button', { name: /C f′\(a\)·\(x − a\)/ }).click();
	await expect(first.getByText('对了。')).toBeVisible();
	const second = page.locator('.quiz').nth(1);
	await second.scrollIntoViewIfNeeded();
	await second.getByRole('button', { name: /B 高估真实面积/ }).click();
	await expect(second.getByText('对了。')).toBeVisible();
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	await second.getByRole('button', { name: /重来/ }).click();
	await second.getByRole('button', { name: /A 低估真实面积/ }).click();
	await expect(second.locator('.option.wrong')).toHaveCount(1);

	// mobile: both panels, the tables and the answer blocks stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await tri.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus chapter 16: a derivative is a stretch factor, and |f′| decides a fixed point', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="derivatives-as-transforms.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page).toHaveURL(/\/calculus\/derivatives-as-transforms\.md$/);

	await expect(page.locator('article h1')).toHaveCount(1);
	await expect(page.locator('article h1')).toContainText('看导数的另一种方式');
	expect(await page.locator('merror').count()).toBe(0);
	// a stray `$` or backtick means a formula never reached temml — quiz props are not markdown either
	const docs = await page.locator('.agent-docs').innerText();
	expect(docs).not.toContain('$');
	expect(docs).not.toContain('`');
	// the sync script owns the in-document TOC: exactly one nav, never two
	await expect(page.locator('.agent-docs nav.toc')).toHaveCount(1);

	/** both figures relabel themselves as the input and the start move, so no <text> may leave its box */
	const spilledLabels = () =>
		page.evaluate(() => {
			const out: string[] = [];
			for (const svg of document.querySelectorAll<SVGSVGElement>(
				'.transform svg, .fixedpoint svg'
			)) {
				const box = svg.viewBox.baseVal;
				for (const text of svg.querySelectorAll('text')) {
					const b = text.getBBox();
					if (
						b.x < box.x ||
						b.y < box.y ||
						b.x + b.width > box.x + box.width ||
						b.y + b.height > box.y + box.height
					)
						out.push(text.textContent ?? '');
				}
			}
			return out;
		});

	const setRange = (root: ReturnType<typeof page.locator>, label: string, value: string) =>
		root.locator(`input[aria-label="${label}"]`).evaluate((el: HTMLInputElement, v: string) => {
			el.value = v;
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}, value);

	// demo 1: the derivative as how much a little cluster is stretched
	const stretch = page.locator('figure.transform');
	await stretch.scrollIntoViewIfNeeded();
	const lines = stretch.locator('.statements li');
	await expect(lines).toHaveCount(4);
	// x² at 1: the cluster's spacing doubles, which is what "the derivative is 2" looks like here
	await expect(lines.nth(1)).toContainText(
		'现在 x₀ = 1.000、δ = 0.200：输入间距 0.200，输出间距 0.4000，比值 2.0000'
	);
	await expect(lines.nth(2)).toContainText('导数是 2.0000，量到 2.0000');
	const readout = stretch.locator('.readout');
	await expect(readout).toContainText('f′(1.000) = 2.0000');
	await expect(readout).toContainText('拉伸：输出比输入更分散');

	// the negative side flips the cluster over as well as stretching it
	await setRange(stretch, '输入的位置', '0');
	await expect(readout).toContainText('比值 −4.0000');
	await expect(readout).toContainText('反向拉伸');
	// at 0 the whole cluster collapses onto one output
	await setRange(stretch, '输入的位置', '50');
	await expect(readout).toContainText('比值 0.0000');
	await expect(readout).toContainText('塌成一点');

	// sin at 0 barely stretches; 1 + 1÷x at φ squishes and flips, which is the next figure's key number
	await stretch.getByRole('button', { name: 'f = sin x', exact: true }).click();
	await expect(lines.nth(1)).toContainText('比值 0.9933');
	await setRange(stretch, '这一簇的宽度', '4');
	await expect(lines.nth(1)).toContainText('比值 0.9999');
	// back to the wider cluster: at δ = 0.02 the ratio is already closer to f′ than the article's −0.3879
	await setRange(stretch, '这一簇的宽度', '1');
	await stretch.getByRole('button', { name: 'f = 1 + 1 ÷ x', exact: true }).click();
	await expect(lines.nth(1)).toContainText('比值 −0.3879');

	// demo 2: the infinite fraction, its two fixed points, and why only one of them holds
	const fixed = page.locator('figure.fixedpoint');
	await fixed.scrollIntoViewIfNeeded();
	const fixedLines = fixed.locator('.statements li');
	await expect(fixedLines).toHaveCount(4);
	await expect(fixedLines.nth(1)).toContainText('两个不动点：φ = 1.618 和 −1/φ = −0.618');
	await expect(fixedLines.nth(2)).toContainText('收敛到 φ：它附近的导数绝对值是 0.382 < 1');
	const fixedReadout = fixed.locator('.readout');
	await expect(fixedReadout).toContainText('最后落在 φ 附近');
	// the table is the whole argument: |f′| below 1 pulls, above 1 pushes
	const table = fixed.locator('.rows');
	await expect(table).toContainText('φ −0.382 0.382 吸住');
	await expect(table).toContainText('−1/φ −2.618 2.618 推开');

	// a start just off the unstable point drifts away from it
	await setRange(fixed, '迭代的起点', '7');
	await expect(fixedReadout).toContainText('从 −0.62 出发');
	await expect(fixedReadout).toContainText('−0.613');
	// and one that lands on the pole says so instead of printing a 16-digit number
	await setRange(fixed, '迭代的起点', '6');
	await expect(fixedReadout).toContainText('第 2 步落到 0');
	await expect(fixedReadout).not.toContainText('1125899906842625');

	// no figure may hand the SVG a NaN while the sliders move
	const broken = await page.evaluate(() => {
		let bad = 0;
		for (const el of document.querySelectorAll<SVGGraphicsElement>(
			'.transform svg *, .fixedpoint svg *'
		)) {
			for (const name of [
				'x',
				'y',
				'x1',
				'y1',
				'x2',
				'y2',
				'width',
				'height',
				'cx',
				'cy',
				'r',
				'd',
				'points'
			]) {
				if ((el.getAttribute(name) ?? '').includes('NaN')) bad++;
			}
		}
		return bad;
	});
	expect(broken).toBe(0);

	for (const fn of ['f = x²', 'f = sin x', 'f = 1 + 1 ÷ x', 'f = eˣ']) {
		await stretch.getByRole('button', { name: fn, exact: true }).click();
		for (const at of ['0', '50', '100']) await setRange(stretch, '输入的位置', at);
		for (const d of ['0', '2', '4']) await setRange(stretch, '这一簇的宽度', d);
		const bad = await spilledLabels();
		expect(bad, `transform labels at ${fn}`).toEqual([]);
	}
	for (const start of ['0', '4', '7', '10']) {
		await setRange(fixed, '迭代的起点', start);
		const bad = await spilledLabels();
		expect(bad, `fixed-point labels at start ${start}`).toEqual([]);
	}

	// quizzes: the product rule, dy ÷ dx, and what |f′| < 1 does to a neighbourhood
	const picks = [/D x²cos\(x\) \+ 2x sin\(x\)/, /B dy ÷ dx/, /C 被吸向 x\*/];
	for (let i = 0; i < picks.length; i++) {
		const quiz = page.locator('.quiz').nth(i);
		await quiz.scrollIntoViewIfNeeded();
		await quiz.getByRole('button', { name: picks[i] }).click();
		await expect(quiz.getByText('对了。'), `quiz ${i}`).toBeVisible();
	}
	// a wrong pick only marks itself — the reader retries instead of being told the answer
	const last = page.locator('.quiz').nth(2);
	await last.getByRole('button', { name: /重来/ }).click();
	await last.getByRole('button', { name: /B 停在原地不动/ }).click();
	await expect(last.locator('.option.wrong')).toHaveCount(1);

	// mobile: both panels, the fixed-point table and the answer blocks stay inside 390px
	await page.setViewportSize({ width: 390, height: 844 });
	await stretch.scrollIntoViewIfNeeded();
	expect(
		await page.evaluate(() => {
			const doc = document.querySelector('.doc-scroll');
			return doc ? doc.scrollWidth - doc.clientWidth : 0;
		})
	).toBe(0);
});

test('calculus roadmap carries the source chapter numbers and links only what shipped', async ({
	page
}) => {
	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	await expect(page).toHaveURL(/\/calculus$/);

	// row order is the source's own numbering, so a row number can never drift from 第 N 章
	const rows = page.locator('.roadmap li');
	await expect(rows).toHaveCount(16);
	await expect(rows.nth(0)).toContainText('01');
	await expect(rows.nth(0).locator('a')).toHaveText('微积分的本质：圆的面积');
	await expect(rows.nth(15)).toContainText('16');
	await expect(rows.nth(15).locator('a')).toHaveText('看导数的另一种方式');
	await expect(rows.nth(1).locator('a')).toHaveText('导数的悖论：一个瞬间里哪来的变化率');
	await expect(rows.nth(2).locator('a')).toHaveText('用几何推出求导公式');
	await expect(rows.nth(3).locator('a')).toHaveText('三角函数的导数（图解）');
	await expect(rows.nth(4).locator('a')).toHaveText('链式法则与乘法法则');
	await expect(rows.nth(5).locator('a')).toHaveText('欧拉数 e 有何特别？');
	await expect(rows.nth(6).locator('a')).toHaveText('隐函数求导在做什么');
	await expect(rows.nth(7).locator('a')).toHaveText('极限、洛必达与连续');
	await expect(rows.nth(8).locator('a')).toHaveText('（ε, δ）语言下的极限');
	await expect(rows.nth(9).locator('a')).toHaveText('洛必达法则');
	await expect(rows.nth(10).locator('a')).toHaveText('积分与微积分基本定理');
	await expect(rows.nth(11).locator('a')).toHaveText('面积和斜率有什么关系？');
	await expect(rows.nth(12).locator('a')).toHaveText('高阶导数');
	await expect(rows.nth(13).locator('a')).toHaveText('泰勒级数');
	await expect(rows.nth(14).locator('a')).toHaveText('泰勒级数的几何视角');
	// the series is complete: all sixteen rows link, so there is no planned row left to check

	// the roadmap's links are exactly the published chapters, in TOC order
	const tocHrefs = await page
		.locator('p.desc + ul a')
		.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
	expect(tocHrefs.length).toBeGreaterThan(0);
	const roadmapHrefs = await page
		.locator('.roadmap a.zh')
		.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
	expect(roadmapHrefs).toEqual(tocHrefs);

	await rows.nth(0).locator('a').click();
	await expect(page).toHaveURL(/\/calculus\/essence-of-calculus\.md$/);
	await expect(page.locator('article h1')).toHaveCount(1);
});

test('the calculus chapters form a walkable chain via the footer 下一章 link', async ({ page }) => {
	// slug → h1 text, in published order (row order of the roadmap)
	const chain: [string, string][] = [
		['essence-of-calculus', '微积分的本质'],
		['derivative-paradox', '导数的悖论'],
		['power-rule-geometry', '求导公式的几何'],
		['trig-derivative-geometry', '三角函数的导数'],
		['product-and-chain-rules', '乘法法则与链式法则'],
		['eulers-number', '费解的常数 e'],
		['implicit-differentiation', '隐函数求导'],
		['limits-and-continuity', '极限：把「越来越接近」'],
		['epsilon-delta-limits', '（ε, δ）语言'],
		['lhopitals-rule', '洛必达法则'],
		['integration', '积分与基本定理'],
		['area-and-slope', '面积和斜率'],
		['higher-order-derivatives', '高阶导数'],
		['taylor-series', '泰勒级数'],
		['taylor-geometric-view', '泰勒级数的几何视角'],
		['derivatives-as-transforms', '看导数的另一种方式']
	];

	await page.goto('/');
	await page.getByRole('link', { name: '微积分', exact: true }).click();
	await expect(page).toHaveURL(/\/calculus$/);
	await page.locator('.desc + ul a[href$="essence-of-calculus.md"]').click();

	const next = page.locator('li', { hasText: /^下一章：/ }).locator('a');
	for (const [index, [slug, title]] of chain.entries()) {
		await expect(page).toHaveURL(new RegExp(`/calculus/${slug}\\.md$`));
		await expect(page.locator('article h1')).toHaveCount(1);
		await expect(page.locator('article h1')).toContainText(title);

		if (index === chain.length - 1) {
			// the newest chapter must not point at one that does not exist yet
			await expect(next).toHaveCount(0);
			await expect(page.locator('li', { hasText: /^上一章：/ })).toContainText(chain[index - 1][1]);
			break;
		}

		await expect(next, `${slug} must link forward to ${chain[index + 1][0]}`).toHaveCount(1);
		await next.click();
	}
});

test('terminal lists and opens the calculus chapter (terminal-profiles wiring)', async ({
	page
}) => {
	await page.goto('/');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('derivative-paradox.md');
	await expect(page.locator('.terminal-host')).toContainText('power-rule-geometry.md');
	await expect(page.locator('.terminal-host')).toContainText('trig-derivative-geometry.md');
	await page.keyboard.type('open essence-of-calculus.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/essence-of-calculus\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open power-rule-geometry.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/power-rule-geometry\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open trig-derivative-geometry.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/trig-derivative-geometry\.md$/);
	// (the earlier `ls` has scrolled out of xterm's viewport by now — the next one re-lists the directory)
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('product-and-chain-rules.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open product-and-chain-rules.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/product-and-chain-rules\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('eulers-number.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open eulers-number.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/eulers-number\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('implicit-differentiation.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open implicit-differentiation.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/implicit-differentiation\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('limits-and-continuity.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open limits-and-continuity.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/limits-and-continuity\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('epsilon-delta-limits.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open epsilon-delta-limits.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/epsilon-delta-limits\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('lhopitals-rule.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open lhopitals-rule.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/lhopitals-rule\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('integration.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open integration.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/integration\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('area-and-slope.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open area-and-slope.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/area-and-slope\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('higher-order-derivatives.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open higher-order-derivatives.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/higher-order-derivatives\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('taylor-series.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open taylor-series.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/taylor-series\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('taylor-geometric-view.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open taylor-geometric-view.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/taylor-geometric-view\.md$/);
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('ls calculus/');
	await page.keyboard.press('Enter');
	await expect(page.locator('.terminal-host')).toContainText('derivatives-as-transforms.md');
	await openTerminal(page);
	await page.locator('.agent-terminal').click();
	await page.keyboard.type('open derivatives-as-transforms.md');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/calculus\/derivatives-as-transforms\.md$/);
});

test('every row of the shell shares one inline inset', async ({ page }) => {
	await page.goto('/');
	// regression guard: the theme switcher used to touch the viewport's right edge because only
	// the window and the banner carried the 0.5rem margin — header and footer did not
	const edges = await page.evaluate(() => {
		const box = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
		return {
			header: [Math.round(box('header').left), Math.round(box('header').right)],
			window: [Math.round(box('.terminal-shell').left), Math.round(box('.terminal-shell').right)],
			footer: [Math.round(box('.footer-main').left), Math.round(box('.footer-repo').right)],
			viewport: document.documentElement.clientWidth
		};
	});
	expect(edges.window[0]).toBeGreaterThan(0);
	expect(edges.header).toEqual(edges.window);
	expect(edges.footer[1]).toBe(edges.window[1]);
	expect(edges.header[0]).toBe(edges.viewport - edges.header[1]); // symmetric, not just padded on one side
});

test('the theme mark itself cycles the theme: taiji, then yang, then yin', async ({ page }) => {
	await page.goto('/');
	const button = page.getByRole('button', { name: /Colour theme:/ });
	const mark = page.locator('.ts-toggle svg');

	// one control, no popover and no leftover choice buttons; the glyph fills its 32px box
	await expect(button).toHaveCount(1);
	await expect(page.locator('header button')).toHaveCount(1);
	await expect(page.locator('.ts-options, .ts-btn')).toHaveCount(0);
	const box = await button.boundingBox();
	expect([Math.round(box!.width), Math.round(box!.height)]).toEqual([48, 48]); // hit box
	expect(Math.round((await mark.boundingBox())!.width)).toBe(32); // glyph

	// visual consistency: the avatar image and the taiji ink sit the same distance from their
	// own header edge (the avatar's 48px wrapper used to leave it 8px in, the mark 0px)
	const insets = await page.evaluate(() => {
		const rect = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
		const header = rect('header');
		const avatar = rect('.left img').left - header.left;
		const paths = [...document.querySelectorAll('.ts-toggle path')].map((p) =>
			p.getBoundingClientRect()
		);
		const mark = header.right - Math.max(...paths.map((p) => p.right));
		return { avatar, mark };
	});
	expect(Math.round(insets.avatar)).toBe(8);
	expect(Math.abs(insets.mark - insets.avatar)).toBeLessThanOrEqual(1);

	// the label names both the current choice and what the next click will do
	await expect(button).toHaveAttribute(
		'aria-label',
		/Colour theme: auto \(follows the system\) — click for light/
	);

	// auto: both lobes plus their fish eyes (an eye shares its colour class, so 2 paths each)
	await expect(mark.locator('path.yin')).toHaveCount(2);
	await expect(mark.locator('path.yang')).toHaveCount(2);
	await expect(mark.locator('path.edge')).toHaveCount(4);

	// click 1: the white (yang) half, still carrying the yin seed sown in it
	await button.click();
	await expect(page.locator('html')).not.toHaveClass(/dark/);
	await expect(button).toHaveAttribute('aria-label', /theme: light — click for dark/);
	await expect(mark.locator('path.yang')).toHaveCount(1); // the lobe
	await expect(mark.locator('path.yin')).toHaveCount(1); // its dot, one module wide
	await expect(mark.locator('path.edge')).toHaveCount(2); // both silhouettes outlined
	const lightDot = await mark.locator('path.yin').boundingBox();
	const lightLobe = await mark.locator('path.yang').boundingBox();
	expect(lightDot!.width).toBeLessThan(lightLobe!.width / 2); // the small path is the dot

	// click 2: the black (yin) half, mirrored — same composition, swapped colours
	await button.click();
	await expect(page.locator('html')).toHaveClass(/dark/);
	await expect(button).toHaveAttribute('aria-label', /theme: dark — click for auto/);
	await expect(mark.locator('path.yin')).toHaveCount(1);
	await expect(mark.locator('path.yang')).toHaveCount(1);
	await expect(mark.locator('path.edge')).toHaveCount(2);
	const darkDot = await mark.locator('path.yang').boundingBox();
	const darkLobe = await mark.locator('path.yin').boundingBox();
	expect(darkDot!.width).toBeLessThan(darkLobe!.width / 2);

	// click 3: wraps back to the whole taiji and to following the system
	await button.click();
	await expect(mark.locator('path.edge')).toHaveCount(4);
	await expect.poll(async () => page.evaluate(() => localStorage.getItem('theme'))).toBe('auto');
});

test('the shell owns the viewport: nothing outside it can scroll', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await page.getByRole('link', { name: '线性代数', exact: true }).click();
	const chapter = page.locator('.desc + ul a[href$="eigenvalues.md"]');
	await expect(chapter).toHaveCount(1);
	await chapter.click();
	await expect(page.locator('article h1')).toHaveCount(1);

	// a long article inside a short viewport: the document pane still scrolls on its own…
	const inner = await page.evaluate(() => {
		const pane = document.querySelector('.agent-docs') as HTMLElement;
		return pane.scrollHeight - pane.clientHeight;
	});
	expect(inner).toBeGreaterThan(200);

	// …while the page itself has no scrollable overflow, terminal hidden or shown
	const outer = () =>
		page.evaluate(() => {
			const root = document.documentElement;
			const app = document.querySelector('.app')!.getBoundingClientRect();
			return [
				root.scrollHeight - root.clientHeight,
				root.scrollWidth - root.clientWidth,
				Math.round(app.height) === window.innerHeight
			];
		});

	for (const state of ['hidden', 'shown'] as const) {
		if (state === 'shown') await page.locator('.term-toggle').click();
		await expect
			.poll(outer, { message: `outer overflow while the terminal is ${state}` })
			.toEqual([0, 0, true]);
	}

	// Playwright cannot grow a phantom toolbar, so pin the lock itself: the root is clipped and
	// carries no vh minimum (that min-height: 100vh was what pushed the shell past the visual
	// viewport on iOS Safari, where vh tracks the largest possible viewport).
	const rootLock = await page.evaluate(() => {
		const html = getComputedStyle(document.documentElement);
		const body = getComputedStyle(document.body);
		return [html.overflow, html.overflowX, html.overflowY, body.minHeight, body.overflow];
	});
	expect(rootLock[0]).toBe('hidden');
	expect(rootLock[3]).toBe('0px');

	// and dragging the page does not move it (iOS would otherwise rubber-band the whole shell)
	const before = await page.evaluate(() => [window.scrollX, window.scrollY]);
	await page.mouse.wheel(0, 600);
	await expect
		.poll(async () => page.evaluate(() => [window.scrollX, window.scrollY]))
		.toEqual(before);
});
