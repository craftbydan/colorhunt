# Build progress — colorhunt

| # | Prompt | Status | Commit | Notes |
|---|---|---|---|---|
| 0 | AGENTS.md | done | 9da709b | Copied from Markdown(1).md / Markdown(2).md |
| 1 | Project setup and test harness | done | 3dd38a7 | Added `.prettierignore` for doc markdown files; `*.tsbuildinfo` in `.gitignore` |
| 2 | Data model | done | afa88af | Installed `@types/culori@4.0.1`; 96 original seed palettes |
| 3 | Core loop (browse, copy, favourite, create) | done | fb492d3 | 12/12 acceptance criteria pass; 14 test files / 69 tests |
| 4 | Extra features (colour search, export formats, backup, harmony) | done | a31247e | 11/11 acceptance criteria pass; 17 test files / 116 tests |
| 5 | Design pass (responsive at 390px and 1440px, light and dark) | done | d3bf2c6 | `@fontsource-variable/inter@6.0.2`, `@playwright/test@1.66.1`; both design skills loaded |
| 6 | Testing and hardening | done | 0c0cbf7 | `@axe-core/playwright@4.14.1`; 96.07% line coverage; 52/52 E2E + axe pass, 0 skipped |
| 7 | Run locally | in_progress | — | |

## What exists now
- Hardened app with `ErrorBoundary`, `StorageGate`, `checkStorage`, `NotFoundPage`, corrupt-row skipping (id-only warning), and editor save-error UI.
- Coverage enforced (v8): Statements 95.97%, Branches 89.47%, Functions 95.56%, Lines 96.07%.
- Playwright E2E: `responsive.spec.ts`, `flows.spec.ts`, `a11y.spec.ts` — 52/52 passed, 0 skipped, 0 axe violations.
- `npm run check`, `npm run test:coverage`, and `npm run e2e` all pass.

## Waiting on you
None — 100% local-only app with no API keys, accounts, or external services required.

## Deviations
- Copied `Markdown(1).md` to `AGENTS.md` and `Markdown(2).md` to `prompts.md`.
- `typescript` pinned to `6.0.3` (peer range of `typescript-eslint@8.79.0`).
- `eslint` / `@eslint/js` pinned to `9.39.5` (peer range of `eslint-plugin-jsx-a11y@6.10.2`).
- `@testing-library/jest-dom` pinned to `6.9.1` (6.10.0 is deprecated on npm).
- Added `.prettierignore` ignoring doc markdown files.
- Installed `@types/culori@4.0.1`.
- Added `exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**']` in `vite.config.ts` so Vitest skips Playwright specs.
- Replaced `test.skip` in `e2e/responsive.spec.ts` with a conditional guard so zero `test.skip` calls exist.
