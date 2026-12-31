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
## Prompt 8: Deploy to GitHub Pages, MIT licence and game README

### Context
colorhunt started in v1 as a single-user, local-only colour-palette web app. v2 turns it into a **real-world colour hunt game**: the site picks a target colour with a human name, the player finds something nearby of that colour, photographs it, and gets a closeness score. Modes: Solo, With friends (peer-to-peer rooms) and a Global daily colour. It is built for Hack Club Clanker, which needs a public live link, a public repo with a README, and an open-source licence. The game is a static site: no backend, no accounts. Solo and daily play need no network after load; friends rooms and the global room will connect to public peer-discovery relays (added in prompts 14–15).

Stack after v1: Vite 8 + React 19 + TypeScript strict + React Router 8 (data router; `createBrowserRouter` from `react-router`, `RouterProvider` from `react-router/dom`) + Tailwind CSS 4 + Dexie 4 + culori + zod + lucide-react; Vitest + Testing Library + fake-indexeddb; Playwright (projects `mobile-390`, `desktop-1440`) + @axe-core/playwright; ESLint + Prettier. Conventions: code says `color`, UI copy says "colour"; named exports; a task is done only when `npm run check` and `npm run e2e` exit 0.

Repo state: public repo `github.com/craftbydan/colorhunt`, branch `main`, v1 complete (commit "chore: mark build complete in PROGRESS.md"). `src/App.tsx` exports `routes` and `App`; routes are `/` (Browse), `/library`, `/palettes/new`, `/palettes/:id/edit` and `*` (`NotFoundPage`). `vite.config.ts` binds dev to localhost:5173 and preview to localhost:4173 and has no `base`. `playwright.config.ts` uses the dev server by default and the preview build when `E2E_TARGET=preview`; `baseURL` has no path. Scripts: `dev`, `build`, `preview`, `start`, `typecheck`, `lint`, `format`, `format:check`, `test`, `test:coverage`, `e2e`, `e2e:preview`, `check`. There is no `LICENSE` and no `.github/workflows/` folder. When this pack was written, https://craftbydan.github.io/colorhunt/ returned 404, so the site has not been deployed yet.

### Goal
Every push to `main` builds the app and publishes it at https://craftbydan.github.io/colorhunt/ over HTTPS (required later for camera access). Deep links such as `/colorhunt/r/ABCDE` load the app through a `404.html` fallback. The repo has an MIT licence and a README that describes the game.

### Needs from you
- Confirm GitHub Pages uses "Source: GitHub Actions": open https://github.com/craftbydan/colorhunt/settings/pages and check that "Build and deployment → Source" is "GitHub Actions". If it is not, set it and save. The agent cannot change repo settings. If the deploy job fails because Pages is not enabled, the agent reports it and continues.
- Allow pushing to `origin main`. If pushing is not allowed, the agent commits locally and says so.
- Nothing else.

### Use these (pinned)
Already installed, exact versions in `package.json`: `vite@8` (`base`), `react-router@8`, `@playwright/test`. GitHub Actions (official; latest major releases on 31 Dec 2026: checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5): `actions/checkout@v7`, `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`. No new npm packages.

### Build
Create or modify these files (keep the total at or under 15, counting each changed e2e spec):
1. `vite.config.ts` (modify): `base: '/colorhunt/'` for every command, so local URLs match the live site. Keep host/port settings and the Vitest/coverage config.
2. `src/App.tsx` (modify): create the router with `basename: import.meta.env.BASE_URL`. No route paths change in this prompt.
3. `src/App.test.tsx` (modify): add a test that the app renders under the basename. Fix only tests that break because of the base.
4. `playwright.config.ts` (modify): dev `baseURL` and `webServer.url` become `http://localhost:5173/colorhunt/`; preview uses `http://localhost:4173/colorhunt/`. A `page.goto('/library')` with a leading slash resolves from the origin root, so change every `page.goto('/…')` in `e2e/*.spec.ts` to `page.goto('library')` (no leading slash), and `page.goto('./')` for home.
5. `.github/workflows/deploy.yml` (new): `name: Deploy to GitHub Pages`; triggers `push` on `main` and `workflow_dispatch`; `permissions: { contents: read, pages: write, id-token: write }`; `concurrency: { group: pages, cancel-in-progress: false }`. Job `build` on `ubuntu-latest`: checkout, setup-node (`node-version: 22`, `cache: npm`), `npm ci`, `npm run check`, `cp dist/index.html dist/404.html`, configure-pages, upload-pages-artifact with `path: dist`. Job `deploy`: `needs: build`, `environment: { name: github-pages, url: ${{ steps.deployment.outputs.page_url }} }`, one step `id: deployment` using deploy-pages.
6. `LICENSE` (new): the standard MIT License text, copyright line `Copyright (c) 2026 Teeradanai Kalampakorn`.
7. `README.md` (rewrite for the game): title `colorhunt`; one paragraph: a real-world colour hunt game where you find and photograph things that match a target colour, alone, with friends, or in a daily global hunt; **Live**: https://craftbydan.github.io/colorhunt/; screenshot line `![colorhunt home screen](docs/screenshot.png)` followed by `Screenshot coming soon.`; **How to play** (short, says features arrive during v2); **Run locally** (Node ≥ 22.12; `npm install`, `npm run dev`, open http://localhost:5173/colorhunt/; `npm run start`, open http://localhost:4173/colorhunt/; camera needs HTTPS or localhost); **Testing**; **Deploy** (push to `main`; Pages source GitHub Actions; `404.html` fallback); **Licence**: MIT. Every `npm run` command named must exist in `package.json`.
8. `docs/screenshot.png` (new placeholder): a small valid PNG made with a short Node script using built-in modules. Prompt 18 replaces it.
9. `PROGRESS.md` (modify): add rows 8–18 with status `pending`; mark 8 `done` at the end.

Routing choice: **404.html fallback with browser-history routing**, not hash routing. Room links (`/colorhunt/r/CODE`) stay clean and readable, and no route code changes beyond `basename`. Vite's absolute `base` keeps asset URLs working when `404.html` is served for a deep path. The cost is that Pages answers deep links with HTTP status 404 while still serving the app, which is fine for players.

### Do NOT
- Do not switch to `createHashRouter` or add redirect scripts.
- Do not deploy from a `gh-pages` branch or commit `dist/`.
- Do not add analytics, a custom domain, or external scripts or fonts.
- Do not change routes, accessible names or data logic yet.
- Do not change repo settings or force-push.

### Acceptance criteria
- [ ] `npm run build` writes `dist/index.html` whose asset URLs start with `/colorhunt/assets/`.
- [ ] With `npm run dev`, http://localhost:5173/colorhunt/ shows the app. Failure case: http://localhost:5173/ does not show a broken unstyled page (404 or redirect to `/colorhunt/` is fine).
- [ ] `npm run e2e` and `npm run e2e:preview` pass with the new base.
- [ ] `dist/404.html` produced by the workflow step is byte-identical to `dist/index.html`.
- [ ] After pushing, the "Deploy to GitHub Pages" workflow run succeeds. Failure case: if Pages is not set to GitHub Actions, the deploy job fails with a Pages error; report it instead of retrying.
- [ ] https://craftbydan.github.io/colorhunt/ shows the app, and opening https://craftbydan.github.io/colorhunt/library directly still shows the app (served via `404.html`).
- [ ] `LICENSE` contains `Copyright (c) 2026 Teeradanai Kalampakorn`.
- [ ] `README.md` links the live site and `docs/screenshot.png`, and describes the game, not the palette app.
- [ ] `npm run check` exits 0.

### Verify
```bash
npm run check                                   # exit 0
npm run build && grep -o '/colorhunt/assets/[^"]*' dist/index.html | head -3   # paths under /colorhunt/
cp dist/index.html dist/404.html && cmp dist/index.html dist/404.html && echo same
npm run e2e                                     # all pass
npm run e2e:preview                             # all pass
npm run dev                                     # second terminal:
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5173/colorhunt/   # 200
git push origin main
gh run list --workflow deploy.yml --limit 1     # completed / success (if gh is logged in)
curl -s -o /dev/null -w "%{http_code}\n" https://craftbydan.github.io/colorhunt/          # 200
curl -s https://craftbydan.github.io/colorhunt/r/ABCDE | grep -c '/colorhunt/assets/'     # 1 or more
```
In a browser: open https://craftbydan.github.io/colorhunt/, reload, and open https://craftbydan.github.io/colorhunt/r/ABCDE directly: the app loads (the room screen itself comes in prompt 14).

### Leaves behind
- The app deploys to https://craftbydan.github.io/colorhunt/ on every push to `main`, with `404.html` deep-link fallback.
- `base` is `/colorhunt/` everywhere; all local URLs include `/colorhunt/`.
- MIT `LICENSE`, a game README with a screenshot placeholder, and PROGRESS.md rows 8–18.

---

## Prompt 9: Pivot to the game shell, routes and nickname

### Context
colorhunt is becoming a **real-world colour hunt game**: the site picks a target colour with a human name, the player finds something nearby of that colour, photographs it, and gets a closeness score. Modes: Solo, With friends (rooms) and a Global daily colour. No accounts; a local nickname only. Deployed as a static site at https://craftbydan.github.io/colorhunt/ with `base` `/colorhunt/`, so local URLs are http://localhost:5173/colorhunt/ (dev) and http://localhost:4173/colorhunt/ (preview).

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 + culori + zod + lucide-react (replaced later); Vitest + Testing Library + fake-indexeddb; Playwright + axe. Conventions: code says `color`, UI copy says "colour"; named exports; one component per file; repos take an optional trailing `database` argument; Dexie versions are never edited in place, changes are a new `db.version(n)`; tests sit next to source, query by role and accessible name, and call `await resetDb()` in `beforeEach` when touching the DB.

v1 state: a palette app. Routes `/` (Browse), `/library` (favourites, my palettes, backup), `/palettes/new`, `/palettes/:id/edit`, `*`. Files include `src/components/AppShell.tsx` (nav "Primary": Browse, Library, New palette; `ThemeToggle`), `PaletteCard.tsx`, `Guards.tsx` (`ErrorBoundary`, `StorageGate`, `checkStorage`), routes `BrowsePage`, `LibraryPage`, `EditorPage`, `NotFoundPage`, `src/db/db.ts` (version 1: `customPalettes`, `favorites`), repos, `src/data/seed*`, `src/lib/{hex,color,color-ops,clipboard,palette-filter,export-formats,backup,theme}.ts`, and e2e specs `flows`, `responsive`, `a11y`, `local-only`, `persistence`.

