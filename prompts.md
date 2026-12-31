# colorhunt — prompt pack

## Prompt 1: Project setup and test harness

### Context
colorhunt is a single-user, local-only personal colour-palette web app inspired by the function of colorhunt.co: browse palettes, save favourites, make your own 4-colour palettes, one-click copy hex. There is no backend, auth, payments, ads, analytics or runtime network calls. Planned stack: Vite + React 19 + TypeScript (strict) + React Router (imports from `react-router`) + Tailwind CSS 4 (`@tailwindcss/vite`) + Dexie (IndexedDB) + culori + zod. Tests use Vitest + Testing Library + fake-indexeddb. Conventions: code says `color`, UI copy says "colour"; hex is uppercase `#RRGGBB`; named exports only; tests sit next to source and query by role/name.

Repo state: empty except `AGENTS.md`, `prompts.md` and `.env.example` at the root. If `AGENTS.md` is missing, stop and ask me to paste it. Node ≥ 22.12 and npm are installed.

### Goal
A Vite + React + TypeScript app that shows a Tailwind-styled page with an `h1` "colorhunt". Type-check, lint, format-check, unit tests and build all pass. Every runtime library used in later prompts is installed. One test proves that jsdom, Testing Library, jest-dom and fake IndexedDB work together.

### Needs from you
- Run `node -v` and confirm it prints v22.12.0 or higher. If not, tell me before I continue.
- Network access to the npm registry.
- Nothing else.

### Use these (pinned)
Resolution protocol: for each package run `npm view <pkg> version peerDependencies` first. Install with `npm install --save-exact` (`-D` for dev). Never use `--force` or `--legacy-peer-deps`. If peers conflict or a package is missing, stop and report the exact error.
- Runtime: `react@19`, `react-dom@19`, `react-router@8` (do not install `react-router-dom`), `dexie@4`, `dexie-react-hooks` (release whose peers accept dexie 4 and react 19), `culori@4` (if `tsc` later reports missing types, add `@types/culori`), `zod@4`, `lucide-react` (latest stable).
- Build: `vite@8` (8.4.6 was the latest when this pack was written), `@vitejs/plugin-react` (release whose peers accept vite 8), `tailwindcss` and `@tailwindcss/vite` (4.x, identical exact version), `typescript` (highest version allowed by `npm view typescript-eslint peerDependencies.typescript`), `@types/react@19`, `@types/react-dom@19`.
- Test: `vitest` (release whose peers accept vite 8) and `@vitest/coverage-v8` (identical exact version), `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event@14`, `@testing-library/jest-dom@6`, `fake-indexeddb`.
- Lint/format: `eslint` (the highest major accepted by typescript-eslint, eslint-plugin-react-hooks and eslint-plugin-jsx-a11y), `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier`, `globals`, `prettier@3`.

