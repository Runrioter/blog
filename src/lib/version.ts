/**
 * The status bar shows kit's build version (`$app/env` → `version`), which is whatever
 * `config.kit.version.name` was set to at build time (see vite.config.ts: the commit sha, so CI
 * re-runs never false-positive on a new version) — but kit's own default is `String(Date.now())`.
 *
 * `Number.parseInt` cannot tell those apart: it happily turns the leading hex digits of a sha like
 * `9589e8ec…` into `9589`, which then formats as `1970-01-01`. Only a bare 13-digit value is an
 * epoch-milliseconds build stamp; anything else is shown as the short build id.
 */
export function versionLabel(value: string): string {
	return /^\d{13}$/.test(value)
		? new Date(Number(value)).toISOString().slice(0, 10)
		: value.slice(0, 7);
}