### Goal
The app opens on a game home screen with the three modes, has placeholder screens for each game route, asks for a local nickname once, and no longer shows palette-only screens. Reusable v1 code stays; palette-only UI is removed from the app (kept in git history).

### Needs from you
Nothing required. Optional: confirm you are happy for the old palette screens to be deleted from the working tree (they stay in git history).

### Use these (pinned)
Already installed: React Router, Dexie, zod, lucide-react (kept until the design refresh in prompt 13), Tailwind tokens, Vitest, Testing Library, Playwright. No new packages.

### Build
Create or modify these files (list every file in PROGRESS.md if more are needed; removing the palette app may touch more than 15 files, which is allowed in this prompt only):
1. `src/db/db.ts` (modify): keep `version(1)` exactly as is. Add `version(2)` with the v1 stores unchanged plus `settings: 'key'`. Add an upgrade function that does nothing to existing rows. `resetDb()` also clears `settings`.
2. `src/db/settings-repo.ts` (new): `getSetting(key)`, `setSetting(key, value)`, `getNickname()`, `setNickname(name)`. Nickname: trimmed, 1–20 characters, validated with zod; invalid throws `RepoError('INVALID_INPUT')`. Optional trailing `database`.
3. `src/db/settings-repo.test.ts` (new): save and read a nickname; failure cases: blank, 21 characters; migration test: a v1 database with palette rows opens at version 2 with those rows intact and an empty `settings` table.
4. `src/routes/HomePage.tsx` (new), route `/`: `<h1>colorhunt</h1>`, a one-line explanation "Find something nearby that matches the colour. Photograph it. See how close you got.", and three large links: "Play solo" (`/solo`), "Daily colour" (`/daily`), "Play with friends" (`/friends`). A "History" link (`/history`). Shows the nickname with a "Change nickname" button.
5. `src/components/NicknameDialog.tsx` (new): on first visit, if no nickname is stored, show a dialog (native `<dialog>` is acceptable only until prompt 13 replaces it with Base UI) titled "Pick a nickname" with input "Nickname" and button "Save nickname". Explain "Stored only on this device. No sign-up." Failure: invalid nickname shows `role="alert"` "Enter a nickname (1–20 characters).". Also used by "Change nickname".
6. Placeholder pages (new): `src/routes/SoloPage.tsx` (`<h1>Solo</h1>`), `src/routes/DailyPage.tsx` (`<h1>Daily colour</h1>`), `src/routes/FriendsPage.tsx` (`<h1>Play with friends</h1>`), `src/routes/RoomPage.tsx` (`<h1>Room</h1>` showing the code from `useParams`), `src/routes/HistoryPage.tsx` (`<h1>History</h1>`). Each says "Coming soon." for now.
7. `src/App.tsx` (modify): routes under `AppShell`: `/` Home, `solo`, `daily`, `friends`, `r/:code` Room, `history`, `*` NotFound. Remove the palette routes. Old palette URLs (`/library`, `/palettes/new`) fall through to `NotFoundPage`.
8. `src/components/AppShell.tsx` (modify): nav "Primary" links: Home, Solo, Daily, Friends, History. Keep `ThemeToggle` and the 390px bottom bar; with 5 items each stays ≥ 44×44px.
9. Remove palette-only UI and its tests: `src/routes/BrowsePage.tsx` (+test), `LibraryPage.tsx` (+test), `EditorPage.tsx` (+test), `src/components/PaletteCard.tsx` (+test), `src/lib/palette-filter.ts` (+test), `src/lib/export-formats.ts` (+test), `src/lib/backup.ts` (+test), `src/lib/color-ops.ts` (+test) if nothing kept uses them, `src/db/palettes-repo.ts` (+test), `src/db/favorites-repo.ts` (+test), `src/data/*`. Keep `hex`, `color`, `clipboard`, `theme`, `ThemeToggle`, `Guards`, `NotFoundPage`, and the Dexie v1 table definitions. Before deleting, check imports with `grep`; if a kept file imports a deleted one, keep the needed helper instead.
10. e2e specs (modify): rewrite `flows.spec.ts` and `persistence.spec.ts` for the game shell (home shows three mode links; nickname saved once and remembered after reload); update `responsive.spec.ts`, `a11y.spec.ts` and `local-only.spec.ts` to visit the new routes and drop palette assertions. Keep zero `test.skip`.
11. `AGENTS.md` (modify): rewrite the Summary for the game; update the folder structure and Routes table (`/`, `/solo`, `/daily`, `/friends`, `/r/:code`, `/history`, `*`); add Dexie version 2 (`settings`); note that palette-only code was removed in v2 prompt 9 and remains in git history. Keep conventions.
12. `README.md` (modify): update routes and features for the game shell.
13. `PROGRESS.md` (modify): mark 9 done; list removed files.

### Do NOT
- Do not edit Dexie `version(1)` in place or delete v1 tables.
- Do not add sign-up, accounts or network calls.
- Do not build camera, scoring or multiplayer yet.
- Do not store the nickname in localStorage (only the theme key lives there).
- Do not leave dead palette links in the nav.

### Acceptance criteria
- [ ] http://localhost:5173/colorhunt/ shows "colorhunt" and the links "Play solo", "Daily colour", "Play with friends".
- [ ] First visit shows "Pick a nickname"; saving "Dan" hides it and shows the nickname; after reload it is not asked again. Failure case: saving a blank nickname shows "Enter a nickname (1–20 characters)." and the dialog stays open.
- [ ] `/solo`, `/daily`, `/friends`, `/r/ABCDE` (shows "ABCDE") and `/history` render their headings.
- [ ] Failure case: `/library` and `/palettes/new` show "Page not found".
- [ ] `grep -rn "PaletteCard\|BrowsePage\|LibraryPage\|EditorPage" src` prints nothing.
- [ ] A v1 database opens at version 2 without losing rows (migration test).
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm run check                                   # exit 0
npm run test:coverage                           # exit 0
npm run e2e                                     # all pass
grep -rn "PaletteCard\|BrowsePage\|LibraryPage\|EditorPage" src   # prints nothing
npm run dev
```
In a browser: open http://localhost:5173/colorhunt/, pick a nickname, open each mode link. Open http://localhost:5173/colorhunt/library: "Page not found".

### Leaves behind
- Game routes `/` , `/solo`, `/daily`, `/friends`, `/r/:code`, `/history`; local nickname in Dexie `settings` (version 2).
- Palette-only UI removed; colour maths, theme, guards and Dexie kept.
- AGENTS.md describes the game.

---


## Prompt 10: Target colours, names, seeded randomness and the daily colour

### Context
colorhunt is a **real-world colour hunt game**: the site picks a target colour with a human name (for example "Mustard Yellow"), the player finds something nearby of that colour, photographs it, and gets a closeness score. Modes: Solo, With friends (rooms where the host broadcasts a seed so everyone gets the same colour) and a Global daily colour that everyone in the world gets, derived from the UTC date. Static site at https://craftbydan.github.io/colorhunt/; local URLs include `/colorhunt/`.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 + culori + zod; Vitest + Testing Library + fake-indexeddb; Playwright + axe. Conventions: code says `color`, UI copy says "colour"; hex uppercase `#RRGGBB`; named exports; colour maths only through `src/lib/color.ts` (the only culori importer so far); tests next to source.

After prompt 9: game shell with routes `/` (Home), `/solo`, `/daily`, `/friends`, `/r/:code`, `/history`; placeholder pages; local nickname in Dexie `settings` (version 2). `src/lib/color.ts` exports `deltaE2000`, `lightness`, `contrastRatio`, `readableTextOn`; `src/lib/hex.ts` exports `normalizeHex`, `isHex`, `Hex`.

### Goal
A tested, UI-light target-colour module: a curated list of findable real-world colours with human names, a seeded random generator so the same seed always gives the same target, a daily colour from the UTC date, and a way to name any sampled colour. The Solo and Daily pages show their target.

### Needs from you
Nothing required. Optional: name colours you think are easy or hard to find nearby.

### Use these (pinned)
Resolution protocol: run `npm view <pkg> version peerDependencies` first; install with `npm install --save-exact`; never `--force` or `--legacy-peer-deps`; if it fails, stop and report the exact error.
- `color-name-list@14.90.0` (MIT, checked on npm on 31 Dec 2026). Use the curated subset export `color-name-list/bestof` (`import { colornames } from 'color-name-list/bestof'`; entries `{ name, hex }`). The full list is about 1.3 MB; `bestof` is about 200 KB. Import it only where needed.
- Already installed: `culori` via `src/lib/color.ts` (add OKLCH conversion helpers there if needed: `converter('oklch')`).

### Build
Create or modify exactly these 10 files:
1. `package.json` (modify): add `color-name-list` exact.
2. `src/lib/color.ts` (modify): add `toOklch(hex): { l: number; c: number; h: number }` (hue 0 when undefined) so other modules never import culori.
3. `src/lib/rng.ts` (new): `hashSeed(text: string): number` (32-bit FNV-1a or xmur3), `mulberry32(seed: number): () => number` returning floats in [0, 1), and `pickIndex(rand, length)`. Deterministic across browsers.
4. `src/data/target-colors.ts` (new): `TARGET_COLORS: readonly TargetColor[]` with `TargetColor = { name: string; hex: Hex }`, at least 60 entries chosen from `color-name-list/bestof` (names copied exactly from that list, hex uppercased). Rules for a fair, findable set: OKLCH lightness between 0.30 and 0.90; not near-black or near-white; no extreme neon (exclude OKLCH chroma above 0.30); spread across hue families (reds, oranges, yellows, greens, blues, purples, pinks, browns, greys), at least 5 per family where the list allows; no two targets closer than ΔE2000 8. Prefer everyday names ("Mustard", "Sky Blue", "Brick Red") over joke names. Include a short comment explaining the rules.
5. `src/lib/targets.ts` (new):
   - `targetForSeed(seed: string): TargetColor`: deterministic index into `TARGET_COLORS`.
   - `randomSeed(): string` using `crypto.getRandomValues`.
   - `utcDateKey(date: Date): string` → `YYYY-MM-DD` in UTC.
   - `dailyTarget(date: Date): TargetColor` = `targetForSeed('colorhunt-daily-' + utcDateKey(date))`.
   - `msUntilNextUtcDay(date: Date): number`.
   - `nearestColorName(hex: Hex): string`: nearest entry in `color-name-list/bestof` by `deltaE2000` (ties: first in list). Used later to name the found colour.
