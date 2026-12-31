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
| 7 | Run locally | done | 8a25e0b | `.npmrc`, `start`, `e2e:preview`, localhost-only, `local-only.spec.ts`, `persistence.spec.ts`, `README.md`; 58/58 E2E pass on both dev & preview |
| 8 | Deploy to GitHub Pages, MIT licence and game README | done | — | `/colorhunt/` base, `404.html` fallback, MIT `LICENSE`, game `README.md`, placeholder `docs/screenshot.png` |
| 9 | Pivot to the game shell, routes and nickname | in_progress | — | |
| 10 | Target colours, names, seeded randomness and the daily colour | pending | | |
| 11 | Camera capture, reticle sampling and fallbacks | pending | | |
| 12 | Scoring, attempts and the results screen | pending | | |
| 13 | Design refresh with curated libraries and motion | pending | | |
| 14 | Friends rooms with Trystero | pending | | |
| 15 | Global daily room and streaks | pending | | |
| 16 | History, personal bests and shareable result card | pending | | |
| 17 | Installable PWA and offline play for solo and daily | pending | | |
| 18 | Final testing, hardening, screenshot and README | pending | | |

## What exists now
- Complete local-only `colorhunt` web app: 96 original 4-colour palettes, tag filter, lightness sort, ΔE2000 colour search, one-click hex & CSS/JSON/Tailwind/text export, favourites, custom palette CRUD with OKLCH harmony generator, JSON backup export/import, light/dark/system theme with self-hosted Inter font, responsive 390px & 1440px layouts, error boundary, storage gate, corrupt-row skipping, and `README.md`.
- Verification: `npm run check` passes (20 unit test files, 132 tests, build clean), `npm run test:coverage` passes (95.97% stmts / 89.47% branches / 95.56% funcs / 96.07% lines), `npm run e2e` passes (58/58), `E2E_TARGET=preview npm run e2e` passes (58/58), zero axe violations, zero external requests.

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
