// AGENTS.md context: client error hook (kit loads src/hooks.client.ts only in
// the browser). Its one job here is the mid/post-deploy stale-bundle crash:
// a tab that loaded before a release navigates client-side into route chunks
// whose hashed files the deploy already replaced, and the dynamic import
// throws. One full reload per path picks the fresh bundle up (the same tab
// otherwise sits on an error screen — the "500" users reported after the
// pi-packages release); the per-path sessionStorage guard stops a genuinely
// broken page from reloading forever. Layout-level `updated` detection covers
// the calmer half of the problem (banner + hard-navigation once a new build is
// polled); this hook catches races where the import fails before any check.

import type { HandleClientError } from '@sveltejs/kit/hooks';

const STALE_BUNDLE =
	/dynamically imported module|Importing a module script failed|error loading dynamically|Failed to fetch/i;

export const handleError = (({ error }) => {
	const message = error instanceof Error ? error.message : String(error);
	if (STALE_BUNDLE.test(message)) {
		const key = `stale-reload:${location.pathname}`;
		if (!sessionStorage.getItem(key)) {
			sessionStorage.setItem(key, '1');
			location.reload();
			return;
		}
	}
	console.error(error);
}) satisfies HandleClientError;