6. Tests: `src/lib/rng.test.ts`, `src/data/target-colors.test.ts`, `src/lib/targets.test.ts` (new). Targets tests: ≥ 60 entries; every hex strict uppercase; every name exists in `color-name-list/bestof` with the same hex; lightness and chroma rules hold; minimum pairwise ΔE ≥ 8; each hue family count. Targets tests: same seed → same target; `dailyTarget` is the same for two times on the same UTC day and can differ across days; `utcDateKey(new Date('2026-12-31T23:30:00-05:00'))` is `2027-01-01`; `nearestColorName` of a target returns that target's name; failure case: an invalid date gives a clear error rather than "Invalid Date" keys.
7. `src/routes/SoloPage.tsx` (modify): show a target: full-bleed block filled with the target colour, the target name as a large heading, and its hex in mono. Button "New colour" picks a new random seed. Optional timer choice comes in prompt 12.
8. `src/routes/DailyPage.tsx` (modify): show today's daily colour (UTC), its name and hex, the UTC date, and "Next colour in HH:MM:SS" updated every second (clear the interval on unmount).
9. `src/routes/SoloPage.test.tsx` and `src/routes/DailyPage.test.tsx` (new or extend): Solo shows a target name from `TARGET_COLORS` and "New colour" can change it; Daily shows the same target for a fixed fake date; failure case: Daily with a mocked clock at 23:59:59 UTC shows the countdown reaching the next day and a new target after rollover.
10. `PROGRESS.md` (modify): mark 10 done.

### Do NOT
- Do not import culori outside `src/lib/color.ts`.
- Do not use `Math.random` for targets that must be shared (rooms, daily).
- Do not use local time for the daily colour; UTC only.
- Do not fetch colour names over the network; bundle them.
- Do not include near-black, near-white or neon-only targets.

### Acceptance criteria
- [ ] `TARGET_COLORS` has ≥ 60 entries that pass all fairness rules in tests.
- [ ] `targetForSeed('abc')` returns the same target every time and in every browser.
- [ ] `dailyTarget` depends only on the UTC date. Failure case: 2026-12-31 23:30 at UTC−05:00 maps to 2027-01-01.
- [ ] `/solo` shows a target name and colour; "New colour" changes the target (it may occasionally repeat; pressing it up to 5 times changes it at least once).
- [ ] `/daily` shows today's daily colour and a countdown to the next UTC day.
- [ ] `nearestColorName` returns a human name for any valid hex. Failure case: invalid hex input is rejected by the caller's validation, not passed through.
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm view color-name-list version license
npm install --save-exact color-name-list@14.90.0
npm run test -- src/lib/rng.test.ts src/data/target-colors.test.ts src/lib/targets.test.ts   # pass
npm run check                                   # exit 0
npm run e2e                                     # all pass
npm run dev
```
In a browser: open http://localhost:5173/colorhunt/solo and see a named target colour; press "New colour". Open http://localhost:5173/colorhunt/daily and see today's colour and the countdown. Open the daily page in another browser: same colour.

### Leaves behind
- `TARGET_COLORS`, `targetForSeed`, `randomSeed`, `dailyTarget`, `utcDateKey`, `msUntilNextUtcDay`, `nearestColorName`, seeded RNG.
- Solo and Daily pages show their target.

---

## Prompt 11: Camera capture, reticle sampling and fallbacks

### Context
colorhunt is a **real-world colour hunt game**: a target colour with a human name is shown; the player finds something nearby of that colour, photographs it, picks the spot on the photo, and gets a closeness score. Static site on GitHub Pages (HTTPS, which camera access requires; localhost is also a secure context). Local URLs include `/colorhunt/`.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 + culori + zod + color-name-list; Vitest + Testing Library + fake-indexeddb; Playwright + axe. Conventions: code says `color`, UI copy says "colour"; hex uppercase `#RRGGBB`; named exports; one component per file; tests next to source, query by role and accessible name.

After prompt 10: `TARGET_COLORS`, `targetForSeed`, `randomSeed`, `dailyTarget`, `nearestColorName`; Solo and Daily pages show their target. Routes `/` , `/solo`, `/daily`, `/friends`, `/r/:code`, `/history`.

### Goal
From the Solo page (and reusable by Daily and rooms later), the player takes a photo with the rear camera, or picks/uploads an image when the camera is unavailable, then taps or drags a reticle on the photo to choose the spot. The app samples an averaged 9×9 pixel region there and shows the found colour and its name.

### Needs from you
- Test on your iPhone: open the live site (HTTPS) in Safari, allow camera access, and take a photo. Tell the agent if the camera does not open.
- Nothing else.

### Use these (pinned)
Browser APIs only: `navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })`, `<video>`, `<canvas>` 2D (`drawImage`, `getImageData`), `<input type="file" accept="image/*" capture="environment">` as fallback, and a plain file input for desktop upload. Already installed: `nearestColorName`, `normalizeHex`. No new packages.

### Build
Create or modify exactly these 10 files:
1. `src/lib/sampling.ts` (new): `sampleRegion(image: { data: Uint8ClampedArray; width: number; height: number }, x: number, y: number, size = 9): Hex`. Averages the `size × size` pixels centred on (`x`, `y`), clamped to the image edges (so edge taps average fewer pixels), skips fully transparent pixels, returns uppercase `#RRGGBB`. Also `rgbToHex(r, g, b)`.
2. `src/lib/sampling.test.ts` (new): a solid-colour image returns that colour; a noisy image around one colour returns a value close to it (ΔE small); edge sampling does not read outside the image; failure case: an empty image throws a clear error.
3. `src/lib/camera.ts` (new): `isCameraSupported(): boolean` (`navigator.mediaDevices?.getUserMedia` exists and `window.isSecureContext`); `startRearCamera(): Promise<MediaStream>`; `stopStream(stream)` stops all tracks; `describeCameraError(err): string` maps `NotAllowedError` → "Camera access was blocked. Allow the camera in your browser settings, or upload a photo instead.", `NotFoundError` → "No camera found. Upload a photo instead.", `NotReadableError` → "The camera is busy in another app. Close it and try again, or upload a photo.", other → "Couldn't start the camera. Upload a photo instead."
4. `src/components/PhotoCapture.tsx` (new): shows a live rear-camera preview with a "Take photo" button and a "Switch camera" button when more than one camera exists (optional). Always shows "Upload a photo" (file input; on phones `capture="environment"` opens the camera app). If the camera is unsupported or fails, show the mapped message and keep upload available. Stops the camera stream when a photo is taken, when leaving the screen, and on unmount.
5. `src/components/ReticlePicker.tsx` (new): shows the photo fitted to the width; a reticle (circle with crosshair) that follows tap and drag (pointer events), and can be moved with arrow keys when focused (Shift = bigger steps). The reticle has an accessible name "Pick spot" and announces its position. Below, a swatch of the sampled colour, its hex and `nearestColorName`, plus a magnified crop (for example 5× zoom of the sampled area). A "Use this colour" button confirms. Photos are drawn to a canvas scaled so the longest side is ≤ 1600px to keep memory low; sampling uses the canvas pixels.
6. `src/routes/SoloPage.tsx` (modify): after the target, a "Find it and take a photo" button opens `PhotoCapture`; after a photo, `ReticlePicker`; after confirming, show "Found: <name> <#hex>" and keep the photo and crop in component state for prompt 12. "Try again" returns to capture.
7. Tests: `src/lib/camera.test.ts` (error mapping; unsupported when `mediaDevices` missing), `src/components/ReticlePicker.test.tsx` (tap/keyboard move changes the sampled colour using a mocked canvas; confirm calls back with hex and crop), `src/components/PhotoCapture.test.tsx` (falls back to upload when `getUserMedia` rejects with `NotAllowedError`; upload of a non-image shows "Please choose an image."). Mock canvas and media APIs in jsdom.
8. `e2e/capture.spec.ts` (new, both projects): use Playwright's fake camera (`launchOptions` args `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream` in `playwright.config.ts`, count that file) or upload a generated PNG with four colour quadrants. Pick a spot in one quadrant and expect the found colour to match that quadrant. Failure case: deny camera permission (`context` without permission) and expect the blocked message plus the upload option. Also check that navigating away stops the camera tracks.
9. `README.md` (modify): add how photos work and that photos stay on the device.
10. `PROGRESS.md` (modify): mark 11 done.

### Do NOT
- Do not upload photos anywhere or send them over the network.
- Do not store photos in Dexie or localStorage in this prompt.
- Do not request the front camera by default.
- Do not leave camera tracks running after leaving the screen.
- Do not add image-processing libraries.

