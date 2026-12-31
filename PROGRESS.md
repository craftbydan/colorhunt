# Build progress — colorhunt

| # | Prompt | Status | Commit | Notes |
|---|---|---|---|---|
| 0 | AGENTS.md | done | 9da709b | Copied from Markdown(1).md / Markdown(2).md |
| 1 | Project setup and test harness | done | 3dd38a7 | Added `.prettierignore` for doc markdown files; `*.tsbuildinfo` in `.gitignore` |
| 2 | Data model | done | afa88af | Installed `@types/culori@4.0.1`; 96 original seed palettes |
| 3 | Core loop (browse, copy, favourite, create) | in_progress | — | |
| 4 | Extra features (colour search, export formats, backup, harmony) | pending | — | |
| 5 | Design pass (responsive at 390px and 1440px, light and dark) | pending | — | |
| 6 | Testing and hardening | pending | — | |
| 7 | Run locally | pending | — | |

## What exists now
- Data layer complete (15 files, 43 tests):
  - `src/lib/hex.ts`: `Hex`, `normalizeHex`, `isHex`
  - `src/lib/color.ts`: `deltaE2000`, `lightness`, `contrastRatio`, `readableTextOn`
  - `src/data/tags.ts`: `TAGS`, `Tag`, `TAG_LABELS`, `isTag`
  - `src/db/schema.ts`: zod schemas, `Palette`, `CustomPalette`, `Favorite`, `SeedPalette`, `MAX_NAME_LENGTH`, `MAX_TAGS`, `RepoError`
  - `src/db/db.ts`: Dexie v1 `ColorHuntDB`, `createDb`, `db`, `resetDb`
  - `src/db/palettes-repo.ts`: CRUD + transactional delete with favourite
  - `src/db/favorites-repo.ts`: `listFavorites`, `addFavorite`, `removeFavorite`, `toggleFavorite`
  - `src/data/seed-palettes.json` & `src/data/seed.ts`: 96 original palettes (`s-001`–`s-096`), 8 anchored per tag
- `src/App.tsx` is still the placeholder. `npm run check` passes (8 test files, 46 tests).

## Waiting on you
None — 100% local-only app with no API keys, accounts, or external services required.

## Deviations
- Copied `Markdown(1).md` to `AGENTS.md` and `Markdown(2).md` to `prompts.md`.
- `typescript` pinned to `6.0.3` (peer range of `typescript-eslint@8.79.0` is `>=4.8.4 <6.1.0`).
- `eslint` / `@eslint/js` pinned to `9.39.5` (peer range of `eslint-plugin-jsx-a11y@6.10.2` is `^3–^9`).
- `@testing-library/jest-dom` pinned to `6.9.1` (6.10.0 is deprecated on npm).
- Added `.prettierignore` ignoring doc markdown files so `npm run format:check` passes.
- Installed `@types/culori@4.0.1` (`culori@4.0.2` does not ship TS definitions).