### Build
Create these 14 files by hand. Do not run create-vite, so no scaffold leftovers appear. `package-lock.json` is generated and not counted.
1. `package.json`: name `colorhunt`, `private: true`, `type: "module"`, `engines.node: ">=22.12.0"`. Scripts exactly: `dev` = `vite`; `build` = `tsc -b && vite build`; `preview` = `vite preview`; `typecheck` = `tsc -b`; `lint` = `eslint .`; `lint:fix` = `eslint . --fix`; `format` = `prettier --write .`; `format:check` = `prettier --check .`; `test` = `vitest run`; `test:watch` = `vitest`; `test:coverage` = `vitest run --coverage`; `check` = `npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build`.
2. `vite.config.ts`: React and Tailwind plugins; `server: { port: 5173, strictPort: true }`; Vitest block (set it up per the installed Vitest's docs) with environment `jsdom`, `globals: false`, `setupFiles: ['./src/test/setup.ts']`, `restoreMocks: true`.
3. `tsconfig.json` (references), `tsconfig.app.json` (include `src`; `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `resolveJsonModule`, `jsx: react-jsx`, `types: ["vite/client"]`), `tsconfig.node.json` (include `vite.config.ts`).
4. `eslint.config.js`: flat config. Ignore `dist`, `coverage`, `test-results`, `playwright-report`. Use `@eslint/js` recommended, typescript-eslint recommended, react-hooks and jsx-a11y recommended (use each plugin's flat-config preset as documented for the installed version), `eslint-config-prettier` last. Add rules `@typescript-eslint/no-explicit-any: error` and `no-console: ['error', { allow: ['warn', 'error'] }]`.
5. `.prettierrc.json`: `semi: false`, `singleQuote: true`, `trailingComma: "all"`, `printWidth: 100`.
6. `.gitignore`: `node_modules`, `dist`, `coverage`, `test-results`, `playwright-report`, `.env`, `.env.local`, `*.local`, `.DS_Store`.
7. `index.html`: `lang="en"`, title `colorhunt`, viewport meta, `<div id="root">`, module script to `/src/main.tsx`. No external URLs.
8. `src/main.tsx`: `createRoot` + `StrictMode`, imports `./index.css`, renders `App`.
9. `src/App.tsx`: renders `<main>` with `<h1>` "colorhunt" and a paragraph "Your personal palette library." Use Tailwind classes `text-2xl font-bold` on the h1.
10. `src/index.css`: only `@import "tailwindcss";`.
11. `src/test/setup.ts`: imports `@testing-library/jest-dom/vitest` and `fake-indexeddb/auto`; calls Testing Library `cleanup` in `afterEach` (needed because globals are off).
12. `src/App.test.tsx`: renders `App`; expects `getByRole('heading', { level: 1, name: 'colorhunt' })`.
13. `src/test/harness.test.ts`: opens a throwaway Dexie database `harness-test`, puts and gets one row, then deletes the database; asserts the round trip. Also asserts `userEvent.setup()` and `@testing-library/jest-dom` matchers are usable (for example `expect(document.body).toBeInTheDocument()`).

### Do NOT
- Do not create `tailwind.config.js`, `postcss.config.js` or any `@tailwind base/components/utilities` directive.
- Do not install `react-router-dom`, Jest, Next.js, any CSS framework other than Tailwind, or any package not listed above.
- Do not add routes, components, DB code or palettes yet.
- Do not use `--force`, `--legacy-peer-deps`, `any` or `@ts-ignore`.
- Do not write to `AGENTS.md`, `prompts.md` or `.env.example`.

### Acceptance criteria
- [ ] With `npm run dev` running, `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/` prints `200`, and http://localhost:5173 shows a bold "colorhunt" heading.
- [ ] Failure case: while the first dev server runs, a second `npm run dev` exits non-zero with a port-in-use message and does not start on 5174.
- [ ] `npm run typecheck` exits 0. Failure case: adding `const n: number = 'a'` to `src/App.tsx` makes it exit non-zero; revert it.
- [ ] `npm run lint` exits 0. Failure case: adding an unused variable, or `const x: any = 1`, makes it exit non-zero; revert it.
- [ ] `npm run test` reports 3 passing tests in 2 files (`App.test.tsx`, `harness.test.ts`). Failure case: changing the h1 text to "colourhunt" makes `App.test.tsx` fail; revert it.
- [ ] `npm run format:check` exits 0. Failure case: adding trailing spaces or double quotes to `src/App.tsx` makes it exit non-zero; run `npm run format` to fix.
- [ ] `npm run build` exits 0, and `dist/assets/*.css` contains the `font-bold` rule. Failure case: `ls tailwind.config.js postcss.config.js` reports both missing.
- [ ] `grep -rEn "https?://" src index.html` prints nothing.
- [ ] `package.json` has no `^` or `~` in any dependency version.

### Verify
```bash
node -v                                  # v22.12.0 or higher
npm install                              # exits 0, creates package-lock.json
npm run typecheck && npm run lint && npm run format:check   # all exit 0
npm run test                             # Test Files 2 passed, Tests 3 passed
npm run build                            # exits 0, writes dist/
grep -c "font-bold" dist/assets/*.css    # prints 1 or more
grep -nE '"[~^]' package.json            # prints nothing
npm run dev                              # prints Local: http://localhost:5173/
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5173/    # 200 (second terminal)
```
Open http://localhost:5173: you see "colorhunt" and "Your personal palette library." in a sans-serif font.

### Leaves behind
- The 14 files above plus `package-lock.json` and `node_modules/`.
- All later-prompt runtime libraries are installed with exact versions.
- `npm run check` is green.
- A repo with no routes, DB or UI beyond the placeholder page.

---

## Prompt 2: Data model

### Context
colorhunt is a single-user, local-only personal colour-palette web app (browse bundled palettes, favourites, own 4-colour palettes, one-click copy hex). No backend, auth, payments, ads, analytics or network calls. Stack: Vite + React 19 + TypeScript strict + Tailwind 4 + Dexie (IndexedDB) + culori + zod; tests use Vitest + Testing Library + fake-indexeddb (`src/test/setup.ts` already imports `fake-indexeddb/auto` and jest-dom, and runs `cleanup`). Conventions: code says `color`, UI copy says "colour"; hex is uppercase `#RRGGBB`; named exports only; tests sit next to source; `globals` is off, so import `describe/it/expect/vi` from `vitest`.

Repo state after prompt 1: Vite app with `App.tsx` placeholder; commands `npm run typecheck|lint|format:check|test|build|check` work. Dependencies (dexie 4, dexie-react-hooks, culori, zod 4, lucide-react, vitest, etc.) are already installed with exact versions. If any is missing from `package.json`, install it with `npm install --save-exact` and tell me.

### Goal
A fully tested, UI-free data layer. It has hex and colour helpers, zod schemas and types, a Dexie database with `customPalettes` and `favorites`, repository functions, and a bundled seed library of 96+ original palettes.

### Needs from you
Nothing required. Optional: tell me any theme you want the seed palettes to lean toward. Otherwise I use the 12 tags: pastel, vivid, muted, warm, cool, earthy, dark, light, retro, nature, sunset, ocean.

### Use these (pinned)
Already installed in prompt 1, so use the exact versions in `package.json`: `zod@4` (`import { z } from 'zod'`), `dexie@4` (use the typed `EntityTable`), `culori@4` (`parse`, `formatHex`, `converter`, `differenceCiede2000`, `wcagContrast`; if `tsc` complains about missing types, add `@types/culori` as a dev dependency), `vitest`, `fake-indexeddb`. No new packages.

### Build
Create exactly these 15 files.
1. `src/lib/hex.ts`: `normalizeHex(input: string): Hex | null` trims whitespace and accepts `#abc`, `abc`, `#aabbcc`, `AABBCC` (3- or 6-digit, with or without `#`, any case). It returns uppercase `#RRGGBB`, or `null` for anything else (including 4/8-digit hex, non-hex characters, and empty). Also export `isHex(value: unknown): value is Hex` (strict form only).
2. `src/lib/color.ts`: using culori only: `deltaE2000(a: Hex, b: Hex): number`; `lightness(hex: Hex): number` (OKLCH L, 0–1); `contrastRatio(a: Hex, b: Hex): number` (WCAG 2); `readableTextOn(bg: Hex): '#000000' | '#FFFFFF'` (whichever has the higher contrast).
3. `src/data/tags.ts`: `TAGS` (readonly tuple of the 12 tags), `Tag` type, `TAG_LABELS: Record<Tag, string>` (title-case labels), `isTag(value: unknown): value is Tag`.
4. `src/db/schema.ts`:
   - `HexSchema` (strict `/^#[0-9A-F]{6}$/`) and `HexInputSchema` (accepts anything `normalizeHex` accepts and outputs normalised hex).
   - `PaletteColors` (tuple of exactly 4 `Hex`).
   - Types `SeedPalette`, `CustomPalette`, `CustomPaletteInput`, `Favorite`, `Palette` (view type: `id`, `name?`, `colors`, `tags`, `source: 'seed' | 'custom'`).
   - `CustomPaletteInputSchema`: name trimmed, 1–`MAX_NAME_LENGTH`; colors = 4 `HexInputSchema`; tags unique, `MAX_TAGS` at most.
   - Constants `MAX_NAME_LENGTH = 40`, `MAX_TAGS = 3`.
   - `class RepoError extends Error { code: 'INVALID_INPUT' | 'NOT_FOUND' }`.
   - Schemas for stored rows: `CustomPaletteSchema`, `FavoriteSchema`, `SeedPaletteSchema` (1–3 tags).
5. `src/db/db.ts`: `ColorHuntDB extends Dexie` with `customPalettes: 'id, createdAt'` and `favorites: 'paletteId, savedAt'` as `version(1)`. Export `createDb(name = 'colorhunt')`, the singleton `db`, and `resetDb(database = db)`, which clears both tables (for tests).
6. `src/db/palettes-repo.ts`: `listCustomPalettes` (newest `createdAt` first), `getCustomPalette(id)` (returns `undefined` if missing), `createCustomPalette(input)` (validates with `CustomPaletteInputSchema`, generates id `c-` + `crypto.randomUUID()`, sets `createdAt = updatedAt = Date.now()`), `updateCustomPalette(id, input)` (keeps `createdAt`, bumps `updatedAt`), `deleteCustomPalette(id)` (deletes the palette and its favourite in one `rw` transaction). Each takes an optional trailing `database`. Invalid input throws `RepoError('INVALID_INPUT')`; unknown id on update or delete throws `RepoError('NOT_FOUND')`.
7. `src/db/favorites-repo.ts`: `listFavorites` (newest `savedAt` first), `addFavorite(paletteId)`, `removeFavorite(paletteId)`, `toggleFavorite(paletteId): Promise<boolean>` (returns the new state). `addFavorite` and `toggleFavorite` (when adding) throw `RepoError('NOT_FOUND')` unless the id exists as a seed or a custom palette. Adding an existing favourite is idempotent (no duplicate, `savedAt` unchanged). Each takes an optional trailing `database`.
8. `src/data/seed-palettes.json`: at least 96 hand-authored original palettes. Each has `id` (`s-001`…, zero-padded, sequential), `colors` (4 uppercase hex), `tags` (1–3). Every tag is used by at least 6 palettes. Do not look at, recall or copy palettes from colorhunt.co or any other site.
9. `src/data/seed.ts`: parses the JSON with `SeedPaletteSchema` at module load (throws if invalid). Exports `SEED_PALETTES: SeedPalette[]` (file order) and `getSeedById(id)`.
10. Tests (6 files, each with at least one failure case): `hex.test.ts`, `color.test.ts`, `schema.test.ts`, `palettes-repo.test.ts`, `favorites-repo.test.ts`, `seed.test.ts`.
   - Use a fresh DB per test file, `createDb('test-<name>')`, and clear it in `beforeEach`.
   - Fake only `Date` when testing timestamps (`vi.useFakeTimers({ toFake: ['Date'] })`).
   - `color.test.ts` includes `readableTextOn` ≥ 4.5:1 contrast for every colour in `SEED_PALETTES`.
   - `seed.test.ts` checks:
     - ≥ 96 palettes, and unique ids matching `/^s-\d{3}$/`.
     - Every colour is strict hex.
     - No two palettes share the same colour set (order-insensitive).
     - Each tag is used ≥ 6 times.
     - No palette has duplicate tags.

### Do NOT
- Do not create any React component, route or UI.
- Do not store anything outside Dexie, and do not use localStorage.
- Do not import culori outside `src/lib/color.ts`.
- Do not use `any`, and do not make repos swallow errors.
- Do not copy palette data from colorhunt.co or anywhere else, and do not put the string "colorhunt.co" in `src/data/`.
- Do not add Dexie versions beyond 1.

### Acceptance criteria
- [ ] `normalizeHex('abc')` returns `'#AABBCC'`, and `normalizeHex(' #1a2b3c ')` returns `'#1A2B3C'`. Failure cases: `'#12'`, `'#GGGGGG'`, `'#12345'`, `'#AABBCCDD'` and `''` all return `null`.
- [ ] `readableTextOn('#000000')` returns `'#FFFFFF'`, and `readableTextOn('#FFFF00')` returns `'#000000'`. `deltaE2000('#336699', '#336699')` is 0, and black vs white is > 90.
- [ ] `createCustomPalette` with a valid input returns a record with id matching `/^c-[0-9a-f-]{36}$/`, uppercase colours and `createdAt === updatedAt`. Failure cases: name `'   '`, a 41-character name, 3 colours, colour `'#12G'`, and 4 tags each reject with `RepoError` code `INVALID_INPUT` and leave the table empty.
- [ ] `updateCustomPalette` keeps `createdAt` and increases `updatedAt`. Failure case: updating `'c-missing'` rejects with `NOT_FOUND`.
- [ ] `deleteCustomPalette` removes the palette and its favourite in one transaction. Failure case: deleting `'c-missing'` rejects with `NOT_FOUND`.
- [ ] `toggleFavorite('s-001')` returns `true`, then `false` on the second call, and `listFavorites()` is empty afterwards. Failure cases: `addFavorite('s-999')` and `addFavorite('c-nope')` reject with `NOT_FOUND` and write nothing.
- [ ] `addFavorite` twice on the same id leaves one row with the original `savedAt`.
- [ ] `SEED_PALETTES.length >= 96`, and `seed.test.ts` passes. Failure case: temporarily duplicating one palette's colours under a new id makes `seed.test.ts` fail; revert it.
- [ ] `grep -ril "colorhunt.co" src/data` prints nothing.
- [ ] `npm run check` exits 0.

### Verify
```bash
npm run test -- src/lib src/db src/data   # all 6 new test files pass, 0 failed
npm run typecheck && npm run lint && npm run format:check   # exit 0
grep -ril "colorhunt.co" src/data          # prints nothing
node -e "const s=require('./src/data/seed-palettes.json'); console.log(s.length, new Set(s.map(p=>p.id)).size)"   # two equal numbers, both >= 96
npm run check                              # exit 0
```

### Leaves behind
- The 15 files above. The data layer has no UI, and `App.tsx` is still the placeholder.
- Public contracts for later prompts:
  - `normalizeHex`, `isHex`
  - `deltaE2000`, `lightness`, `contrastRatio`, `readableTextOn`
  - `TAGS`, `Tag`, `TAG_LABELS`, `isTag`
  - `Hex`, `PaletteColors`, `SeedPalette`, `CustomPalette`, `CustomPaletteInput`, `Favorite`, `Palette`, `CustomPaletteInputSchema`, `MAX_NAME_LENGTH`, `MAX_TAGS`, `RepoError`
  - `db`, `createDb`, `resetDb`
  - `listCustomPalettes`, `getCustomPalette`, `createCustomPalette`, `updateCustomPalette`, `deleteCustomPalette`
  - `listFavorites`, `addFavorite`, `removeFavorite`, `toggleFavorite`
  - `SEED_PALETTES`, `getSeedById`

---

## Prompt 3: Core loop (browse, copy, favourite, create)

### Context
colorhunt is a single-user, local-only personal colour-palette web app (browse bundled palettes, save favourites, make own 4-colour palettes, one-click copy hex). No backend, auth, payments, ads, analytics or network calls. Stack: Vite + React 19 + TypeScript strict + React Router (`react-router`) + Tailwind 4 + Dexie + dexie-react-hooks + culori + zod + lucide-react; tests use Vitest + Testing Library + user-event 14 + fake-indexeddb. Conventions: code says `color`, UI copy says "colour" (British); hex is uppercase `#RRGGBB`; named exports only; tests sit next to source; query by role and accessible name; `globals` is off.

Existing contracts (do not change them):
- `src/lib/hex.ts`: `normalizeHex(input): Hex | null`.
- `src/lib/color.ts`: `readableTextOn(bg)`, `lightness(hex)`.
- `src/data/tags.ts`: `TAGS`, `Tag`, `TAG_LABELS`, `isTag`.
- `src/db/schema.ts`: `Palette` (`id`, `name?`, `colors`, `tags`, `source`), `SeedPalette`, `CustomPalette`, `CustomPaletteInput`, `Favorite`, `CustomPaletteInputSchema`, `MAX_NAME_LENGTH` (40), `MAX_TAGS` (3), `RepoError` (`code`: `INVALID_INPUT` or `NOT_FOUND`).
- `src/db/db.ts`: `db`, `resetDb()`.
- `src/db/palettes-repo.ts`: `listCustomPalettes`, `getCustomPalette`, `createCustomPalette`, `updateCustomPalette`, `deleteCustomPalette`.
- `src/db/favorites-repo.ts`: `listFavorites` (newest first), `toggleFavorite(id): Promise<boolean>`, `addFavorite`, `removeFavorite`.
- `src/data/seed.ts`: `SEED_PALETTES` (96+), `getSeedById`.

`src/App.tsx` is currently a placeholder with `<h1>colorhunt</h1>`, and `src/App.test.tsx` asserts that h1. `useLiveQuery` (from `dexie-react-hooks`) returns `undefined` while loading.

### Goal
A usable app: browse seed palettes with tag filter, sort and "Load more"; copy any hex with one click; favourite palettes; a Library with Favourites and My palettes; create, edit and delete own palettes.

### Needs from you
Nothing required.

### Use these (pinned)
Already installed, so use the exact versions in `package.json`: `react-router` (import `createBrowserRouter`, `Link`, `NavLink`, `Outlet`, `useSearchParams`, `useNavigate`, `useParams` from `react-router`, and `RouterProvider` from `react-router/dom` in `App.tsx`; confirm against reactrouter.com docs for the installed version), `dexie-react-hooks` (`useLiveQuery`), `lucide-react` (`Heart`, `Plus`, `Library`, `Palette`, each with `aria-hidden`), Tailwind 4 utilities, `@testing-library/react`, `@testing-library/user-event` (`userEvent.setup()` installs a clipboard stub in jsdom), `fake-indexeddb`. No new packages.

### Build
Create or modify exactly these 15 files.
1. `src/lib/clipboard.ts`: `copyText(text: string): Promise<boolean>` uses `navigator.clipboard.writeText`; returns `false` if the API is missing or rejects; never throws.
2. `src/lib/palette-filter.ts` (pure functions):
   - `seedToPalette(seed)` and `customToPalette(custom)`.
   - `type Sort = 'featured' | 'lightest' | 'darkest'`.
   - `parseBrowseParams(params: URLSearchParams): { tag: Tag | null; sort: Sort }`. An unknown tag or sort falls back to `null`/`'featured'`.
   - `filterPalettes(palettes, { tag, sort })`. `featured` keeps input order. `lightest`/`darkest` sort by mean `lightness` of the 4 colours, with a stable tie-break on input order.
   - `resolveFavorites(favorites, seeds, customs): Palette[]` keeps favourites order (newest first) and silently drops ids that exist nowhere.
3. `src/App.tsx`: exports `routes: RouteObject[]` and `App` (`createBrowserRouter(routes)` + `RouterProvider`). Routes: `/` Browse, `/library` Library, `/palettes/new` and `/palettes/:id/edit` Editor, all under `AppShell`. No catch-all route yet.
4. `src/components/AppShell.tsx`: a `<header>` with a link "colorhunt" to `/` and `<nav aria-label="Primary">` with links "Browse", "Library", "New palette" (`NavLink` sets `aria-current="page"`), then `<main>` with `<Outlet />`.
5. `src/components/PaletteCard.tsx`. Props: `{ palette: Palette; isFavorite: boolean; onToggleFavorite: (id: string) => void }`. Renders `<article aria-label="Palette <name or id>">` with:
   - 4 swatches, each a `<button>` named `Copy #AABBCC`, background = the colour, label text = the hex in `readableTextOn`.
   - Click calls `copyText(hex)`. A `role="status"` line then shows `Copied #AABBCC` (success) or `Copy failed. Select the hex text and copy it manually.` (failure). Never show both.
   - Each hex stays visible as selectable text.
   - Tags as small labels.
   - A favourite `<button aria-pressed>` named "Favourite palette" with a `Heart` icon.
6. `src/routes/BrowsePage.tsx`:
   - `<h1>Browse palettes</h1>`.
   - Tag chips: "All" plus the 12 `TAG_LABELS`, as `<button aria-pressed>`.
   - `<select aria-label="Sort palettes">` with options "Featured", "Lightest first", "Darkest first".
   - State lives in the URL (`?tag=&sort=`).
   - Page size 24 with a "Load more" button (hidden when everything is shown), and a status line `Showing 24 of N palettes`.
   - Empty state "No palettes match this filter.".
   - Favourite state comes from `useLiveQuery(listFavorites)`. While `undefined`, render cards with the heart `aria-busy`. Do not flash "empty".
7. `src/routes/LibraryPage.tsx`:
   - `<h1>Library</h1>`.
   - `<nav aria-label="Library sections">` with links "Favourites" (`?tab=favourites`, default) and "My palettes" (`?tab=mine`). An unknown `tab` means Favourites.
   - Favourites tab: grid of `PaletteCard`s via `resolveFavorites`. Empty text: "No favourites yet. Browse palettes and tap the heart." with a link "Browse palettes".
   - My palettes tab: each custom palette shows its name as a heading and a `PaletteCard`, plus a link "Edit <name>" and a button "Delete <name>". Delete turns into the text "Delete <name>?" with buttons "Confirm delete" and "Cancel". Empty text: "You haven't made any palettes yet." with a link "Create one".
   - Delete calls `deleteCustomPalette`, which also removes the favourite.
8. `src/routes/EditorPage.tsx`:
   - `<h1>` is "New palette" or "Edit palette".
   - Field "Name".
   - Four colour slots, each with `<input type="color">` labelled "Colour N picker" and a text input labelled "Colour N hex".
   - Tag checkboxes (labels from `TAG_LABELS`). Once `MAX_TAGS` are checked, the unchecked ones are disabled.
   - Button "Save palette".
   - The picker updates the text input. The text input is normalised via `normalizeHex` on blur and on submit.
   - Submit validates with `CustomPaletteInputSchema`. On failure show `role="alert"` messages: "Enter a name (1–40 characters)." and "Colour N must be a hex like #1A2B3C.", and do not touch the DB.
   - Success calls `createCustomPalette` or `updateCustomPalette`, then navigates to `/library?tab=mine`.
   - In edit mode, load by `useParams().id`. A missing palette shows "Palette not found." with a link "Back to library".
9. Tests (7 files): `src/lib/clipboard.test.ts`, `src/lib/palette-filter.test.ts`, `src/components/PaletteCard.test.tsx`, `src/routes/BrowsePage.test.tsx`, `src/routes/LibraryPage.test.tsx`, `src/routes/EditorPage.test.tsx`, and `src/App.test.tsx` (replace the old placeholder test with navigation tests: each nav link reaches its page, and `aria-current` follows).
   - Page tests render `routes` through `createMemoryRouter` and `RouterProvider` from `react-router`, and call `await resetDb()` in `beforeEach`.
   - Assert DB state directly (via the repos) after each interaction, not just the DOM.

### Do NOT
- Do not add colour search, export formats, backup, harmony generation, theming, or any visual polish beyond clear, usable Tailwind layout. Later prompts do that.
- Do not read or write Dexie from components except through the repos and `useLiveQuery(listFavorites / listCustomPalettes)`.
- Do not import culori in components.
- Do not use `window.confirm`/`alert`, toasts or a modal library.
- Do not add a catch-all route, an error boundary, or storage-failure handling yet (prompt 6).
- Do not query by class name or use snapshots, and do not use timeouts in tests.

### Acceptance criteria
- [ ] Opening `/` shows 24 `article`s and the text "Showing 24 of N palettes" (N = `SEED_PALETTES.length`). Clicking "Load more" shows 48. After the last page the button is gone.
- [ ] Clicking tag "Pastel" shows only palettes tagged pastel, sets the URL to `?tag=pastel` and sets `aria-pressed="true"` on "Pastel". Failure case: `/?tag=bogus&sort=nope` shows all palettes with "All" pressed and no crash.
- [ ] Sorting "Lightest first" puts a palette with a higher mean lightness before a lower one (checked with a stubbed 3-palette list in `palette-filter.test.ts`).
- [ ] Clicking a swatch named `Copy #AABBCC` writes exactly `#AABBCC` to the clipboard and shows `Copied #AABBCC`. Failure case: with `navigator.clipboard.writeText` rejecting, it shows `Copy failed. Select the hex text and copy it manually.` and not "Copied".
- [ ] Clicking "Favourite palette" sets `aria-pressed="true"` and creates a row in `favorites`. A second click removes the row and sets `aria-pressed="false"`.
- [ ] `/library` with no data shows "No favourites yet. Browse palettes and tap the heart.". After favouriting, the palette appears there. Unfavouriting from the Library removes it from the list without a reload. Failure case: `/library?tab=bogus` shows the Favourites tab.
- [ ] Creating a palette with name "Dusk", four valid hex values and 2 tags adds one `customPalettes` row and lands on `/library?tab=mine` showing "Dusk".
- [ ] Failure cases in the editor, each leaving the `customPalettes` table empty:
  - A blank name shows "Enter a name (1–40 characters).".
  - Colour 2 = `#12G` shows "Colour 2 must be a hex like #1A2B3C.".
  - After 3 tags are checked, the other tag checkboxes are disabled.
- [ ] Typing `abc` in "Colour 1 hex" and tabbing away changes it to `#AABBCC`.
- [ ] Editing a palette prefills all fields; saving a changed name updates the row's `updatedAt`. Failure case: `/palettes/c-missing/edit` shows "Palette not found." and no form.
- [ ] Deleting a favourited custom palette: "Delete X" → "Confirm delete" removes the palette and its favourite row. "Cancel" keeps both.
- [ ] `npm run check` exits 0.

### Verify
```bash
npm run test                      # all files pass, including the 7 new/updated ones
npm run check                     # exit 0
npm run dev                       # then in a second terminal:
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5173/library   # 200 (SPA fallback)
```
In a browser:
- http://localhost:5173/ shows 24 palette cards, and clicking a swatch then pasting into any text field gives that hex.
- http://localhost:5173/?tag=ocean shows only ocean-tagged palettes.
- http://localhost:5173/palettes/new lets you save a palette, and it appears at http://localhost:5173/library?tab=mine.
- http://localhost:5173/palettes/c-missing/edit shows "Palette not found.".

### Leaves behind
- A working core loop with real URLs.
- Exports other prompts rely on: `routes`, `App`, `AppShell`, `PaletteCard` (props above), `copyText`, `filterPalettes`, `parseBrowseParams`, `resolveFavorites`, `seedToPalette`, `customToPalette`.
- Accessible names used by tests:
  - `Copy #XXXXXX`, `Favourite palette`, `Sort palettes`, `Load more`
  - `Save palette`, `Colour N hex`, `Colour N picker`
  - `Edit <name>`, `Delete <name>`, `Confirm delete`, `Cancel`

---

## Prompt 4: Extra features (colour search, export formats, backup, harmony)

### Context
colorhunt is a single-user, local-only personal colour-palette web app (browse bundled palettes, favourites, own 4-colour palettes, one-click copy hex). No backend, auth, payments, ads, analytics or network calls. Stack: Vite + React 19 + TypeScript strict + React Router (`react-router`) + Tailwind 4 + Dexie + culori + zod; tests use Vitest + Testing Library + user-event 14 + fake-indexeddb. Conventions: code says `color`, UI copy says "colour"; hex is uppercase `#RRGGBB`; named exports only; tests sit next to source; query by role and accessible name; `globals` off; tests touching the DB call `await resetDb()` in `beforeEach`; page tests render `routes` from `src/App.tsx` with `createMemoryRouter`.

Existing contracts:
- `src/lib/hex.ts`: `normalizeHex`.
- `src/lib/color.ts`: `deltaE2000(a, b)`, `lightness`, `readableTextOn`. It is the only place that imports culori.
- `src/db/schema.ts`: `Hex`, `PaletteColors`, `Palette`, `CustomPalette`, `Favorite`, `Tag`, `RepoError`, zod schemas `CustomPaletteSchema`, `FavoriteSchema`.
- `src/db/db.ts`: `db`, `createDb`, `resetDb`.
- Repos in `palettes-repo.ts` and `favorites-repo.ts`.
- `src/data/seed.ts`: `SEED_PALETTES`, `getSeedById`.
- `src/lib/clipboard.ts`: `copyText(text): Promise<boolean>`.
- `src/lib/palette-filter.ts`: `filterPalettes(palettes, { tag, sort })`, `parseBrowseParams`, `seedToPalette`, `customToPalette`.
- `PaletteCard` props `{ palette, isFavorite, onToggleFavorite }`: swatch buttons "Copy #XXXXXX", a `role="status"` line for copy results, and a "Favourite palette" button.
- `BrowsePage` has the tag chips, the "Sort palettes" select and "Load more".
- `LibraryPage` has `<nav aria-label="Library sections">` with tabs `?tab=favourites|mine`.
- `EditorPage` has "Colour N hex" and "Colour N picker" inputs and an alert area.
- `src/lib/color-ops.ts` does not exist yet.

### Goal
Four extras, all local and all tested: find palettes closest to a colour; copy a palette as CSS variables, JSON, Tailwind theme or plain list; export and import a JSON backup of custom palettes and favourites; generate colours 2–4 in the editor from colour 1 using a harmony rule.

### Needs from you
Nothing required.

### Use these (pinned)
Already installed, so use exact versions from `package.json`: `culori` (only inside `src/lib/color.ts` and the new `src/lib/color-ops.ts`; for gamut mapping use culori's documented `toGamut`/`clampChroma` helper, and convert hue via OKLCH), `zod@4`, `dexie@4` (`db.transaction('rw', …)`, `bulkPut`), `@testing-library/react`, `@testing-library/user-event`, `fake-indexeddb`. No new packages.

### Build
Create or modify exactly these 14 files.
1. `src/lib/export-formats.ts`: `type ExportFormat = 'css' | 'json' | 'tailwind' | 'text'` and `exportPalette(colors: PaletteColors, format): string`. Exact outputs for `['#112233','#445566','#778899','#AABBCC']`:
   - `css`: `:root {\n  --color-1: #112233;\n  --color-2: #445566;\n  --color-3: #778899;\n  --color-4: #AABBCC;\n}`.
   - `tailwind`: `@theme {\n  --color-palette-1: #112233;\n  …\n}`.
   - `json`: `JSON.stringify(colors, null, 2)`.
   - `text`: the 4 hex values joined by `\n`, with no trailing newline.
   - Also export `EXPORT_FORMAT_LABELS` (`CSS variables`, `JSON`, `Tailwind theme`, `Plain list`).
2. `src/lib/color-ops.ts`:
   - `rankByColorSimilarity(palettes: Palette[], hex: Hex): Palette[]` sorts ascending by the minimum `deltaE2000` between `hex` and any of a palette's 4 colours; ties keep input order.
   - `type HarmonyMode = 'analogous' | 'complementary' | 'triadic' | 'tetradic' | 'monochrome'`, `HARMONY_MODES`, and `generateHarmony(base: Hex, mode): PaletteColors`. It is deterministic, element 0 is always the (normalised) base, and the result is always 4 valid in-gamut `#RRGGBB` values. Achromatic bases (black, white, greys; undefined hue) must not produce NaN or invalid hex; treat the hue as 0. Document the rule for each mode in a short comment.
3. `src/lib/backup.ts`:
   - `createBackup(database?)` returns `{ app: 'colorhunt', version: 1, exportedAt: <ISO string>, customPalettes, favorites }`.
   - `serializeBackup(backup): string` returns pretty JSON.
   - `backupFilename(date: Date): string` returns `colorhunt-backup-YYYY-MM-DD.json` (local date).
   - `importBackup(json: string, database?): Promise<{ palettesImported: number; favoritesImported: number; favoritesSkipped: number }>`.
   - `MAX_BACKUP_BYTES = 2_000_000`.
   - `importBackup` validates everything first (size ≤ the max, JSON parses, `app === 'colorhunt'`, `version === 1`, every palette passes `CustomPaletteSchema`, every favourite passes `FavoriteSchema`). Only then does it write in a single `rw` transaction using `bulkPut`.
   - A favourite is skipped if its id is neither a seed id nor a custom id present in the file or DB.
   - On any validation failure it throws `RepoError('INVALID_INPUT', <human-readable reason>)` and writes nothing.
4. `src/components/PaletteCard.tsx` (modify): add a `<details>` with summary "Copy as…" containing 4 buttons labelled with `EXPORT_FORMAT_LABELS`. Clicking one copies `exportPalette(...)` via `copyText` and the status line shows `Copied as <label>` or the existing failure text.
5. `src/routes/BrowsePage.tsx` (modify): add a "Find by colour" text input (placeholder `#1A2B3C`) with buttons "Find" and "Clear".
   - The URL param is `?color=1A2B3C` (no `#`).
   - Invalid input shows `role="alert"` "Enter a hex like #1A2B3C." and leaves the list unchanged.
   - A valid colour applies the tag filter first, then `rankByColorSimilarity`. The sort select is disabled, with visible text "Sorted by closest colour".
   - A bad `?color=` in the URL is ignored.
   - "Clear" removes the param.
6. `src/routes/LibraryPage.tsx` (modify): add a third tab link "Backup" (`?tab=backup`) with:
   - A button "Export backup" that downloads `backupFilename(new Date())` via a Blob and a temporary `<a download>`, then revokes the object URL.
   - A file input labelled "Choose backup file" (`accept=".json,application/json"`). On selection, read with `file.text()` and call `importBackup`.
   - Success shows `role="status"` `Imported N palettes and M favourites.` (plus ` Skipped K favourites whose palette no longer exists.` if K > 0).
   - Failure shows `role="alert"` `That file isn't a valid colorhunt backup: <reason>`.
   - Files over `MAX_BACKUP_BYTES` are rejected before reading.
7. `src/routes/EditorPage.tsx` (modify): add `<select aria-label="Harmony rule">` and a button "Generate from colour 1". It fills colours 2–4 from colour 1 and keeps colour 1 and the name. If colour 1 is invalid, show `role="alert"` "Fix colour 1 before generating." and change nothing.
8. Tests (7 files): `export-formats.test.ts`, `color-ops.test.ts`, `backup.test.ts`, and updated `PaletteCard.test.tsx`, `BrowsePage.test.tsx`, `LibraryPage.test.tsx`, `EditorPage.test.tsx`.
   - In jsdom, stub `URL.createObjectURL` and `URL.revokeObjectURL`.
   - For file import, build `File` objects with `new File([json], 'b.json', { type: 'application/json' })` and use `userEvent.upload`.

### Do NOT
- Do not add network calls, a server, cloud sync, or any new dependency.
- Do not import culori anywhere except `src/lib/color.ts` and `src/lib/color-ops.ts`.
- Do not write to the DB before the whole backup file validates.
- Do not rename or remove accessible names from earlier prompts; later tests rely on them.
- Do not add theming, visual polish, error boundaries or storage-failure UI (later prompts).
- Do not use `window.alert`/`confirm`.

### Acceptance criteria
- [ ] `exportPalette` returns the exact strings listed in Build for all 4 formats, with no trailing newline on `text` and 2-space indentation on `json`.
- [ ] In the card, "Copy as…" → "Tailwind theme" writes the `@theme { … }` string to the clipboard and shows `Copied as Tailwind theme`. Failure case: with the clipboard rejecting, the failure text shows and "Copied as" does not.
- [ ] `rankByColorSimilarity` puts a palette containing `#FF0000` first for the query `#FE0101`, and keeps input order for equal distances.
- [ ] On `/`, entering `#ff0000` and pressing "Find" sets `?color=FF0000`, shows "Sorted by closest colour" and disables "Sort palettes". "Clear" restores the previous order. Failure case: entering `#12G` shows "Enter a hex like #1A2B3C." and leaves the card order unchanged. `/?color=zzz` is ignored without crashing.
- [ ] For each of the 5 harmony modes and for bases `#3366CC`, `#000000`, `#FFFFFF`, `#808080`: the result has length 4, every item matches `/^#[0-9A-F]{6}$/`, and item 0 equals the base. Calling twice gives identical output. For `#3366CC` in `triadic`, the 4 colours are distinct.
- [ ] In the editor, with colour 1 = `#3366CC`, "Generate from colour 1" changes colours 2–4 and leaves colour 1 and the name untouched. Failure case: colour 1 = `#12G` shows "Fix colour 1 before generating." and changes nothing.
- [ ] Export → `createBackup` → `serializeBackup` → wipe the DB → `importBackup` reproduces the same palettes and favourites (deep equal).
- [ ] Import failure cases, each leaving the DB unchanged and each throwing `INVALID_INPUT` with a readable reason:
  - Non-JSON text.
  - `{"app":"other"}`.
  - `version: 2`.
  - A palette with 3 colours.
  - A file larger than `MAX_BACKUP_BYTES`.
  - A file where one of 3 palettes is invalid (none of the 3 are written).
- [ ] An imported favourite pointing at `s-999` is counted in `favoritesSkipped` and not written.
- [ ] In the Backup tab, uploading a valid file shows `Imported 2 palettes and 3 favourites.`. Uploading garbage shows an alert starting `That file isn't a valid colorhunt backup:` and the Favourites/My palettes data stays unchanged.
- [ ] `backupFilename(new Date(2026, 0, 5))` returns `colorhunt-backup-2026-01-05.json`.
- [ ] `npm run check` exits 0.

### Verify
```bash
npm run test -- src/lib src/components src/routes   # all pass, 0 failed
npm run check                                       # exit 0
npm run dev                                         # then open the URLs below
```
In a browser:
- http://localhost:5173/?color=FF0000 shows reddish palettes first and "Sorted by closest colour".
- http://localhost:5173/?color=nope shows the normal order.
- http://localhost:5173/library?tab=backup: "Export backup" downloads `colorhunt-backup-<today>.json`. Choosing a text file renamed to `.json` shows the "isn't a valid colorhunt backup" alert.
- http://localhost:5173/palettes/new: typing `#3366CC` in Colour 1 and pressing "Generate from colour 1" fills colours 2–4.

### Leaves behind
- The 14 files above.
- New contracts: `exportPalette`, `ExportFormat`, `EXPORT_FORMAT_LABELS`, `rankByColorSimilarity`, `generateHarmony`, `HarmonyMode`, `HARMONY_MODES`, `createBackup`, `serializeBackup`, `backupFilename`, `importBackup`, `MAX_BACKUP_BYTES`.
- New accessible names: `Copy as…`, `Find by colour`, `Find`, `Clear`, `Export backup`, `Choose backup file`, `Harmony rule`, `Generate from colour 1`.

---

## Prompt 5: Design pass (responsive at 390px and 1440px, light and dark)

### Context
colorhunt is a single-user, local-only personal colour-palette web app (browse bundled palettes, favourites, own 4-colour palettes, one-click copy hex, find by colour, export formats, backup). No backend, auth, payments, ads, analytics or runtime network calls, so fonts must be self-hosted. Stack: Vite + React 19 + TypeScript strict + React Router (`react-router`) + Tailwind CSS 4 (`@tailwindcss/vite`, tokens in CSS, no `tailwind.config.js`) + Dexie + culori; tests use Vitest + Testing Library. Conventions: UI copy says "colour"; named exports; tests query by role and accessible name, so restyling must not break them.

The functional UI is finished but unstyled beyond basic Tailwind:
- `AppShell` has `<nav aria-label="Primary">` with links Browse, Library, New palette.
- Pages: `BrowsePage` (tag chips, sort select, find-by-colour, grid of `PaletteCard`s, Load more), `LibraryPage` (tabs, cards, backup tab) and `EditorPage` (form).
- `PaletteCard` has an `<article>`, 4 swatch buttons "Copy #XXXXXX", a status line, a "Favourite palette" button and a "Copy as…" disclosure.
- `readableTextOn(bg)` in `src/lib/color.ts` picks black or white text for swatches.
- `index.html` is minimal.

### Goal
A cohesive, accessible visual design that works at 390px wide (phone) and 1440px wide (desktop), with a light/dark/system theme, visible keyboard focus, reduced-motion support and real-browser Playwright checks for all of it.

### Needs from you
- Optional: one accent colour (hex) you like. If you give none, choose a neutral ink-and-paper scheme with a single accent.
- Skills: check your available skills for `dandesign-core` and `dandesign-assets`. If present, load both and follow them. Where they conflict with the constraints in this prompt (self-hosted assets only, 390px and 1440px, existing accessible names), this prompt wins. If either skill is missing, say so in one sentence and continue with the rules below. Do not invent their contents.

### Use these (pinned)
Already installed (exact versions in `package.json`): Tailwind CSS 4 (tokens via `@theme` and `@custom-variant`), `lucide-react`, Vitest, Testing Library. Install now (`npm install --save-exact`, peer-check first, no `--force`): `@fontsource-variable/inter` (import it from `index.css`, so no CDN) and `@playwright/test` as a dev dependency. Then run `npx playwright install chromium`.

### Build
Modify or create exactly these 15 files.
1. `package.json`: add the two packages plus scripts `e2e` = `playwright test`.
2. `tsconfig.node.json`: include `playwright.config.ts` and `e2e/**/*.ts`.
3. `playwright.config.ts`:
   - `testDir: 'e2e'`, `reporter: 'list'`, `use.baseURL: 'http://localhost:5173'`.
   - `webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true }`.
   - Two projects based on Desktop Chrome: `mobile-390` (viewport 390×844) and `desktop-1440` (viewport 1440×900).
4. `src/index.css`: Tailwind import, the Inter variable font import, `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));`, and semantic tokens in `@theme` and `:root`/`[data-theme=dark]` (surface, surface-raised, text, text-muted, border, accent, accent-text).
   - Text and UI colours meet WCAG AA in both themes.
   - A global `:focus-visible` outline ≥ 2px with ≥ 3:1 contrast against its background.
   - `@media (prefers-reduced-motion: reduce)` sets `transition-duration` and `animation-duration` to near zero.
5. `index.html`: `<meta name="theme-color">` for light and dark, and a tiny inline script (no external URL) that reads `localStorage['colorhunt:theme']` and sets `document.documentElement.dataset.theme` to `light`/`dark` (resolving `system` via `matchMedia`) before first paint. Invalid or unreadable values fall back to `system`.
6. `src/lib/theme.ts`:
   - `type ThemePreference = 'system' | 'light' | 'dark'`.
   - `THEME_STORAGE_KEY = 'colorhunt:theme'`.
   - `getStoredTheme(): ThemePreference` (invalid value or throwing storage → `'system'`).
   - `setStoredTheme(pref)` (a throwing storage is swallowed).
   - `resolveTheme(pref, prefersDark): 'light' | 'dark'`.
   - `applyTheme(pref)` sets `document.documentElement.dataset.theme`.
7. `src/lib/theme.test.ts`: all of the above, including the failure paths. Stub `matchMedia` and a throwing `localStorage`.
8. `src/components/ThemeToggle.tsx`: a `role="radiogroup"` named "Theme" with 3 radio buttons "System", "Light", "Dark". It persists and applies on change and sets the initial state from storage.
9. `src/components/ThemeToggle.test.tsx`: choosing "Dark" sets `data-theme="dark"` and stores `dark`; a stored garbage value renders "System" checked.
10. `src/components/AppShell.tsx`: the `ThemeToggle` is placed in the header.
    - At 390px (below `md`) the "Primary" nav is a fixed bottom bar with 3 equal items, each ≥ 44×44px, with icon plus label; main content gets bottom padding so nothing hides behind it.
    - At ≥ `md` the nav sits in the top header, content is `max-w-screen-xl` centred with 24–32px side padding.
11. `src/components/PaletteCard.tsx`:
    - Card = 4 vertical stripes (each stripe is the swatch button, min height 128px at 390px and 160px at 1440px), the hex always visible in monospace ≥ 12px.
    - The status line is not hidden. A copied swatch gets a ≤ 200ms visual change (an outline or tick icon) that is not colour-only.
    - Favourite and "Copy as…" controls are ≥ 44×44px at 390px.
12. `src/routes/BrowsePage.tsx`: at 390px the tag chips are one horizontally scrollable row inside their own container (the page never scrolls sideways). The grid is 1 column at 390px, 2 from `sm`, 3 from `lg`, and 4 at ≥ 1280px. The search and sort controls stack at 390px and sit in one row at ≥ `md`.
13. `src/routes/LibraryPage.tsx` and 14. `src/routes/EditorPage.tsx`:
    - The Library tabs form a segmented control that is ≥ 44px tall.
    - The Editor shows the 4 colour slots as a 1-column list at 390px and a 2×2 grid at ≥ `md`, with a live 4-stripe preview above the form.
    - Error messages have an icon plus text.
    - Empty states are centred with a clear next action.
15. `e2e/responsive.spec.ts` (runs in both projects). Use Playwright auto-waiting only, never `waitForTimeout`:
    - No horizontal overflow (`document.documentElement.scrollWidth <= clientWidth`) on `/`, `/library`, `/library?tab=backup`, `/palettes/new`.
    - The first row of cards has 1 distinct `left` value at 390px and 4 at 1440px.
    - The "Primary" nav's bottom edge is at the viewport bottom (±1px) at 390px and its top is < 100px at 1440px.
    - At 390px every visible link and button in the "Primary" nav and every "Favourite palette" button has a bounding box ≥ 44×44.
    - With `localStorage['colorhunt:theme']='dark'` set before load, `html[data-theme="dark"]` is present on first paint (check right after `domcontentloaded`).
    - With `emulateMedia({ reducedMotion: 'reduce' })`, a swatch's computed `transition-duration` is `0s` or ≤ 0.01s.
    - After pressing Tab to the first swatch, the computed `outline-width` is ≥ 2px.

### Do NOT
- Do not use external fonts, icon CDNs, image URLs or any runtime network request.
- Do not change routes, data logic, repos, accessible names or visible copy; existing tests must pass untouched.
- Do not use fixed pixel widths that cause overflow at 390px. Do not hide content with `display:none` to dodge overflow.
- Do not convey state (copied, favourite, error) by colour alone.
- Do not add a `tailwind.config.js` or CSS-in-JS.
- Do not theme the swatches themselves; palette colours always render exactly as stored.
- Do not add `waitForTimeout` or visual snapshot tests.

### Acceptance criteria
- [ ] `npm run e2e` runs `responsive.spec.ts` in both projects and passes, with no horizontal overflow at 390px or 1440px on all four URLs. Failure case: temporarily adding `style="width:600px"` to the card grid wrapper makes the 390px overflow test fail; revert it.
- [ ] At 390px the grid has exactly one card per row, and at 1440px exactly four.
- [ ] At 390px the "Primary" nav is pinned to the bottom with every item ≥ 44×44. At 1440px it is at the top.
- [ ] Choosing "Dark" in the toggle sets `html[data-theme="dark"]` and survives a reload with no light flash (first-paint check). Failure case: setting `localStorage['colorhunt:theme']` to `"purple"` loads the System theme without an error.
- [ ] `theme.test.ts` passes, including a throwing `localStorage` and `matchMedia` both true and false.
- [ ] Under reduced motion, swatch transitions are ≤ 0.01s. Keyboard focus shows an outline ≥ 2px.
- [ ] All pre-existing tests still pass unchanged (`npm run test`), proving accessible names were preserved. Failure case: renaming a button label in a component makes a test fail; revert it.
- [ ] `grep -rEn "https?://" src index.html` shows only `http://www.w3.org` SVG namespace strings, if any.
- [ ] `npm run check` and `npm run e2e` exit 0.