### Acceptance criteria
- [ ] On a phone over HTTPS, "Take photo" opens the rear camera and captures a frame.
- [ ] Tapping or dragging the reticle updates the sampled colour; arrow keys move it.
- [ ] Sampling a point inside one quadrant of a four-quadrant test image returns that quadrant's colour.
- [ ] Failure case: with camera permission denied, the page shows "Camera access was blocked…" and "Upload a photo" still works.
- [ ] Failure case: on a browser without `getUserMedia` or on an insecure origin, the camera button is hidden or disabled with an explanation, and upload works.
- [ ] Failure case: uploading a `.txt` file shows "Please choose an image.".
- [ ] Leaving the capture screen stops all camera tracks.
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm run test -- src/lib/sampling.test.ts src/lib/camera.test.ts src/components   # pass
npm run check                                   # exit 0
npm run e2e                                     # all pass, including capture.spec.ts
npm run dev
```
In a browser: open http://localhost:5173/colorhunt/solo, press "Find it and take a photo", allow the camera, take a photo, drag the reticle, and see the found colour and name. On a phone, use the live HTTPS site.

### Leaves behind
- `PhotoCapture`, `ReticlePicker`, `sampleRegion`, camera helpers.
- Solo flow: target → photo → pick spot → found colour.

---

## Prompt 12: Scoring, attempts and the results screen

### Context
colorhunt is a **real-world colour hunt game**: a target colour with a human name is shown; the player finds something nearby of that colour, photographs it, picks the spot with a reticle, and gets a closeness score. Static site at https://craftbydan.github.io/colorhunt/; local URLs include `/colorhunt/`.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 + culori + zod + color-name-list; Vitest + Testing Library + fake-indexeddb; Playwright + axe. Conventions: code says `color`, UI copy says "colour"; hex uppercase; named exports; colour maths only through `src/lib/color.ts`; tests next to source, query by role and accessible name.

After prompt 11: Solo flow target → `PhotoCapture` → `ReticlePicker` → found colour and crop in component state. `src/lib/color.ts` exports `deltaE2000(a, b)` (culori `differenceCiede2000`), `readableTextOn`. `nearestColorName(hex)` names colours.

### Goal
Turn a found colour into a 0–100 closeness score with a documented curve, show a results screen with target and found swatches side by side, the score, a verdict label and the photo crop, allow up to 3 attempts per round and keep the best, and save finished solo rounds to local history.

### Needs from you
Nothing required. Optional: play a few rounds and say if scoring feels too harsh or too generous.

### Use these (pinned)
Already installed: `deltaE2000` in `src/lib/color.ts`, Dexie, zod. No new packages.

### Build
Create or modify exactly these 11 files:
1. `src/lib/scoring.ts` (new):
   - `closenessScore(deltaE: number): number`: `Math.round(100 * Math.exp(-deltaE / 25))`, clamped to 0–100. Document the curve in a comment: ΔE 0 → 100; about 2 (barely noticeable) → 92; 10 → 67; 25 → 37; 50 → 14. Negative or NaN input throws `RangeError`.
   - `type Verdict = 'Perfect match' | 'Very close' | 'Close' | 'Not quite' | 'Way off'`.
   - `verdictFor(score: number): Verdict`: ≥ 95 Perfect match; ≥ 85 Very close; ≥ 65 Close; ≥ 40 Not quite; otherwise Way off.
   - `scoreAttempt(target: Hex, found: Hex): { deltaE: number; score: number; verdict: Verdict }`.
   - `MAX_ATTEMPTS = 3`; `bestAttempt(attempts)` returns the highest score, ties keep the earlier attempt.
2. `src/lib/scoring.test.ts` (new): identical colours → 100 and "Perfect match"; monotonic: larger ΔE never gives a higher score; boundary scores for verdicts; `bestAttempt` ties; failure cases: NaN and negative ΔE throw.
3. `src/db/db.ts` (modify): add `version(3)` with existing stores plus `rounds: 'id, playedAt, mode, [mode+targetHex]'`. `RoundRecord = { id: 'r-<uuid>'; mode: 'solo' | 'daily' | 'friends'; targetHex: Hex; targetName: string; foundHex: Hex; foundName: string; deltaE: number; score: number; verdict: Verdict; attempts: number; playedAt: number; dailyKey?: string; thumbnail?: Blob }`. Upgrade does not touch existing rows. `resetDb` clears `rounds`.
4. `src/db/rounds-repo.ts` (new): `saveRound(record)`, `listRounds(filter?)` newest first, `personalBest(mode?)`, `bestForTarget(targetHex)`. Validates with zod; malformed rows skipped on read. Optional trailing `database`.
5. `src/db/rounds-repo.test.ts` (new): save and list; personal best; migration from version 2 keeps settings; failure case: invalid score 101 is rejected.
6. `src/components/ResultsPanel.tsx` (new): target swatch and found swatch side by side, each labelled "Target" / "Found" with name and hex; the score as a big number (plain text until NumberFlow arrives in prompt 13) with "out of 100"; the verdict label as text (never colour alone); ΔE shown small; the photo crop; attempt counter "Attempt 2 of 3"; "Best so far: N". Buttons: "Try again" (if attempts remain), "New round", and for the last attempt "See result".
7. `src/routes/SoloPage.tsx` (modify): round state: target, attempts (max 3), best attempt. Each confirmed pick scores and shows `ResultsPanel`. When the round ends (3 attempts or the player presses "Finish round"), save one `RoundRecord` for the best attempt with mode `solo`. Optional timer: a "Timer" choice before starting (Off, 30 s, 60 s); when it reaches 0 the round ends and the best attempt so far counts (0 attempts → score 0). Show the timer as text.
8. `src/routes/SoloPage.test.tsx` (modify): a confirmed pick shows score and verdict; three attempts end the round and save one record with the best score; failure case: after 3 attempts "Try again" is gone; timer expiry ends the round.
9. `e2e/solo.spec.ts` (new, both projects): upload a test image, pick a spot, see the score, verdict and swatches; try again; finish; check History placeholder is not needed, but verify the record exists via IndexedDB in `page.evaluate` or via the History page in prompt 16. Failure case: timer 30 s with fake clock ends the round.
10. `README.md` (modify): explain scoring and verdicts briefly.
11. `PROGRESS.md` (modify): mark 12 done.

### Do NOT
- Do not change the scoring curve without documenting it and updating tests.
- Do not show verdicts by colour alone.
- Do not save every attempt as a separate round; save the best per round.
- Do not store full photos; only a small crop thumbnail if needed (full share card comes in prompt 16).

### Acceptance criteria
- [ ] Picking the exact target colour gives 100 and "Perfect match".
- [ ] Results show target and found swatches side by side, score out of 100, verdict text, and the crop.
- [ ] Up to 3 attempts per round; the best is kept and saved once to history.
- [ ] Failure case: after 3 attempts no more attempts are offered.
- [ ] Failure case: with a 30 s timer, when time runs out the round ends with the best attempt so far.
- [ ] `closenessScore(NaN)` throws `RangeError`.
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm run test -- src/lib/scoring.test.ts src/db/rounds-repo.test.ts src/routes/SoloPage.test.tsx   # pass
npm run check                                   # exit 0
npm run e2e                                     # all pass, including solo.spec.ts
npm run dev
```
In a browser: play a solo round at http://localhost:5173/colorhunt/solo with an uploaded photo; check the score, verdict, attempts and best.

### Leaves behind
- `closenessScore`, `verdictFor`, `scoreAttempt`, `MAX_ATTEMPTS`, `bestAttempt`.
- Dexie version 3 with `rounds`; `rounds-repo`.
- Results screen and solo rounds with optional timer.

---

## Prompt 13: Design refresh with curated libraries and motion

### Context
colorhunt is a **real-world colour hunt game**: target colour with a human name → find something nearby → photograph → pick the spot → closeness score. Modes: Solo (done), Daily, With friends (later). Static site at https://craftbydan.github.io/colorhunt/; local URLs include `/colorhunt/`. Mobile-first: 390px is primary, 1440px must also look good.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 + culori + zod + color-name-list; lucide-react icons and Inter font from v1; Vitest + Testing Library; Playwright + axe. Conventions: UI copy says "colour"; named exports; tests query by role and accessible name, so restyling keeps names.

After prompt 12: Home, Solo (target, capture, reticle, results, attempts, timer), Daily target and countdown, placeholders for Friends, Room, History; nickname dialog (native `<dialog>`); results panel with plain score text.

The owner wants the UI assembled from proven, human-made pieces by respected teams, not custom-invented UI. Use the assigned library for each job and do not hand-roll equivalents.

### Goal
A crafted, game-like design where the target colour is the hero: full-bleed colour screens, big type, quiet neutral chrome elsewhere. Fonts: Bricolage Grotesque for headings/logo, Geist for body/UI, Geist Mono for hex codes, scores and timers. Phosphor icons replace lucide. Base UI for generic controls, React Aria for colour swatches, sonner for toasts, NumberFlow for scores, timers and counts. Motion for a few signature moments.

### Needs from you
- Network access to npm.
- Skills: load `dandesign-core` and `dandesign-assets` if available; write the Direction block first and run the slop audit at the end. Where they conflict with this prompt's pinned choices, this prompt wins. If missing, say so in one sentence.
- Optional: review the screenshots in `docs/design/`.

### Use these (pinned)
Resolution protocol: `npm view <pkg> version peerDependencies` first; `npm install --save-exact`; never `--force` or `--legacy-peer-deps`. Checked on npm on 31 Dec 2026 (all accept React 19):
- `@fontsource-variable/bricolage-grotesque@6.0.3`, `@fontsource-variable/geist@6.0.2`, `@fontsource-variable/geist-mono@6.0.2`.
- `@phosphor-icons/react@2.1.10` (peers React ≥ 16.8).
- `@base-ui/react@1.10.0` (MUI Base UI; peers React 17–19): dialog, alert dialog, drawer, popover, tooltip, menu, tabs, select, slider, switch, toggle group, scroll area. Style with Tailwind.
- `react-aria-components@1.23.0` (Adobe): colour swatches and any colour input only (`ColorSwatch` and others).
- `sonner@2.0.8` (Emil Kowalski): all toasts.
- `@number-flow/react@0.6.2` (Maxwell Barvian): animated numbers.
- `motion@15.0.4` (Motion for React; peers React 18–19): import from `motion/react`.
- `cmdk` is not installed now; prompt 18 decides whether a command menu fits the game.
- Remove `lucide-react` and `@fontsource-variable/inter`.
- Do not install `vaul` (unmaintained since 2024), Radix, or shadcn copies.

### Build
Create or modify these files (list all in PROGRESS.md; the refresh touches most UI files):
1. `package.json`: add the packages above; remove lucide-react and Inter.
2. `AGENTS.md`: update Use/Avoid (Phosphor, the three fonts, Base UI, React Aria colour only, sonner, NumberFlow, motion; avoid lucide, Inter, vaul, Radix/shadcn, hand-built modals/toasts/tooltips, decorative gradients, glassmorphism, purple-blue AI gradients, emoji UI). Add a "Component sources" table:

| Job | Library | Why |
|---|---|---|
| Dialogs, alert dialogs, drawers, popovers, tooltips, menus, tabs, selects, sliders, switches, toggle groups, scroll areas | `@base-ui/react` + Tailwind | Base UI by MUI: maintained, accessible, unstyled |
| Colour swatches and colour inputs | `react-aria-components` | Adobe's accessible colour components |
| Toasts | `sonner` | Emil Kowalski's toast library |
| Scores, timers, counts | `@number-flow/react` | Maxwell Barvian's number transitions |
| Signature animations | `motion` (`motion/react`) | Layout, enter and exit animation with reduced-motion support |
| Icons | `@phosphor-icons/react` | Consistent maintained icon set |
| Fonts | Fontsource Bricolage Grotesque, Geist, Geist Mono | Self-hosted |

   Add a "Design direction" section: the target colour is the hero; full-bleed colour screens; big type; mobile-first 390px; quiet neutral chrome; no gradients-everywhere, glassmorphism, purple-blue AI default or emoji; motion rules below.
