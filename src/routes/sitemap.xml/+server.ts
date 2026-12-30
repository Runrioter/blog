/// <reference types="vite/client" />
import type { RequestHandler } from './$types';

export const prerender = true;

// The site is deployed to GitHub Pages under /blog and served from the custom
// domain. Sitemap <loc> entries must be absolute, so the origin lives here.
const SITE_ORIGIN = 'https://www.megorich.com';

// Every +page.{svelte,svx} in the route tree becomes a sitemap entry — the
// same source of truth SvelteKit uses for routing, so the sitemap can never
// drift from the published pages (new articles/sections are picked up on the
// next build, no list to maintain).
const pageFiles = Object.keys(import.meta.glob('/src/routes/**/+page.{svelte,svx}'));

function routeFromFile(file: string): string {
	return file
		.replace(/^\/src\/routes/, '')
		.replace(/\/\([^)]*\)/g, '') // route groups don't appear in the URL
		.replace(/\/\+page\.(svelte|svx)$/, '')
		.replace(/^\//, '');
}

function escapeXml(value: string): string {
	return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export const GET: RequestHandler = () => {
	const base = __SVELTEKIT_PATHS_BASE__ ?? '';
	const urls = pageFiles
		.map(routeFromFile)
		.sort()
		.map((path) => `  <url><loc>${escapeXml(`${SITE_ORIGIN}${base}/${path}`)}</loc></url>`)
		.join('\n');

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
		{ headers: { 'content-type': 'application/xml; charset=utf-8' } }
	);
};
