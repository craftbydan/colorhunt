# Build progress — colorhunt

| # | Prompt | Status | Commit | Notes |
|---|---|---|---|---|
| 0 | AGENTS.md | done | 9da709b | Copied from Markdown(1).md / Markdown(2).md |
| 1 | Project setup and test harness | done | 3dd38a7 | Added `.prettierignore` for doc markdown files; `*.tsbuildinfo` in `.gitignore` |
| 2 | Data model | done | afa88af | Installed `@types/culori@4.0.1`; 96 original seed palettes |
| 3 | Core loop (browse, copy, favourite, create) | done | fb492d3 | 12/12 acceptance criteria pass; 14 test files / 69 tests |
| 4 | Extra features (colour search, export formats, backup, harmony) | in_progress | — | |
| 5 | Design pass (responsive at 390px and 1440px, light and dark) | pending | — | |
| 6 | Testing and hardening | pending | — | |
| 7 | Run locally | pending | — | |

## What exists now
- Data layer (`src/lib/hex.ts`, `src/lib/color.ts`, `src/data/tags.ts`, `src/db/schema.ts`, `src/db/db.ts`, `src/db/palettes-repo.ts`, `src/db/favorites-repo.ts`, `src/data/seed-palettes.json`, `src/data/seed.ts`).
- Core loop UI & helpers:
  - `src/lib/clipboard.ts` (`copyText`), `src/lib/palette-filter.ts` (`filterPalettes`, `parseBrowseParams`, `resolveFavorites`, `seedToPalette`, `customToPalette`)
  - `src/components/AppShell.tsx`, `src/components/PaletteCard.tsx`
  - `src/routes/BrowsePage.tsx`, `src/routes/LibraryPage.tsx`, `src/routes/EditorPage.tsx`
  - `src/App.tsx` (exports `routes` + `App`)
- Routes: `/`, `/library` (`?tab=favourites|mine`), `/palettes/new`, `/palettes/:id/edit`.
- `npm run check` passes (14 test files, 69 tests).

## Waiting on you
None — 100% local-only app with no API keys, accounts, or external services required.

## Deviations
- Copied `Markdown(1).md` to `AGENTS.md` and `Markdown(2).md` to `prompts.md`.
- `typescript` pinned to `6.0.3` (peer range of `typescript-eslint@8.79.0`).
- `eslint` / `@eslint/js` pinned to `9.39.5` (peer range of `eslint-plugin-jsx-a11y@6.10.2`).
- `@testing-library/jest-dom` pinned to `6.9.1` (6.10.0 is deprecated on npm).
- Added `.prettierignore` ignoring doc markdown files.
- Installed `@types/culori@4.0.1`.