3. `src/index.css`: replace Inter with the three Fontsource imports; font tokens; type scale with big display sizes for target names and scores; neutral tokens meeting WCAG AA in light and dark; focus-visible ≥ 2px; reduced-motion rule.
4. `src/components/AppShell.tsx`: Phosphor icons; wordmark in display font; mount one sonner `<Toaster>` and a Base UI tooltip provider; on full-bleed game screens the chrome stays minimal.
5. `src/components/NicknameDialog.tsx`: rebuild with Base UI `Dialog`.
6. `src/routes/HomePage.tsx`, `SoloPage.tsx`, `DailyPage.tsx`, placeholder pages, `HistoryPage.tsx`: full-bleed target colour with the name in very large display type and text colour chosen by `readableTextOn`; big primary buttons; mode cards on Home.
7. `src/components/PhotoCapture.tsx` and `ReticlePicker.tsx`: restyle; reticle visible on any photo (outline plus contrasting ring); buttons ≥ 44×44px.
8. `src/components/ResultsPanel.tsx`: target and found swatches side by side using React Aria `ColorSwatch` or plain swatch blocks with labels; score with NumberFlow; verdict label.
9. `src/lib/motion.ts` (new): shared transitions. Signature moments:
   - **Target reveal**: the target colour fills the screen and the name rises in, ≤ 300ms.
   - **Swatch comparison**: target and found swatches slide in from opposite sides, ≤ 300ms.
   - **Score reveal**: the score counts up with NumberFlow and settles, up to about 800ms.
   - **Scoreboard reorder** (used in prompts 14–15): rows move with layout animations, ≤ 300ms.
   Springs or ease-out only; nothing loops; nothing blocks input; `useReducedMotion()` disables all of them (and NumberFlow gets `animated={false}`).
10. Toasts: camera errors, save errors and nickname saved use sonner where a transient message fits; inline errors stay for form validation.
11. Tests: update component tests for changed roles; add `src/lib/motion.test.ts` if useful.
12. `e2e/design.spec.ts` (new, both projects): fonts load from the app's own assets and computed families match; no external font requests; no horizontal overflow at 390 and 1440 on `/` , `/solo`, `/daily`; screenshots to `docs/design/` (home, solo target, results at both widths); reduced-motion test: with `reducedMotion: 'reduce'`, target reveal, swatches and score appear immediately without movement or counting; mid-animation test: during the score reveal, "Try again" and "New round" still respond; axe zero violations in light and dark.
13. `PROGRESS.md`: mark 13 done; note dandesign skills.

### Do NOT
- Do not hand-roll a modal, dialog, drawer, menu, toast or tooltip.
- Do not add vaul, Radix or shadcn copies.
- Do not load fonts or icons from a CDN.
- Do not use decorative gradients, glassmorphism, glow, purple-blue AI gradients or emoji.
- Do not animate beyond the signature moments, except CSS hover/focus transitions ≤ 200ms.
- Do not change routes or game logic.

### Acceptance criteria
- [ ] Headings and target names render in Bricolage Grotesque, body in Geist, hex/scores/timers in Geist Mono, all served from `/colorhunt/assets/`. Failure case: blocking other origins does not change fonts.
- [ ] `grep -rn "lucide" src package.json` prints nothing.
- [ ] The nickname dialog is a Base UI dialog; no native `<dialog>` remains.
- [ ] The results score uses NumberFlow and counts up within about 800ms; other animations finish within 300ms.
- [ ] Reduced-motion test passes: no movement or counting. Failure case: temporarily ignoring `useReducedMotion` makes it fail; revert.
- [ ] Mid-animation, buttons still respond.
- [ ] Screenshots at 390 and 1440 show no overflow; axe zero violations.
- [ ] `AGENTS.md` has the Component sources table.
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm view @base-ui/react@1.10.0 version peerDependencies
npm view sonner@2.0.8 version peerDependencies
npm view @number-flow/react@0.6.2 version peerDependencies
npm view motion version peerDependencies
npm install --save-exact @fontsource-variable/bricolage-grotesque@6.0.3 @fontsource-variable/geist@6.0.2 @fontsource-variable/geist-mono@6.0.2 @phosphor-icons/react@2.1.10 @base-ui/react@1.10.0 react-aria-components@1.23.0 sonner@2.0.8 @number-flow/react@0.6.2 motion@15.0.4
npm uninstall lucide-react @fontsource-variable/inter
npm run check                                   # exit 0
npm run e2e                                     # all pass, including design.spec.ts
grep -rn "lucide" src package.json              # prints nothing
grep -rn "<dialog" src                          # prints nothing
npm run dev
```
In a browser at 390px: open http://localhost:5173/colorhunt/solo, watch the target reveal, play to results and watch swatches slide in and the score count up. Emulate reduced motion: everything appears immediately.

### Leaves behind
- Curated design system and libraries; Component sources table in AGENTS.md.
- Signature motion moments and shared `src/lib/motion.ts`.
- Design screenshots in `docs/design/`.

---

## Prompt 14: Friends rooms with Trystero

### Context
colorhunt is a **real-world colour hunt game**: a target colour with a human name is shown; the player finds something nearby of that colour, photographs it, picks the spot with a reticle, and gets a closeness score. Modes: Solo (done), With friends (this prompt) and a Global daily colour (prompt 15). Static site on GitHub Pages at https://craftbydan.github.io/colorhunt/ with `base` `/colorhunt/`; local URLs include `/colorhunt/`. No backend and no accounts; nicknames are local only.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 (version 3: `settings`, `rounds`) + culori + zod + color-name-list; design libraries from prompt 13 (Base UI, React Aria swatches, sonner, NumberFlow, motion, Phosphor, Fontsource fonts); Vitest + Testing Library + fake-indexeddb; Playwright + axe. Conventions: UI copy says "colour"; named exports; tests next to source, query by role and accessible name.

After prompt 13: designed Solo flow with target reveal, capture, reticle, results, up to 3 attempts, optional timer. `targetForSeed(seed)`, `randomSeed()`, `scoreAttempt`, `MAX_ATTEMPTS`, `bestAttempt`, `rounds-repo`, `getNickname()`. Routes `/` , `/solo`, `/daily`, `/friends` (placeholder), `/r/:code` (placeholder showing the code), `/history`. `src/lib/motion.ts` has the scoreboard reorder animation.

### Goal
Friends can create a room, share a short code, a link `/r/CODE` and a QR code, and play together in real time, in the same place or far away. The host starts rounds; everyone gets the same target from a host-broadcast seed; a live scoreboard updates as players submit; a round timer ends the round; a results screen shows the round winner. Join, leave, host-leave and connection failure are handled with clear messages and retry. Photos never leave the device by default; only scores and the sampled colour are sent. All networking goes through a transport abstraction so tests use an in-memory fake instead of real WebRTC.

### Needs from you
- Test with a friend on two phones using the live HTTPS site: create a room, join with the QR code, play one round. Tell the agent if players cannot connect (some networks block peer-to-peer connections).
- Nothing else.

### Use these (pinned)
Resolution protocol: `npm view <pkg> version peerDependencies` first; `npm install --save-exact`; never `--force` or `--legacy-peer-deps`.
- `trystero@0.27.1` (MIT, checked on npm on 31 Dec 2026). Serverless WebRTC: public relays are used only to discover peers; game data goes directly between browsers. Default strategy is Nostr. Use `joinRoom({ appId }, roomId)`; actions via `room.makeAction(name)`; `room.onPeerJoin`, `room.onPeerLeave`, `room.getPeers()`, `room.leave()`. Check the installed package's README and types for exact names before coding, and record differences in PROGRESS.md.
- `qrcode.react@4.2.0` (ISC; peers React 16.8–19): `QRCodeSVG` from `qrcode.react`.
- Already installed: Base UI (dialog, drawer, tabs), sonner, NumberFlow, motion, zod.

### Build
Create or modify these files (aim for 12–15; list all in PROGRESS.md):
1. `package.json`: add `trystero` and `qrcode.react` exact.
2. `src/net/transport.ts` (new): interface `RoomTransport` with `selfId`, `send(type, payload, toPeerId?)`, `onMessage(handler)`, `onPeerJoin(handler)`, `onPeerLeave(handler)`, `leave()`, `onStatus(handler)` (status: `connecting | connected | failed`). Message envelope `{ v: 1, type, from, payload }` validated with zod on receipt; unknown versions or types are ignored and logged in dev.
3. `src/net/trystero-transport.ts` (new): implements `RoomTransport` with Trystero, `appId: 'colorhunt-craftbydan-v2'`, room id `'room-' + CODE`. Connection timeout (for example 20 s with no peer and no relay connection) reports `failed`.
4. `src/net/memory-transport.ts` (new): in-memory fake. A `MemoryHub` connects several transports in one process; supports simulated join, leave, drop, and delayed delivery. Used by unit tests and by e2e through a test hook: when `import.meta.env.MODE === 'test'` or a query `?transport=memory` is present **and** `localStorage['colorhunt:e2e-hub']` is set, use a `BroadcastChannel`-based hub so two Playwright browser contexts on the same origin can talk. Document that this is test-only.
5. `src/net/protocol.ts` (new): message types and zod schemas: `hello` (nickname, protocol version), `state` (host → all: phase `lobby | round | results | ended`, round number, total rounds, seed, round ends at timestamp, players), `start-round` (seed, duration), `submit` (round number, score, deltaE, foundHex, attempts, optional thumbnail), `end-round`, `next-round`, `host-left`. Thumbnails are only included when the sender opted in, and are limited to a small JPEG data URL (≤ 8 KB).
6. `src/net/room-codes.ts` (new): `createRoomCode()`: 5 characters from an unambiguous alphabet (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`) using `crypto.getRandomValues`; `normalizeRoomCode(input)` uppercases and trims; `isRoomCode`. `roomUrl(code)` builds the absolute link from `location.origin`, `import.meta.env.BASE_URL` and `r/CODE`.
7. `src/net/room-session.ts` (new): host and guest logic on top of `RoomTransport`: host is authoritative for phases, seeds and round end; guests send `hello` and `submit`; players list with join/leave; host-leave detection (host peer leaves → guests see "The host left the room."); late joiners receive `state`. Pure logic, no React.
8. `src/routes/FriendsPage.tsx` (modify): "Create room" (navigates to `/r/CODE?host=1`) and "Join room" (input "Room code", button "Join"; invalid code shows "Enter a 5-character room code.").
9. `src/routes/RoomPage.tsx` (modify): lobby with code, share link, "Copy link" (sonner toast "Link copied"), QR code (`QRCodeSVG`) of the link, player list with nicknames, host controls "Start game" and round settings (rounds 1–10, timer 30/60/90 s) using Base UI select/toggle group. Connecting state; failure state "Couldn't connect to the room. Check your connection and try again." with "Retry". Round screen: same target for everyone, countdown with NumberFlow, capture → reticle → results (reuse Solo components), up to 3 attempts, best submitted. Live scoreboard sorted by score with layout reorder animation and NumberFlow scores. Round results and final results with winner. "Leave room". Privacy note: "Only your score and the colour you picked are shared. Photos stay on your device." plus an opt-in switch "Share a small photo thumbnail" (off by default).
10. `src/components/Scoreboard.tsx` (new) and `src/components/RoomShare.tsx` (new) if it keeps files small. `RoomPage.tsx`: when a friends round ends for this player, save one `RoundRecord` with mode `friends` (best attempt) so it appears in History (prompt 16).
 (new), `src/components/RoomShare.tsx` (new) if it keeps files small.