### Verify
```bash
npm install --save-exact @fontsource-variable/inter && npm install --save-exact -D @playwright/test
npx playwright install chromium
npm run check                                  # exit 0
npm run e2e                                    # 2 projects, all tests pass
npm run dev                                    # then open the URLs below
```
In a browser, at http://localhost:5173/:
- Resize to 390px wide: you see one card per row, a bottom tab bar, and the tag chips scroll sideways inside their row only.
- Resize to 1440px wide: you see a top nav and four cards per row.
- Toggle Dark, reload: it stays dark with no flash.
- Press Tab: a clear outline moves across the swatches.
Optional screenshots: `npx playwright test e2e/responsive.spec.ts --project=mobile-390 --headed`.

### Leaves behind
- The 15 files above.
- Playwright is configured with projects `mobile-390` and `desktop-1440`. `npm run e2e` starts or reuses the dev server on 5173.
- `theme.ts`, `ThemeToggle`, a token-based `index.css`, and the self-hosted Inter font.
- A note in your final message on whether `dandesign-core` and `dandesign-assets` were found and loaded.

---

## Prompt 6: Testing and hardening

### Context
colorhunt is a single-user, local-only personal colour-palette web app (browse bundled palettes, favourites, own 4-colour palettes, one-click copy hex, find by colour, export formats, JSON backup, light/dark theme). No backend, auth, payments, ads, analytics or runtime network calls. Stack: Vite + React 19 + TypeScript strict + React Router (`react-router`) + Tailwind 4 + Dexie (IndexedDB) + zod + culori; tests use Vitest + Testing Library + fake-indexeddb, plus Playwright with projects `mobile-390` and `desktop-1440` (`npm run e2e`, base URL http://localhost:5173, dev server reused or started).

Existing contracts:
- `src/App.tsx` exports `routes` (Browse `/`, Library `/library`, Editor `/palettes/new` and `/palettes/:id/edit` under `AppShell`) and `App`. There is no catch-all route and no error boundary.
- `src/db/db.ts` exports `db`, `createDb`, `resetDb`.
- `src/db/palettes-repo.ts` exports `listCustomPalettes`, `getCustomPalette`, `createCustomPalette`, `updateCustomPalette`, `deleteCustomPalette`; `RepoError` has `code: 'INVALID_INPUT' | 'NOT_FOUND'`. They currently trust stored rows.
- `EditorPage` saves via the repos and navigates to `/library?tab=mine`. Accessible names: "Name", "Colour N hex", "Save palette", alert messages.
- Backup tab in Library: "Export backup" and "Choose backup file".
- Accessible names: "Copy #XXXXXX", "Favourite palette", "Load more", "Primary" nav, "Library sections" nav.
- Conventions: UI copy says "colour"; tests query by role and name; no `waitForTimeout`.

### Goal
Make failures visible and survivable (storage blocked or full, corrupt rows, render crashes, unknown URLs), add real-browser end-to-end and accessibility coverage, and enforce coverage thresholds.

### Needs from you
Nothing required.

### Use these (pinned)
Already installed: `vitest` and `@vitest/coverage-v8` (same exact version), `@playwright/test`, Testing Library, `fake-indexeddb`, `zod@4`, `dexie@4`. Install now (`npm install --save-exact -D`, peer-check first, no `--force`): `@axe-core/playwright` (use `AxeBuilder` with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`).

### Build
Create or modify exactly these 14 files.
1. `src/db/db.ts` (modify): add `checkStorage(database = db): Promise<{ ok: true } | { ok: false; reason: string }>`. It calls `database.open()` and catches any error, returning a short human-readable `reason`.
2. `src/components/Guards.tsx`:
   - `ErrorBoundary` (class component) renders a fallback with `<h1>Something went wrong.</h1>` and a "Reload" button (`location.reload`). It logs with `console.error`.
   - `StorageGate` calls `checkStorage()` once. While pending it renders `null`; on failure it renders `<h1>Storage unavailable</h1>`, the `reason`, and the text "colorhunt needs browser storage (IndexedDB) to save your library. Check that it isn't blocked or in a private window."; on success it renders its children.
3. `src/components/Guards.test.tsx`: the ErrorBoundary shows the fallback when a child throws (silence `console.error` in the test); `StorageGate` renders children when `open()` resolves and shows "Storage unavailable" with the reason when `open()` rejects; `checkStorage` returns `{ ok: false }` for a database whose `open` rejects.
4. `src/routes/NotFoundPage.tsx`: `<h1>Page not found</h1>` plus a link "Browse palettes".
5. `src/App.tsx` (modify): wrap the router tree in `ErrorBoundary` and `StorageGate`; add the catch-all route `*` rendering `NotFoundPage` inside `AppShell`; set the route `errorElement` to the boundary fallback.
6. `src/App.test.tsx` (modify): an unknown path (`/nope`) renders "Page not found", and the "Browse palettes" link goes to `/`.
7. `src/db/palettes-repo.ts` (modify): `listCustomPalettes` and `getCustomPalette` validate every stored row with `CustomPaletteSchema.safeParse`. They skip malformed rows (`console.warn` with the row id only, never the content) and return the valid ones. `getCustomPalette` returns `undefined` for a malformed row.
8. `src/db/palettes-repo.test.ts` (modify): insert a malformed row directly (`{ id: 'c-bad', name: '', colors: ['x'] }`) next to 2 valid rows. The list returns exactly the 2 valid ones, `getCustomPalette('c-bad')` is `undefined`, and `console.warn` was called once.
9. `src/routes/EditorPage.tsx` (modify): if saving rejects with anything that is not a validation problem (for example `QuotaExceededError` or a closed DB), show `role="alert"` "Couldn't save. Browser storage may be full or blocked.", stay on the page, keep every field value, and re-enable "Save palette".
10. `src/routes/EditorPage.test.tsx` (modify): mock the repo create to reject; assert the alert, that the URL did not change, and that the entered values remain.
11. `e2e/flows.spec.ts` (both projects): grant clipboard permissions with `context.grantPermissions(['clipboard-read', 'clipboard-write'])` and each test starts from a clean storage state.
    - Browse → filter by "Ocean" → click a swatch → `navigator.clipboard.readText()` equals that swatch's hex.
    - Favourite a card → reload → still pressed → appears under Library → Favourites.
    - Create palette "E2E Dusk" → appears in My palettes → edit the name → delete with "Confirm delete" → gone.
    - Backup round trip: create + favourite → "Export backup" (capture the `download` event, read the file) → delete the palette → import that file → the palette is back.
    - An invalid backup file shows the "isn't a valid colorhunt backup" alert and data is unchanged.
    - `/nope` shows "Page not found".
12. `e2e/a11y.spec.ts`: for `/`, `/library`, `/library?tab=mine`, `/library?tab=backup` and `/palettes/new`, in both light and dark (set `colorhunt:theme` before load), run AxeBuilder and `expect(results.violations).toEqual([])`.
13. `vite.config.ts` (modify): coverage with provider `v8`, `include` = `src/lib/**`, `src/db/**`, `src/components/**`, `src/routes/**`, excluding test files and `src/main.tsx`; thresholds: lines 85, functions 85, statements 85, branches 80.
14. `package.json` (modify): add `@axe-core/playwright` (and re-run `npm run check` to confirm the scripts are unchanged).

### Do NOT
- Do not use `waitForTimeout`, `page.pause`, retries to hide flakiness, or `test.skip`/`test.fixme` to get green.
- Do not lower coverage thresholds below the numbers above. Do not exclude files just to pass.
- Do not log palette contents or user data to the console.
- Do not swallow errors silently. Every caught error is either shown to the user or logged with `console.warn`/`console.error`.
- Do not add error-reporting services or network calls.
- Do not change accessible names or routes from earlier prompts.

### Acceptance criteria
- [ ] With a child that throws, `ErrorBoundary` shows "Something went wrong." and a "Reload" button instead of a blank page.
- [ ] Failure case: with `db.open` rejecting, the app shows "Storage unavailable" plus the reason, and no palette UI renders. With `open` resolving, the app renders normally.
- [ ] `/nope` shows "Page not found" with a "Browse palettes" link to `/`.
- [ ] A malformed row `c-bad` does not crash Library → My palettes. The 2 valid palettes still list, and `listCustomPalettes()` returns exactly 2.
- [ ] Saving with a rejecting repo shows "Couldn't save. Browser storage may be full or blocked.", keeps the URL at `/palettes/new` and keeps the typed name and colours. The button is enabled again.
- [ ] `npm run e2e` passes all `flows.spec.ts` tests in both projects. Failure case: the "invalid backup" test asserts the alert text and that the My palettes count is unchanged.
- [ ] `a11y.spec.ts` reports zero axe violations on all 5 URLs in light and dark. If axe finds something, fix the component. Do not disable the rule.
- [ ] `npm run test:coverage` exits 0 and prints coverage at or above the thresholds. Failure case: temporarily setting the lines threshold to 100 makes it exit non-zero; revert it.
- [ ] `grep -rn "waitForTimeout\|test.skip\|test.fixme" e2e src` prints nothing.
- [ ] `npm run check` and `npm run e2e` exit 0.

### Verify
```bash
npm install --save-exact -D @axe-core/playwright
npm run check                       # exit 0
npm run test:coverage               # exit 0; coverage table meets lines/functions/statements >= 85, branches >= 80
npm run e2e                         # all tests pass in mobile-390 and desktop-1440
grep -rn "waitForTimeout\|test.skip\|test.fixme" e2e src    # prints nothing
```
In a browser, http://localhost:5173/nope shows "Page not found". To see the storage failure for real, open http://localhost:5173 in a browser profile with site data blocked (Chrome: Settings → Privacy → block third-party/all site data for localhost). You should see "Storage unavailable", or the library working if your browser allows it. Report which.

### Leaves behind
- The 14 files above.
- `ErrorBoundary`, `StorageGate`, `checkStorage`, `NotFoundPage`.
- Corrupt rows are skipped on read. Save failures are shown in the editor.
- E2E coverage of all main flows and axe checks in both themes. Coverage thresholds are enforced by `npm run test:coverage`.

---

## Prompt 7: Run locally

### Context
colorhunt is a single-user, local-only personal colour-palette web app (browse bundled palettes, favourites, own 4-colour palettes, one-click copy hex, find by colour, export formats, JSON backup, light/dark). No backend, auth, payments, ads, analytics or runtime network calls. Stack: Vite + React 19 + TypeScript strict + React Router + Tailwind 4 + Dexie (IndexedDB) + zod + culori; Vitest + Playwright (projects `mobile-390` and `desktop-1440`).

Current state:
- Dev server: `npm run dev` on http://localhost:5173 (`strictPort`).
- `npm run preview` runs `vite preview` (default port 4173).
- `playwright.config.ts` starts or reuses `npm run dev`.
- `npm run check` (typecheck, lint, format:check, test, build) and `npm run e2e` pass.
- The data lives in the browser's IndexedDB, which is per origin (scheme + host + port), so http://localhost:5173 and http://localhost:4173 have separate libraries.
- `.env.example` says no variables are needed.
- `package.json` has `engines.node ">=22.12.0"`. There is no README, `.npmrc` or `start` script.

### Goal
A new user can clone the repo and run the app locally in three commands. The production build is served only on localhost. Tests prove the app makes no external requests, works offline once loaded, and keeps data across reloads. A README documents running, data location and backups.

### Needs from you
- Which browser you will use day to day (Chrome, Edge, Firefox or Safari), so the README troubleshooting names it. Default: Chrome.
- Nothing else.

### Use these (pinned)
Already installed, so use the exact versions in `package.json`: `vite@8` (`server`, `preview` options), `@playwright/test`, `@axe-core/playwright`, `vitest`. No new packages.

### Build
Create or modify exactly these 7 files.
1. `.npmrc`: `engine-strict=true` and `save-exact=true`, so installing on a Node older than 22.12 fails loudly.
2. `package.json` (modify): add the script `start` = `npm run build && vite preview`. Keep all other scripts unchanged.
3. `vite.config.ts` (modify):
   - `server: { host: 'localhost', port: 5173, strictPort: true }`.
   - `preview: { host: 'localhost', port: 4173, strictPort: true }`.
   - Keep the Vitest and coverage config as is.
4. `playwright.config.ts` (modify):
   - Support two modes via the `E2E_TARGET` environment variable. The default stays the dev server on 5173.
   - When `E2E_TARGET=preview`, run against the production build with `webServer.command = 'npm run build && vite preview'`, `url = http://localhost:4173` and `baseURL = http://localhost:4173`.
   - Add the script `e2e:preview` = `E2E_TARGET=preview playwright test`. It must also work on Windows, so use `cross-env` only if it is already installed, otherwise document the two commands in the README instead of adding it.
5. `e2e/local-only.spec.ts` (both projects): record every request with `page.on('request')` while visiting `/`, `/library`, `/library?tab=backup`, `/palettes/new`, and performing a copy, a favourite and a create. Every request URL's origin equals the `baseURL` origin (no external hosts; `data:` and `blob:` URLs are allowed). Then `context.setOffline(true)`, click "Library" in the nav (client-side navigation) and toggle a favourite. The page still works and the favourite persists in IndexedDB.
6. `e2e/persistence.spec.ts` (both projects):
   - Favourite a palette and create "Persist Me". After `page.reload()` the favourite is still pressed and "Persist Me" is in My palettes.
   - Failure case: in a brand-new browser context (fresh storage) the same URL shows no favourites and no custom palettes.
7. `README.md` with these sections: What it is (2 lines); Requirements (Node ≥ 22.12, npm); Quick start (`npm install`, `npm run dev`, open http://localhost:5173); Production-style run (`npm run start`, http://localhost:4173); Where your data lives (IndexedDB in your browser for that exact origin; dev and preview are separate; clearing site data deletes it; use Library → Backup to export and import); Scripts table (every script in `package.json` with one line each); Testing (`npm run check`, `npx playwright install chromium`, `npm run e2e`, `npm run e2e:preview`); Phone testing (`npm run dev -- --host` exposes it on your LAN; copy-to-clipboard will not work over plain-http LAN addresses because browsers require a secure context; this is opt-in and not the default); Troubleshooting (port 5173/4173 busy → the server exits by design, stop the other process; blank "Storage unavailable" screen → allow site data for localhost; lost library after changing port → restore from backup); Privacy (no network requests, no analytics, nothing leaves your machine). Every command in the README must exist in `package.json` or be a standard npm/npx command.

### Do NOT
- Do not bind to `0.0.0.0` or enable `host: true` by default.
- Do not add a service worker, PWA manifest, backend, Docker, CI config, analytics or env vars.
- Do not add `cross-env` or any package unless it is already installed.
- Do not change app code, routes, data logic or accessible names.
- Do not claim offline support for a cold start or reload. Only already-loaded in-app navigation is promised.
- Do not use `waitForTimeout`.

### Acceptance criteria
- [ ] On a clean clone, `npm ci && npm run dev` starts and prints `Local: http://localhost:5173/` and no `Network:` line.
- [ ] `npm run start` builds and serves http://localhost:4173, printing only a Local URL (no `Network:` line). `curl -s -o /dev/null -w "%{http_code}" http://localhost:4173/` prints `200`.
- [ ] Failure case: starting `npm run start` while another process holds port 4173 exits non-zero with a port-in-use error and does not fall back to another port.
- [ ] Failure case: on Node < 22.12 (or with `npm_config_engine_strict=true` and a lowered `engines`), `npm install` fails with an engine error instead of installing.
- [ ] `local-only.spec.ts` passes: all recorded requests share the base origin. Failure case: the test would fail if any request went to another host (prove it by temporarily adding `<link rel="stylesheet" href="https://example.com/x.css">` to `index.html`, seeing the test fail, then reverting).
- [ ] The offline step passes: after `setOffline(true)`, in-app navigation to Library works and the favourite persists.
- [ ] `persistence.spec.ts` passes: the data survives reload. A fresh browser context has an empty library.
- [ ] Manual: a favourite made on http://localhost:5173 is not visible on http://localhost:4173, and the README says so.
- [ ] `grep -E "npm run [a-z:]+" README.md -o | sort -u` lists only scripts that exist in `package.json`.
- [ ] `npm run check`, `npm run e2e` and `E2E_TARGET=preview npm run e2e` all exit 0.

### Verify
```bash
rm -rf node_modules dist
npm ci                                   # exit 0
npm run check                            # exit 0
npm run e2e                              # all pass against http://localhost:5173
E2E_TARGET=preview npm run e2e           # all pass against http://localhost:4173 (Windows PowerShell: $env:E2E_TARGET="preview"; npm run e2e)
npm run start                            # prints Local: http://localhost:4173/ only
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:4173/library   # 200 (second terminal)
grep -oE "npm run [a-z:]+" README.md | sort -u   # every script name exists in package.json
```
In your browser:
1. Open http://localhost:4173, favourite two palettes, create one, and press Export backup.
2. Stop the server (Ctrl+C), run `npm run start` again, and reload. Everything is still there.
3. Open http://localhost:5173 (with `npm run dev` running). The library is empty, which is expected because it is a different origin. Import the backup file there and the data appears.

### Leaves behind
- The 7 files above.
- A finished app that runs with `npm ci && npm run dev` (development) or `npm run start` (production build), bound to localhost only.
- A README that matches the real scripts, and e2e coverage proving no external requests, persistence across reloads, and in-app offline use.