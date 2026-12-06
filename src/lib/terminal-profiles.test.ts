import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { shellTerminalProfile as profile } from './terminal-profiles';

/**
 * The virtual filesystem in the terminal mirrors the real route tree (see AGENTS.md,
 * "Route/URL naming contract"). Nothing else enforces that — this test does: adding,
 * renaming or deleting a route without updating `terminal-profiles.ts` goes red here.
 */

const ROUTES_DIR = fileURLToPath(new URL('../routes/', import.meta.url));
const GROUP = '(tutorials)';

const subDirectories = (dir: string): string[] =>
	readdirSync(path.join(ROUTES_DIR, dir), { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name);

const sections = subDirectories(GROUP).filter((name) => !name.startsWith('.'));
const articles = sections.flatMap((section) =>
	subDirectories(path.join(GROUP, section))
		.filter((name) => name.endsWith('.md'))
		.map((name) => `${section}/${name}`)
);
const rootArticles = subDirectories('.').filter((name) => name.endsWith('.md'));

describe('terminal profile mirrors the route tree', () => {
	it('finds the routes it expects to find (guards the scanner itself)', () => {
		expect(sections.length).toBeGreaterThanOrEqual(5);
		// the scanner must see both generated (.svx) and hand-written (.svelte) articles
		expect(articles).toEqual(expect.arrayContaining(['ai/basics.md', 'css/bfc.md']));
		expect(rootArticles).toContain('about.md');
	});

	it.each(articles)('lists, describes and opens %s', (route) => {
		const [section, file] = route.split('/');
		expect(profile.dirs[`/${section}`]).toContain(file);
		// `cat <dir>/<name>` blurb — key drops the .md suffix, like every other entry
		expect(profile.files[`/${section}/${file.replace(/\.md$/, '')}`]).toBeTruthy();
		expect(profile.internalRoutes[file]).toBe(route);
		expect(profile.internalRoutes[`/${route}`]).toBe(route);
	});

	it.each(rootArticles)('exposes the root article %s', (file) => {
		expect(profile.dirs['/']).toContain(file);
		expect(profile.internalRoutes[file]).toBe(file);
		expect(profile.internalRoutes[`/${file}`]).toBe(file);
	});

	it.each(sections)('has a `%s` directory on the tree', (section) => {
		expect(profile.dirs['/']).toContain(section);
		expect(profile.dirs['/topics']).toContain(section);
		expect(profile.internalRoutes[section]).toBe(section);
		expect(profile.internalRoutes[`/${section}`]).toBe(section);
	});

	it('does not keep routes that no longer exist', () => {
		const real = new Set<string>([...articles, ...rootArticles, ...sections, '']);
		for (const target of Object.values(profile.internalRoutes)) {
			expect(real.has(target), `internalRoutes points at a missing route: ${target}`).toBe(true);
		}
	});

	it('keeps terminal hints short enough for a narrow grid', () => {
		// xterm re-splits already-wrapped lines when a font-settle refit narrows the grid
		expect(profile.hint.length).toBeLessThanOrEqual(40);
		for (const line of profile.introLines('2026-01-01')) {
			expect(line.length).toBeLessThanOrEqual(48);
		}
	});
});