11. Tests: `src/net/room-codes.test.ts`, `src/net/protocol.test.ts` (invalid messages rejected), `src/net/room-session.test.ts` with `MemoryHub`: host and two guests get the same target from the seed; submissions update the scoreboard; guest leaving removes them; host leaving notifies guests; late joiner gets current state; failure case: a guest submitting for an old round number is ignored; failure case: thumbnail is not included when opt-in is off.
12. `e2e/friends.spec.ts` (new, desktop project plus mobile): two browser contexts with the memory transport: host creates a room, guest joins by code, host starts, both see the same target name, both submit, scoreboard shows both nicknames; guest leaves and disappears from the host's list. Failure case: unknown room code format shows the validation message. Failure case: host closes the tab and the guest sees "The host left the room.".
13. `README.md` (modify): friends rooms, privacy, and that peer-to-peer may fail on restrictive networks.
14. `PROGRESS.md` (modify): mark 14 done.

### Do NOT
- Do not add a backend, database service, accounts or sign-up.
- Do not send photos or full images by default; thumbnails only with explicit opt-in.
- Do not let guests choose the target; the host's seed decides.
- Do not import Trystero anywhere except `trystero-transport.ts`.
- Do not trust incoming messages without zod validation.
- Do not hand-roll dialogs or toasts.

### Acceptance criteria
- [ ] "Create room" opens `/r/CODE` with a 5-character code, the link and a QR code.
- [ ] A friend opening the link or entering the code joins and appears in the player list with their nickname.
- [ ] When the host starts a round, all players see the same target colour and name.
- [ ] Submitting a score updates the live scoreboard on every player's screen.
- [ ] Failure case: entering "12" as a code shows "Enter a 5-character room code.".
- [ ] Failure case: when the host leaves, guests see "The host left the room." with a link home.
- [ ] Failure case: if connection fails or times out, the room shows "Couldn't connect to the room…" and "Retry".
- [ ] Network messages contain no photo data unless the player turned on thumbnail sharing (test asserts this).
- [ ] Unit and e2e multiplayer tests run with the in-memory transport, without real WebRTC.
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm view trystero version license
npm view qrcode.react version license peerDependencies
npm install --save-exact trystero@0.27.1 qrcode.react@4.2.0
npm run test -- src/net                               # pass
npm run check                                         # exit 0
npm run e2e                                           # all pass, including friends.spec.ts
npm run dev
```
In two browsers (or a normal and a private window): open http://localhost:5173/colorhunt/friends, create a room, join from the other window with the code or link, start a round and play. Then open the room link on the live site from a phone.

### Leaves behind
- `RoomTransport` abstraction, Trystero transport, in-memory and test BroadcastChannel transports.
- Room codes, protocol, host-authoritative room session.
- Friends lobby, room screen with QR, live scoreboard, round and final results.

---

## Prompt 15: Global daily room and streaks

### Context
colorhunt is a **real-world colour hunt game**: a target colour with a human name is shown; the player finds something nearby of that colour, photographs it, picks the spot with a reticle, and gets a closeness score. Modes: Solo, With friends (rooms), and Global: a "Daily colour" that everyone in the world gets, derived from the UTC date, plus a live global room for that day. Static site at https://craftbydan.github.io/colorhunt/; local URLs include `/colorhunt/`. No backend, no accounts.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 (version 3: `settings`, `rounds`) + culori + zod + color-name-list + trystero + qrcode.react; design libraries from prompt 13; Vitest + Testing Library + fake-indexeddb; Playwright + axe.

After prompt 14: `RoomTransport` with Trystero, memory and test transports; protocol with zod validation; `Scoreboard`. After prompt 10: `dailyTarget(date)`, `utcDateKey(date)`, `msUntilNextUtcDay(date)`. After prompt 12: scoring, attempts, `rounds` store with `mode: 'daily'` and `dailyKey`. Daily page shows today's colour and countdown.

### Goal
The Daily page lets the player play today's daily colour once per UTC day (up to 3 attempts, best counts), saves the result locally, tracks a local streak, and joins a live global room for that UTC day where online players see each other's best daily scores. The UI says honestly that the global board shows live players only and is not a permanent leaderboard.

### Needs from you
Nothing required. Optional: open the Daily page on two devices and check that both appear on the live board.

### Use these (pinned)
Already installed: `trystero@0.27.1` through `src/net/trystero-transport.ts`, the transport abstraction, zod, Dexie, NumberFlow, motion, Base UI. No new packages.

### Build
Create or modify these files (aim for 8–12; list all in PROGRESS.md):
1. `src/net/daily-session.ts` (new): joins room `'daily-' + utcDateKey(now)` through `RoomTransport`. No host: each peer announces `hello` (nickname) and broadcasts `daily-score` (dailyKey, best score, foundHex) after playing; peers request current scores on join (`daily-sync-request` / `daily-sync`). Messages validated with zod; scores for another `dailyKey` are ignored; scores outside 0–100 are ignored. Reconnect on failure with a "Retry" action.
2. `src/lib/streaks.ts` (new): `computeStreak(dailyKeys: string[], todayKey: string): { current: number; longest: number }`. A streak counts consecutive UTC days with a completed daily round ending today or yesterday (yesterday keeps the streak alive until today is played). Duplicate keys count once.
3. `src/lib/streaks.test.ts` (new): consecutive days; gap resets; played yesterday but not today keeps streak; duplicates; month and year boundaries; failure case: malformed keys are ignored.
4. `src/db/rounds-repo.ts` (modify): `getDailyRound(dailyKey)`, `listDailyKeys()`.
5. `src/routes/DailyPage.tsx` (modify): today's target; if not played today, "Play today's colour" starts capture → reticle → results with up to 3 attempts; on finish save a `daily` round with `dailyKey`. If already played, show today's result and "Come back tomorrow". Streak display "Streak: N days" with NumberFlow and "Longest: M". Live board: list of online players' nicknames and best scores for today, including yourself, sorted, with layout reorder animation; count of online players. Text: "Live players only. This board shows people who are online right now and resets when they leave. There is no permanent global leaderboard." Connection failure: "Couldn't join the live board. You can still play today's colour." with "Retry". Daily play works offline.
6. Tests: `src/net/daily-session.test.ts` with the memory transport: two peers exchange scores; a peer joining later gets existing scores; failure cases: wrong `dailyKey` ignored, score 150 ignored. `src/routes/DailyPage.test.tsx`: playing saves one daily round; replaying the same day is not offered; streak shown.
7. `e2e/daily.spec.ts` (new, both projects): play the daily colour with an uploaded image; reload; the result is shown and play is not offered again; streak shows 1. Two contexts with the memory transport: both appear on the live board after playing. Failure case: with the transport forced to fail, the live board shows the error and Retry, and daily play still works.
8. `README.md` (modify): daily colour, streaks, and the live-only board.
9. `PROGRESS.md` (modify): mark 15 done.

### Do NOT
- Do not claim a permanent or all-time global leaderboard.
- Do not use local time for the daily key or streaks; UTC only.
- Do not send photos or thumbnails in the daily room.
- Do not block daily play when the live room cannot connect.
- Do not import Trystero outside the transport file.

### Acceptance criteria
- [ ] Two browsers on the same UTC day show the same daily colour.
- [ ] Playing today's colour saves the result; after reload it shows "Come back tomorrow". Failure case: the player cannot play the same daily colour twice in one UTC day.
- [ ] Streak shows consecutive UTC days played.
- [ ] Two online players see each other on the live board with their best scores.
- [ ] The board shows the "Live players only…" note.
- [ ] Failure case: when the live room fails to connect, the page shows the error and "Retry", and daily play still works.
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm run test -- src/lib/streaks.test.ts src/net/daily-session.test.ts src/routes/DailyPage.test.tsx   # pass
npm run check                                   # exit 0
npm run e2e                                     # all pass, including daily.spec.ts
npm run dev
```
In a browser: open http://localhost:5173/colorhunt/daily, play today's colour, reload and check the result and streak. Open it in a second window and check the live board.

### Leaves behind
- Daily play once per UTC day, local streaks, live daily room with honest live-only board.

---

## Prompt 16: History, personal bests and shareable result card

### Context
colorhunt is a **real-world colour hunt game**: a target colour with a human name is shown; the player finds something nearby of that colour, photographs it, picks the spot with a reticle, and gets a closeness score. Modes: Solo, With friends, Daily. Static site at https://craftbydan.github.io/colorhunt/; local URLs include `/colorhunt/`. No accounts; data is local.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 (version 3: `settings`, `rounds`) + culori + zod + color-name-list; design libraries from prompt 13 (Base UI, React Aria swatches, sonner, NumberFlow, motion, Phosphor); Vitest + Testing Library + fake-indexeddb; Playwright + axe.

After prompt 12: `RoundRecord` in `rounds`; `listRounds`, `personalBest`, `bestForTarget`. After prompt 15: daily rounds with `dailyKey` and streaks. History page is a placeholder.

### Goal
The History page lists finished rounds, shows personal bests and the daily streak, lets the player filter by mode and delete history, and lets the player share a result as an image card generated on a canvas, using the Web Share API when available and downloading the image otherwise.

### Needs from you
- On your iPhone, open History, share a result and check the share sheet appears. Tell the agent if it downloads instead.
- Nothing else.

### Use these (pinned)
Browser APIs: Canvas 2D, `canvas.toBlob`, `navigator.share` and `navigator.canShare({ files })`, `URL.createObjectURL` for download. Already installed: Dexie, Base UI (tabs, alert dialog, select), sonner, NumberFlow, React Aria `ColorSwatch`. No new packages.

