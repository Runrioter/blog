---
name: visual-check
description: Visually verify the running blog site — build, start preview, drive it with a reusable Playwright probe (navigate, wait, click, type, hover, eval), screenshot, and clean up. Use after UI/layout/styling/terminal changes, or to confirm a visual bug (clipping, black bands, seams, hover states) is fixed.
---

# Visual check

Loop: **build → preview → probe/screenshot → read screenshot → cleanup**.

## 1. Build (required)

```sh
npm run build                                  # dev shape
# or the deployed shape:
BASE_PATH="/<repo>" npm run build
```

`vite preview` serves `build/` and **refuses to start without a successful build** — a missing or half-finished build shows up as `ERR_CONNECTION_REFUSED`. If you changed source since the last build, build again before previewing.

## 2. Preview

```sh
(npm run preview -- --port 4173 >/tmp/preview.log 2>&1 &)   # add BASE_PATH=… to check the deploy shape
sleep 3
```

**Restart preview after every rebuild.** A long-lived `vite preview` keeps serving the previous
build's hashed entry chunk, so the page loads but hydration dies
(`Failed to fetch dynamically imported module …/entry/app.<hash>.js`) and every click/type/drag
probe silently does nothing. `pkill -f "vite preview"` before starting it again.

## 3. Probe + screenshot

```sh
node .agents/skills/visual-check/scripts/shot.mjs \
  --url /ai/basics \
  --screenshot /tmp/shot.png \
  --wait ".terminal-host .xterm-rows > div" \
  [--hover ".breadcrumb .crumb"] \
  [--click "selector" --click "selector"] \
  [--type "open about" --type-into ".agent-terminal" --press Enter] \
  [--eval "document.querySelectorAll('.breadcrumb a').length"] \
  [--base /blog] [--width 1280 --height 720]
```

The probe navigates (exits 1 on a failed status), applies waits/clicks/types/hover, prints each `--eval` result, saves the screenshot, and closes. Read the screenshot and judge the actual claim.

**Article routes need the `.html` suffix under preview.** Their URLs end in `.md`, and preview then
answers `/ai/basics.md` with `Content-Type: text/markdown` — Chromium _downloads_ the response, so
the probe gets a blank page (no title, no elements, no error). Probe articles as
`--url /ai/basics.md.html` (`<route>.md.html`); section landings and `/` stay bare. Scroll first,
too: `boundingBox()` does not scroll, so a mouse drag on an off-screen element hits nothing — use
`scrollIntoViewIfNeeded()` (or an `--eval "…scrollIntoView()"`) before measuring/clicking.

## 4. What to assert (known failure classes in this repo)

- Terminal pane: grid fills the pane (compare `.xterm-screen` size vs `.terminal-host` via `--eval`); text wraps at the edge, never clipped; no black band below the prompt.
- Two-pane shell: exactly one terminal frame; divider present between panes; macOS chrome (dots/title/round corners) intact.
- Links: print computed `href`s — the base prefix must appear **exactly once** (`/blog/ai`, never `/blog/blog/ai`).
- Hover/focus affordances: assert computed color (`--eval "getComputedStyle(document.querySelector('.crumb')).color"` after `--hover`), don't guess from pixels.
- Mobile: `--width 390 --height 844` — panes stack, divider hidden, no horizontal overflow.
- Empty terminal on a **dev-server** probe plus `504 Outdated Optimize Dep` for `@xterm_xterm.js`
  in the console: that is Vite's dep cache gone stale (config edits or an install under a live
  server), not an app bug — restart that server; the preview build is unaffected.
- A row locator resolving but "not visible": rows render before the pane has height — wait on
  `document.querySelectorAll('.xterm-rows > div').length` via `waitForFunction` instead of
  `waitForSelector(…, { state: 'visible' })`.

## 5. Cleanup

```sh
kill <preview-pid>; rm -f /tmp/shot*.png ./*.mjs   # kill what YOU started, by PID
lsof -nP -iTCP:4173 -sTCP:LISTEN                   # must print nothing
lsof -nP -iTCP:5173 -sTCP:LISTEN                   # must print nothing (the user's own server)
```

Kill by the PID you recorded when starting preview — not a blanket `pkill -f "vite preview"`, and
**never** touch 5173: a detached server keeps running after the session, invisible in the
developer's terminal, and vite's single-instance guard then refuses their `npm run dev`
("Found another Vite dev process … (PID …)"). If you must use a live dev server instead of
preview, start your own on a scratch port (`npm run dev -- --port 5199`) and stop it yourself.

If the source tree changed during the session, rebuild so the next preview reflects reality.

## Division of labor

The e2e suite (`e2e/demo.test.ts`) encodes the durable regressions (fit dims, no ballooning, divider drag, breadcrumb nav/hover, link-click echo). Use this screenshot loop for what assertions can't express — and when a fix proves itself out, promote it to an e2e test.
