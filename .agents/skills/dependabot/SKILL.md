---
name: dependabot
description: Review and merge GitHub dependabot dependency-update PRs — check staleness and conflicts, read the changelog, classify each update (safe / needs adaptation / incompatible), run the full validation gates, refactor for breaking changes when feasible, and file a report in the vault for severe breakage. Use when dependabot opens a PR or when asked to audit, review, or merge dependency updates.
---

# Dependabot PR review & merge

Dependabot opens daily `dependencies`-labelled PRs (`.github/dependabot.yml`, npm ecosystem). Nothing is merged without the full validation gates and a classification decision.

## 1. Discover

```sh
gh pr list --state open --label dependencies
```

## 2. Audit each PR (decision pipeline)

```sh
gh pr view <n> --json title,body,mergeable,mergeStateStatus,headRefName
gh pr diff <n> --name-only        # must be only package.json + package-lock.json
```

Decide, in order:

1. **Scope** — PR must touch only `package.json`/`package-lock.json`. Anything else: require the human, do not merge.
2. **Staleness** — compare the PR's target version against the version already resolved in `main`'s lockfile (`node -p "require('./package-lock.json').packages['node_modules/<pkg>'].version"`). If the target is **≤ the installed version**, the PR is stale (the baseline moved past it — common after major upgrades like the kit 2→3 jump). **Close with a comment**; do not rebase.
3. **Conflict** — `mergeable=CONFLICTING` on a _fresh_ PR: ask for a rebase (`gh pr comment <n> --body "@dependabot rebase"`), poll `mergeable` until `CLEAN` (or ~5 min timeout); if it stays dirty, close with a comment.
4. **Breaking analysis** — read the release notes from the PR body (dependabot embeds them) or `gh release view <pkg> --repo <owner>/<repo>`. A **major** bump, an `engines` change, or any note touching APIs we use ⇒ breaking candidate. Cross-check the pinned constraints in AGENTS.md (e.g. typescript `~6.0.3` — TS 7 breaks svelte-check; xterm 6 removed `wordWrap`; node ≥22.17 for kit 3).
5. **Classify**:
   - **safe** — patch/minor with no breaking notes → verify + merge.
   - **adapt** — breaking but our codebase can be refactored (or config can absorb it) → refactor on the PR branch, verify, merge. Update AGENTS.md gotchas if the change teaches a durable constraint.
   - **report** — severe incompatibility / would require changes we should not make unilaterally → leave the PR open, summarize it in a comment, and file a report (below).

## 3. Verify + merge

```sh
gh pr checkout <n>          # or: git fetch origin pull/<n>/head && git checkout -b dp-<n> FETCH_HEAD
npm ci
make preflight              # check, lint, unit, e2e, build, BASE_PATH build, ci-engine-check
gh pr merge <n> --squash --delete-branch
```

- Always `make preflight` (the BASE_PATH deploy-shape build and e2e are the deploy guard). If preflight fails on the unmodified PR branch, **stop** and triage: the change is not safe.
- **Playwright browser revs**: upgrading `@playwright/test` (or any package that bundles browser revisions) makes e2e fail with `Executable doesn't exist at …/chromium_headless_shell-<rev>/… Please run npx playwright install`. That is an environment step, not a code failure: run `npx playwright install` (or `… install chromium`), then re-run `make preflight`. Do this right after `npm ci` when the upgrade touches Playwright.
- After each merge: `git switch main && git pull && npm ci` so the next PR diffs against the fresh baseline. `npm ci` re-links the runtimes, so re-check the browser cache (`ls ~/Library/Caches/ms-playwright/`) when a follow-up PR also touches Playwright.
- Merge **one PR at a time**, lowest-risk first; watch for lockfile cascade conflicts (later PRs may need a dependabot rebase after an earlier merge).
- Never force-push, never merge with failing checks, never use admin-merge to bypass CI.

### Dev-server collision (ENOTEMPTY during `npm ci`) — verified 2026-12-04

`npm ci` wipes `node_modules` with rmdir-based deletes, but a running `vite dev`
keeps rewriting two spots inside it: `node_modules/.vite/` (dep-optimizer cache +
the per-project command lock `node_modules/.vite/lock/*.json`) and `node_modules/$app`
(SvelteKit sync's virtual package — the root tsconfig `extends "$app/tsconfig"`).
The wipe then fails mid-rmdir with `ENOTEMPTY: directory not empty` — which path
you hit is a race (observed: `.vite/lock` first, `$app` on retry). Branch
switches make it worse: checkout rewrites package.json/lock, so vite re-optimizes
and svelte-kit re-syncs at peak activity — exactly when `npm ci` starts.

- **Preferred: never touch the user's server — verify in a separate worktree.**
  ```sh
  git fetch origin pull/<n>/head
  git worktree add --detach /tmp/dp-<n> FETCH_HEAD
  cd /tmp/dp-<n> && npm ci && make preflight   # own node_modules; playwright browsers are shared
  gh pr merge <n> --squash --delete-branch     # merge side is GitHub-side, works from anywhere
  git worktree remove /tmp/dp-<n> --force
  ```
- **If you must stop it in place, the graceful way is SIGTERM** (what bare `kill`
  sends). Vite's dev server registers `closeServerAndExit` for SIGTERM:
  `await server.close()` → `process.exit()`, and the exit path releases the command
  lock. Verified: SIGTERM to the vite PID or to the `npm run dev` wrapper both tear
  down the whole tree and free port 5173; an orphaned vite (ppid=1) takes a direct
  SIGTERM on its own PID.
  ```sh
  pkill -TERM -f "[v]ite dev"          # the [v] bracket is REQUIRED: a bare
                                       # pattern also matches the calling shell's
                                       # own command line (self-match — this once
                                       # killed the wrong process mid-verification)
  lsof -ti :5173 | xargs -r kill -TERM # port-based alternative, pattern-proof
  ```
- Don't jump to SIGKILL: it skips cleanup. A leftover lock JSON is harmless anyway —
  the next `vite dev` start deletes locks whose recorded PID is dead
  (`scanCommandLocks` → `isProcessAlive`), so no manual `rm` of `node_modules/.vite`.
- After stopping the server to verify, tell the user to restart `npm run dev`.

## 4. Severe-incompatibility report

When a dependency cannot be adopted without unacceptable disruption:

1. Write the report as a vault note via the `obsidian` MCP server (never reaches the site):
   `journal/dependabot-<pkg>-report.md` — kebab-case and **no date in the filename**: the `notes` skill owns vault naming (time lives in frontmatter, not in the name), so this skill never overrides it. Example: `journal/dependabot-typescript-7-report.md`. Frontmatter per that contract (`title`, `draft: true`, `created`, `updated`).
2. Report contents: PR number, package, version span, breaking summary (release-note excerpts), impact on this repo (files/components affected), options (pin, wait for a compatible release, swap dependency), and a recommendation.
3. Leave the PR open with a comment summarizing the blocker; mention the report path.

## 5. Batch conventions

- Process oldest PRs first; close stale ones before rebasing fresh ones so dependabot's rebases land on a settled baseline.
- Purge decision ownership: you may close **stale** PRs and merge **safe** ones autonomously; anything requiring **adapt** or **report** is surfaced to the user (report in chat + vault), even if you proceed with the trivial version of it.