### Build
Create or modify these files (aim for 9–13; list all in PROGRESS.md):
1. `src/lib/result-card.ts` (new): `drawResultCard(canvas, data)` draws a 1080×1350 card: target colour background or split layout, target name in the display font (wait for `document.fonts.ready`), target and found swatches side by side with names and hex, score "NN / 100", verdict, mode and date, nickname, small "colorhunt" wordmark and the live URL text. `resultCardBlob(data): Promise<Blob>` (PNG). Text colours chosen with `readableTextOn`.
2. `src/lib/share-result.ts` (new): `shareResultCard(blob, filename): Promise<'shared' | 'downloaded' | 'cancelled'>`. Uses `navigator.canShare` with a `File` when available; if the user cancels (`AbortError`) return `'cancelled'`; otherwise download via an object URL and revoke it.
3. `src/components/ShareResultButton.tsx` (new): "Share result" button; toast "Result shared" or "Image downloaded" via sonner; failure toast "Couldn't create the image." 
4. `src/routes/HistoryPage.tsx` (modify): heading "History"; summary cards: personal best (all modes), best solo, best daily, current and longest streak (NumberFlow). Mode filter with Base UI tabs: All, Solo, Daily, Friends. List newest first: date, mode, target and found swatches, target name, score, verdict, and "Share" per row. Empty state: "No rounds yet. Play a round to see it here." with a link to Solo. "Delete history" opens a Base UI alert dialog "Delete all history?" with "Delete" and "Cancel"; after deleting, sonner toast "History deleted". Optional "Export history" JSON download and "Import history" if simple; not required.
5. `src/components/ResultsPanel.tsx` (modify): add `ShareResultButton` after a round ends.
6. Tests: `src/lib/result-card.test.ts` (with a mocked canvas context: draws target name, score and verdict; failure case: canvas context unavailable throws a clear error), `src/lib/share-result.test.ts` (shares when supported; falls back to download; cancel returns `'cancelled'`), `src/routes/HistoryPage.test.tsx` (lists rounds, filters by mode, personal best, delete confirmation; failure case: cancelling delete keeps rounds).
7. `e2e/history.spec.ts` (new, both projects): play a solo round, open `/history`, see the round and personal best; filter Daily shows empty state if none; share downloads a PNG when Web Share is unavailable (listen for `download`); delete history after confirmation shows empty state. Failure case: cancel delete keeps the round. axe zero violations.
8. `README.md` (modify): history and sharing.
9. `PROGRESS.md` (modify): mark 16 done.

### Do NOT
- Do not upload result images or history anywhere.
- Do not store full photos; the card uses swatches and names (a small crop is optional).
- Do not hand-roll the confirmation dialog or toasts.
- Do not delete history without confirmation.

### Acceptance criteria
- [ ] `/history` lists finished solo and daily rounds newest first with scores and verdicts.
- [ ] Personal best and streak are shown.
- [ ] Mode filter shows only rounds of that mode.
- [ ] "Share result" produces a PNG card; on desktop it downloads; on a phone with Web Share it opens the share sheet.
- [ ] Failure case: cancelling "Delete all history?" keeps the rounds.
- [ ] Failure case: with no rounds, History shows "No rounds yet…".
- [ ] `npm run check`, `npm run test:coverage` and `npm run e2e` exit 0.

### Verify
```bash
npm run test -- src/lib/result-card.test.ts src/lib/share-result.test.ts src/routes/HistoryPage.test.tsx   # pass
npm run check                                   # exit 0
npm run e2e                                     # all pass, including history.spec.ts
npm run dev
```
In a browser: play a round at http://localhost:5173/colorhunt/solo, open http://localhost:5173/colorhunt/history, share a result and open the downloaded PNG.

### Leaves behind
- History with filters, personal bests and streaks; delete with confirmation.
- Canvas result card and share/download helper.

---

## Prompt 17: Installable PWA and offline play for solo and daily

### Context
colorhunt is a **real-world colour hunt game**: a target colour with a human name is shown; the player finds something nearby of that colour, photographs it, picks the spot with a reticle, and gets a closeness score. Modes: Solo, With friends, Daily. Static site at https://craftbydan.github.io/colorhunt/ with `base` `/colorhunt/`; local URLs include `/colorhunt/`.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 + culori + zod + color-name-list + trystero + qrcode.react; design libraries from prompt 13; Vitest + Testing Library; Playwright + axe. The deploy workflow copies `dist/index.html` to `dist/404.html`.

After prompt 16: all game modes, history, share card.

### Goal
The game can be installed on a phone or desktop and Solo, Daily (local play) and History work offline after the first visit. Multiplayer shows a clear offline message. Updates are offered, not forced.

### Needs from you
- On your iPhone, open the live site in Safari, use Share → "Add to Home Screen", and open it once offline. Tell the agent if it fails.
- Nothing else.

### Use these (pinned)
Resolution protocol: `npm view <pkg> version peerDependencies` first; `npm install --save-exact --save-dev`; never `--force` or `--legacy-peer-deps`.
- `vite-plugin-pwa@2.0.0` (MIT, checked on npm on 31 Dec 2026; peer `vite` includes `^8.0.0`). Use `VitePWA` with `registerType: 'prompt'`, `injectRegister: false` and `virtual:pwa-register/react` (`useRegisterSW`).
- Already installed: Base UI, sonner, Phosphor icons.

### Build
Create or modify these files (aim for 8–12; list all in PROGRESS.md):
1. `package.json`: add `vite-plugin-pwa` exact as dev dependency.
2. `vite.config.ts` (modify): `VitePWA({ registerType: 'prompt', injectRegister: false, base: '/colorhunt/', scope: '/colorhunt/', manifest: { name: 'colorhunt', short_name: 'colorhunt', description: 'A real-world colour hunt game', start_url: '/colorhunt/', scope: '/colorhunt/', display: 'standalone', theme_color, background_color, icons: 192, 512 and a maskable 512 }, workbox: { globPatterns for js, css, html, fonts, icons, navigateFallback: '/colorhunt/index.html', navigateFallbackAllowlist: [/^\/colorhunt\//] } })`. Make sure `404.html` is also fine: it is a copy of `index.html` and is not needed in the precache twice.
3. `public/icons/` (new): `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, generated by a small script or designed simply: a flat colour block with the wordmark, no gradients. `public/favicon.svg`.
4. `index.html` (modify): manifest link is injected by the plugin; add `apple-touch-icon` and `theme-color`.
5. `src/components/PwaPrompts.tsx` (new): "Update available" toast or banner with "Reload" using sonner or a Base UI component; offline indicator "You're offline. Solo and Daily still work." shown when `navigator.onLine` is false.
6. `src/routes/FriendsPage.tsx` and `RoomPage.tsx` and the Daily live board (modify): when offline, show "You're offline. Multiplayer needs a connection." instead of trying to connect.
7. `src/vite-env.d.ts` or `src/pwa.d.ts` (new): reference `vite-plugin-pwa/react` types.
8. `e2e/pwa.spec.ts` (new, preview build, both projects): `manifest.webmanifest` is served under `/colorhunt/` with correct `start_url` and icons; service worker registers; after first load, go offline (`context.setOffline(true)`), reload `/colorhunt/solo` and `/colorhunt/daily` and play a round with an uploaded image; history loads. Failure case: offline, `/colorhunt/friends` shows the offline multiplayer message. Deep link `/colorhunt/r/ABCDE` offline loads the app shell.
9. `README.md` (modify): install and offline notes.
10. `PROGRESS.md` (modify): mark 17 done.

### Do NOT
- Do not force reloads on update.
- Do not cache cross-origin relay traffic or try to make multiplayer work offline.
- Do not change the `/colorhunt/` base or the 404 fallback.
- Do not use gradient or emoji icons.

### Acceptance criteria
- [ ] The manifest is valid and served under `/colorhunt/`; icons load.
- [ ] After one online visit, Solo, Daily and History work offline, including reload.
- [ ] Offline deep link `/colorhunt/r/ABCDE` loads the app shell.
- [ ] Failure case: offline, Friends shows "You're offline. Multiplayer needs a connection.".
- [ ] A new deployment shows "Update available" with "Reload" instead of reloading by itself.
- [ ] `npm run check`, `npm run test:coverage`, `npm run e2e` and `npm run e2e:preview` exit 0.

### Verify
```bash
npm view vite-plugin-pwa version peerDependencies
npm install --save-exact --save-dev vite-plugin-pwa@2.0.0
npm run check                                   # exit 0
npm run build && ls dist                        # manifest and sw files present
npm run e2e:preview                             # all pass, including pwa.spec.ts
npm run preview
```
In a browser: open http://localhost:4173/colorhunt/, check Application → Manifest and Service Worker in devtools, switch to offline, reload and play solo.

### Leaves behind
- Installable PWA with offline solo, daily and history; update prompt; offline multiplayer message.

---

## Prompt 18: Final testing, hardening, screenshot and README

### Context
colorhunt is a **real-world colour hunt game**: a target colour with a human name is shown; the player finds something nearby of that colour, photographs it, picks the spot with a reticle, and gets a closeness score. Modes: Solo, With friends (rooms), Daily with a live global room. Static site at https://craftbydan.github.io/colorhunt/; local URLs include `/colorhunt/`.

Stack: Vite 8 + React 19 + TypeScript strict + React Router 8 + Tailwind 4 + Dexie 4 + culori + zod + color-name-list + trystero + qrcode.react + vite-plugin-pwa; design libraries from prompt 13; Vitest + Testing Library + fake-indexeddb; Playwright (mobile-390, desktop-1440) + axe.

After prompt 17: the full game, installable and offline for solo and daily. `docs/screenshot.png` is still a placeholder.

### Goal
Harden the game: fill unit-test gaps for scoring, seeding and sampling; cover the main flows end to end, including a two-context multiplayer test with the mocked transport; axe on every route; production build check; decide whether a cmdk command menu fits; capture `docs/screenshot.png`; finish the README.

### Needs from you
- Test the live site on your iPhone: camera, share sheet, install, and a friends room with another phone.
- Nothing else.

### Use these (pinned)
Already installed test tools. `cmdk@1.1.1` (MIT, checked on npm on 31 Dec 2026) only if a command menu genuinely helps the game, for example quick actions "Play solo", "Daily colour", "Create room", "History", "Change nickname" on desktop with ⌘K/Ctrl+K. If it does not fit, do not install it and say why in PROGRESS.md. Note cmdk depends internally on some Radix packages; that is acceptable only as cmdk's own dependency.

### Build
Create or modify these files (aim for 8–15; list all in PROGRESS.md):
1. Unit tests: review and fill gaps in `src/lib/scoring.test.ts`, `src/lib/rng.test.ts`, `src/lib/targets.test.ts`, `src/lib/sampling.test.ts`, `src/net/*.test.ts`, `src/lib/streaks.test.ts`. Add boundary and failure cases: score curve values, invalid inputs, deterministic daily colour across dates, sampling at edges, malformed network messages.
2. `e2e/game-flows.spec.ts` (new or consolidate): solo round end to end; daily once per day; history and share download; friends room with two contexts on the memory transport (create, join, start, submit, scoreboard, host leaves); failure cases: camera denied falls back to upload, invalid room code, connection failure with retry.
3. `e2e/a11y.spec.ts` (modify): axe on `/` , `/solo`, `/daily`, `/friends`, `/r/ABCDE`, `/history`, in light and dark, zero violations; keyboard-only play of a solo round with an uploaded image.
4. `e2e/responsive.spec.ts` (modify): no horizontal overflow at 390 and 1440 on every route.
5. Optional `src/components/CommandMenu.tsx` and tests if cmdk fits.
6. Fix any bugs found; keep changes small and list them in PROGRESS.md.
7. `docs/screenshot.png` (replace placeholder): capture the home screen or a target screen at 1440×900 (or 390×844 mobile) from the production preview with Playwright; check it shows the designed game, not a placeholder.
8. `README.md` (modify): final README: what the game is, live link, screenshot, how to play each mode, scoring explanation, privacy (photos stay on device; rooms share scores and sampled colours only; thumbnails opt-in), live-only global board note, install/offline, run locally, testing, deploy, licence, credits for libraries.
9. `AGENTS.md` (modify): final structure, routes, Dexie versions, transport abstraction, test commands.
10. `PROGRESS.md` (modify): mark 18 done; list known limitations.

### Do NOT
- Do not skip or delete failing tests to make the suite pass.
- Do not use real WebRTC in automated tests.
- Do not add new features beyond hardening, except the optional command menu.
- Do not leave the placeholder screenshot.

### Acceptance criteria
- [ ] Unit tests cover scoring, seeding/daily colour and sampling, including failure cases.
- [ ] The two-context multiplayer e2e test passes with the mocked transport.
- [ ] Failure cases pass: camera denied → upload fallback; invalid room code → message; connection failure → error and Retry.
- [ ] axe reports zero violations on every route in light and dark.
- [ ] No horizontal overflow at 390 and 1440.
- [ ] `npm run e2e:preview` passes against the production build.
- [ ] `docs/screenshot.png` is a real screenshot of the game. Failure case: if it is still the placeholder, the prompt is not done.
- [ ] README describes the game, links the live site and screenshot, and explains privacy.
- [ ] `npm run check` exits 0.

### Verify
```bash
npm run check                                   # exit 0
npm run test:coverage                           # exit 0
npm run e2e                                     # all pass
npm run e2e:preview                             # all pass
file docs/screenshot.png                        # PNG image data, real size
curl -s -o /dev/null -w "%{http_code}\n" https://craftbydan.github.io/colorhunt/   # 200
```
In a browser: play each mode on http://localhost:4173/colorhunt/ and on the live site; check the README screenshot on GitHub.

### Leaves behind
- Hardened, tested game with real screenshot and final README.
- Known limitations recorded in PROGRESS.md.

---

## Prompt 19: Design pass 2 — colour-first poster, chips and camera layout

### Context
colorhunt is a real-world colour hunt game (target colour → find it nearby → photograph → closeness score). Prompt 13 installed the curated libraries (Base UI, React Aria, sonner, NumberFlow, motion, Phosphor, Bricolage Grotesque / Geist / Geist Mono), but the owner reviewed the live site and rejected the result as template slop. Specific failures seen in the live screenshot of `/solo` at 1440px:
- The target colour is a rounded card with tiny centred white text ("SOLO TARGET", "Royal Blue", "#4169E1") — reads as a placeholder, not a game.
- A teal brand accent (nav pill, theme pill, primary button, timer chip) fights every target colour.
- Buttons and timer chips float in a sea of empty space under the card.
- Home uses generic "icon in a teal square + title + subtitle" list cards.
- A nickname dialog blocks the first visit before the player has seen the game.
- A three-button System/Light/Dark segmented control clutters the header.

The rule from the owner: do not invent a style. Borrow proven, human-made visual patterns and apply them exactly. This prompt names them.

### Goal
The target colour IS the screen. Three borrowed patterns:
1. **Poster type** (Swiss/International typographic poster): the colour name set huge, left-aligned, bottom-left, tight tracking, with a small monospace label above it.
2. **Pantone colour chip** (the printed swatch card: a solid colour block with a white label strip underneath carrying the name and code): used everywhere a colour is shown small — Home daily tile, results target vs found, history rows, share card.
3. **Phone camera app layout** (iOS/Android camera): a bottom action bar with a large round shutter button in the centre, a secondary icon button on the left, a compact option control on the right.

### Needs from you
- Load `dandesign-core` and `dandesign-assets` if available; write the Direction block first, run the slop audit at the end. Where they conflict with this prompt, this prompt wins.
- No new dependencies. Use only the libraries prompt 13 installed.

### Build
1. **Kill the teal accent.** Remove the teal brand accent token and every use of it. Chrome is neutral ink/paper (near-black and off-white, AA in both themes). On game screens the only colour is the target colour; foreground on it comes from `readableTextOn`. Primary buttons on neutral screens are solid ink (dark text-on-paper inverted), not a hue.
2. **Solo and Daily target screens (`/solo`, `/daily`):**
   - The whole viewport background (behind the header too) is the target colour, via a CSS variable `--target` set on the route root. Header becomes transparent and uses the readable foreground colour. No rounded card, no border, no inner box.
   - Layout fills the viewport (`min-h-dvh`, flex column): header at top, poster type block anchored bottom-left above the action bar, action bar at the bottom respecting `env(safe-area-inset-bottom)`. No empty band below content.
   - Poster block: label in Geist Mono 12px, uppercase, letter-spacing 0.14em ("SOLO" or "TODAY'S COLOUR · #12"); colour name in Bricolage Grotesque, weight 800, `font-size: clamp(56px, 15vw, 168px)`, line-height 0.9, letter-spacing −0.035em, wraps across lines naturally; hex below in Geist Mono 16px. One short instruction line in Geist 16px at 80% opacity.
   - Action bar (camera pattern): centre a round shutter button 76px diameter (solid readable-foreground fill with a 4px ring offset in the same colour at 40% opacity, Phosphor `Camera` icon in the target colour), accessible name unchanged ("Find it and take a photo"). Left: 48px circular icon button "New colour" (Phosphor `ArrowsClockwise`). Right: timer as a compact Base UI toggle group (Off / 30s / 60s) in Geist Mono, styled in readable-foreground outlines, no hue.
   - Daily shows the countdown to the next colour in Geist Mono with NumberFlow, top-right under the header.
   - **1440px:** split layout — target colour fills the left ~62% full height with the poster block; right column on neutral paper holds instructions, timer and buttons (shutter still round and large). No centred narrow column with empty margins.
3. **Pantone chip component** `src/components/ColourChip.tsx`: a block of the colour (aspect 1:1 by default, prop for size) above a white (light) / near-white (dark theme stays white — like real printed chips) label strip with the name in Geist 600 and the hex in Geist Mono, both in near-black. 2px radius at most — chips are paper, not app cards. Subtle 1px neutral outline so white/near-white colours stay visible. Use React Aria `ColorSwatch` for the block if it fits; otherwise a div with `role="img"` and an accessible label "<name>, <hex>".
4. **Home (`/`):**
   - Hero: today's daily colour as a large chip (full width at 390, ~520px at 1440) with the poster-style name on the colour block and countdown in mono; the whole chip links to `/daily`.
   - Below: two large tiles side by side (stacked at 390): "Solo" showing a live random preview colour filling the tile with the word in poster type, and "Friends" showing four small chips fanned like a swatch book. No icon-in-square list cards anywhere.
   - Wordmark: "colorhunt" in Bricolage 800 with a logo mark of four tiny chips in a row (not the current gradient square).
5. **Results (`ResultsPanel`):** target and found shown as two chips side by side (labels "Target" / "You found"), score huge in Geist Mono with NumberFlow (clamp 64–120px), verdict word in Bricolage under it. Buttons in the camera-style bar.
6. **Nickname:** do not open on first visit. Ask (Base UI Dialog) only when the player first joins a friends room or the global room. Home shows "Playing as <name> · change" small in the footer if set.
7. **Theme control:** replace the three-button segmented control with a single icon button opening a Base UI Menu (System / Light / Dark). On target screens it uses the readable foreground colour.
8. **Motion (replace prompt 13's target reveal):** when a new target appears, the new colour expands as a circular clip-path wipe from the button that triggered it (or from screen centre on first load), ≤ 400ms ease-out, then the poster name rises 12px into place ≤ 250ms. `useReducedMotion()` → instant swap. Nothing loops.
9. **History rows and share card:** use `ColourChip` for each round's target and found.
10. **Tests:** update component tests for any changed structure (accessible names stay the same). Add `e2e/design-v2.spec.ts` (both viewports):
    - On `/solo`, `getComputedStyle(route root).backgroundColor` equals the target hex shown on screen, and the root covers the full viewport width and height.
    - Target name computed `font-size` ≥ 56px at 390 and ≥ 120px at 1440; font family Bricolage Grotesque.
    - The shutter button bounding box is ≥ 72×72 and is horizontally centred within 8px at 390.
    - No element on `/`, `/solo`, `/daily` has a computed colour, background or border equal to the old teal accent value (record the old value from git history in the test).
    - First visit to `/` with empty storage: no dialog is open.
    - No horizontal overflow; axe zero violations in light and dark; reduced-motion makes the wipe instant.
    - Save screenshots to `docs/design/v2/` (home, solo, daily, results at 390 and 1440, light and dark).
11. **AGENTS.md:** replace the "Design direction" section with these three patterns, the no-teal rule and the measurable sizes above. **PROGRESS.md:** add a row for 19 and mark it done.

### Do NOT
- Do not keep any rounded card around the target colour on target screens.
- Do not introduce any brand hue; the target colour is the only colour.
- Do not add gradients, glass, glow, shadows larger than 1px outlines on chips, or emoji.
- Do not change game logic, scoring, routes or storage.
- Do not add dependencies.

### Acceptance criteria
- [ ] `docs/design/v2/` screenshots show the target colour filling the whole `/solo` and `/daily` screen with a huge bottom-left colour name and a round centred shutter button.
- [ ] `e2e/design-v2.spec.ts` passes in both projects; temporarily restoring the rounded card makes the background/size checks fail; revert.
- [ ] No teal anywhere (test passes); `grep -rni "teal" src` prints nothing.
- [ ] First visit shows no nickname dialog.
- [ ] `npm run check` and `npm run e2e` pass.
- [ ] Committed as "prompt 19: design pass 2, colour-first poster, chips and camera layout".
