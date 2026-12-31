# AGENTS.md — colorhunt

## Summary
colorhunt is a single-user, local-only personal colour-palette web app. It clones the *function* of colorhunt.co, not its branding. You can browse a bundled library of 96+ original 4-colour palettes, filter by tag, find palettes by colour, copy any hex with one click, save favourites, create/edit/delete your own 4-colour palettes, copy a palette as CSS/JSON/Tailwind/plain text, and back up or restore your data as a JSON file.

It runs on your machine only. There is no backend, auth, admin, payments, ads, analytics or network calls at runtime.

## Stack and why
| Layer | Choice | Why |
|---|---|---|
| Build/dev | Vite | Fast dev server, static build, no server needed |
| UI | React 19 + TypeScript (strict) | Mainstream, well-typed, easy to test |
| Routing | React Router (data router, `createBrowserRouter`, imports from `react-router`) | Real URLs for filters and tabs; testable with `createMemoryRouter` |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite` | No config file or PostCSS step; design tokens live in CSS |
| Storage | Dexie (IndexedDB) + `dexie-react-hooks` | Structured data, transactions, live queries; far more room than localStorage |
| Colour maths | culori | Real colour spaces, ΔE2000, WCAG contrast, gamut mapping |
| Validation | zod | One schema gives runtime validation and static types |
| Icons | lucide-react | Tree-shakeable SVG icons, no network |
| Unit/UI tests | Vitest + Testing Library + jsdom + fake-indexeddb | Same toolchain as Vite; IndexedDB works under test |
| E2E/a11y | Playwright + @axe-core/playwright | Real-browser checks at 390px and 1440px |
| Lint/format | ESLint (flat config) + typescript-eslint + react-hooks + jsx-a11y + Prettier | Catches bugs and a11y issues early |

## Version policy
- Where a major is named in the prompts, install that major. Otherwise resolve the latest stable release whose `peerDependencies` accept the installed Vite and React.
- Before installing any package, run `npm view <pkg> version peerDependencies`. Install with `npm install --save-exact`. Never use `--force` or `--legacy-peer-deps`. If peers conflict or a package does not exist, stop and report the exact error.
- `typescript` is set to the highest version accepted by `typescript-eslint`'s peer range.
- `tailwindcss` and `@tailwindcss/vite` must be the same exact version. `vitest` and `@vitest/coverage-v8` must be the same exact version.
- Do not run `npm update`/`npm audit fix --force` unless asked.

## Folder structure
```
colorhunt/
├─ AGENTS.md
├─ prompts.md
├─ README.md                  (prompt 7)
├─ .env.example
├─ .gitignore  .npmrc  .prettierrc.json
├─ package.json  package-lock.json
├─ index.html
├─ vite.config.ts             (Vite + Vitest config)
├─ playwright.config.ts
├─ eslint.config.js
├─ tsconfig.json  tsconfig.app.json  tsconfig.node.json
├─ e2e/                       (Playwright specs)
└─ src/
   ├─ main.tsx
   ├─ App.tsx                 (exports `routes` + `App`)
   ├─ index.css               (Tailwind import + design tokens)
   ├─ components/             (AppShell, PaletteCard, ThemeToggle, Guards)
   ├─ routes/                 (BrowsePage, LibraryPage, EditorPage, NotFoundPage)
   ├─ lib/                    (hex, color, color-ops, clipboard, palette-filter, export-formats, backup, theme)
   ├─ db/                     (schema, db, palettes-repo, favorites-repo)
   ├─ data/                   (tags.ts, seed-palettes.json, seed.ts)
   └─ test/                   (setup.ts, harness.test.ts)
```
Tests sit next to the file they test (`hex.ts` → `hex.test.ts`).

## Data model
**Conventions:** hex is always uppercase `#RRGGBB`. Seed ids are `s-001`…; custom ids are `c-<uuid>` from `crypto.randomUUID()`. Timestamps are `Date.now()` milliseconds.

| Entity | Where | Fields |
|---|---|---|
| `SeedPalette` | `src/data/seed-palettes.json` (read-only, bundled) | `id`, `colors` (exactly 4 `Hex`), `tags` (1–3 `Tag`) |
| `CustomPalette` | Dexie table `customPalettes` | `id`, `name` (1–40 chars, trimmed), `colors` (exactly 4 `Hex`), `tags` (0–3 unique `Tag`), `createdAt`, `updatedAt` |
| `Favorite` | Dexie table `favorites` | `paletteId` (a seed or custom id), `savedAt` |
| `Palette` (view type, not stored) | derived | `id`, `name?`, `colors`, `tags`, `source: 'seed' \| 'custom'` |
| `Tag` | `src/data/tags.ts` | one of: `pastel`, `vivid`, `muted`, `warm`, `cool`, `earthy`, `dark`, `light`, `retro`, `nature`, `sunset`, `ocean` |

**Dexie schema, version 1** (never edit in place; any change is a new `db.version(n)` with an upgrade function):
- `customPalettes: 'id, createdAt'`
- `favorites: 'paletteId, savedAt'`

**Other persistence:** `localStorage['colorhunt:theme']` holds `'system' | 'light' | 'dark'`. This is the only localStorage use.

**Backup file (v1):** `{ app: 'colorhunt', version: 1, exportedAt: <ISO string>, customPalettes: CustomPalette[], favorites: Favorite[] }`. Maximum size is 2,000,000 bytes.

**Integrity rules:**
- Deleting a custom palette also deletes its favourite, in one transaction.
- A favourite whose palette no longer exists is ignored on read.
- A malformed stored row is skipped on read, never thrown.

## Routes
| Path | Page |
|---|---|
| `/` | Browse (`?tag=<Tag>&sort=featured\|lightest\|darkest&color=<RRGGBB>`) |
| `/library` | Library (`?tab=favourites\|mine\|backup`; default `favourites`) |
| `/palettes/new` | Editor (create) |
| `/palettes/:id/edit` | Editor (edit a custom palette) |
| `*` | Not found |

## Conventions
- TypeScript strict. No `any`. No `// @ts-ignore`. Prefer `unknown` plus zod parsing at boundaries (file import, DB reads).
- Named exports only. One component per file. Function components and hooks only.
- Code identifiers use `color`. UI copy uses "colour" (British).
- Repos take an optional trailing `database` argument (default: the singleton `db`) so tests can inject an isolated DB. Repos throw `RepoError` with `code: 'INVALID_INPUT' | 'NOT_FOUND'`. Callers catch it and show a message.
- `useLiveQuery` returns `undefined` while loading. Handle "loading" separately from "empty".
- Colour maths only through `src/lib/color.ts` and `src/lib/color-ops.ts` (wrappers over culori). Components never import culori directly.
- Tests: Vitest with explicit imports (`globals` is off). Query by role and accessible name. No snapshot tests. No `setTimeout`/`waitForTimeout` waits; use `findBy*`/`waitFor` or Playwright auto-waiting. Each behaviour needs a happy-path test and a failure-path test. Tests that touch the DB call `resetDb()` in `beforeEach`.
- Copy-to-clipboard always goes through `copyText()`. It returns `false` on failure, and the UI always shows the failure.
- Accessibility: every control has an accessible name, a visible `:focus-visible` style, and a ≥44×44px hit area at 390px. State is never conveyed by colour alone.
- A task is done only when `npm run check` exits 0 (and `npm run e2e` from prompt 5 onward).
- Commit-sized steps: finish one prompt, run its Verify section, then stop.

## Commands
| Task | Command | Notes |
|---|---|---|
| Install (first time) | `npm install` | creates `package-lock.json` |
| Install (clean/reproducible) | `npm ci` | |
| Dev server | `npm run dev` | http://localhost:5173 (`strictPort`; exits if busy) |
| Build | `npm run build` | `tsc -b && vite build` → `dist/` |
| Preview build | `npm run preview` | http://localhost:4173 |
| Build + serve | `npm run start` | prompt 7 |
| Type-check | `npm run typecheck` | `tsc -b` |
| Lint | `npm run lint` | `eslint .`; `npm run lint:fix` to autofix |
| Format | `npm run format` / `npm run format:check` | Prettier |
| Unit tests | `npm run test` | `vitest run` |
| Watch tests | `npm run test:watch` | `vitest` |
| Coverage | `npm run test:coverage` | `vitest run --coverage` |
| E2E (once) | `npx playwright install chromium` | downloads browser |
| E2E | `npm run e2e` | `playwright test` |
| Everything | `npm run check` | typecheck → lint → format:check → test → build |

## Use / Avoid libraries
**Use:** `vite`, `@vitejs/plugin-react`, `react`, `react-dom`, `react-router`, `tailwindcss`, `@tailwindcss/vite`, `dexie`, `dexie-react-hooks`, `culori` (`@types/culori` only if types are missing), `zod`, `lucide-react`, `@fontsource-variable/inter`, `typescript`, `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`, `@testing-library/jest-dom`, `fake-indexeddb`, `@playwright/test`, `@axe-core/playwright`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier`, `globals`, `prettier`.

**Avoid (and why):**
- `react-router-dom`: dropped in React Router 8; import from `react-router`.
- Create React App: deprecated.
- Next.js/Remix/Express/any server framework: no backend is needed.
- SQLite/Prisma/Supabase/Firebase: this is local-only.
- `localforage`, raw `localStorage` for data: Dexie covers it.
- Redux/Zustand/MobX: React state, URL params and Dexie live queries are enough.
- `chroma-js`/`color`/`tinycolor2`: culori already covers it.
- `lodash`/`moment`: use native JS.
- Tailwind v3 patterns (`tailwind.config.js`, `postcss.config.js`, `@tailwind base`): this is v4.
- MUI/Chakra/Ant/Bootstrap: heavy and would fight the design tokens.
- `styled-components`/Emotion: Tailwind is the styling system.
- Jest/Enzyme: Vitest + Testing Library only.
- Google Fonts or any CDN: nothing loads over the network at runtime.
- `react-colorful` and similar pickers: the native `<input type="color">` is enough.

## Don'ts
- Don't add auth, accounts, payments, ads, analytics, telemetry, error-reporting services or any runtime network request.
- Don't copy colorhunt.co branding, logo, wording, layout assets, palette data or code. Don't scrape it. Seed palettes are hand-authored and original.
- Don't add dependencies that are not in the Use list without asking.
- Don't use `--force`, `--legacy-peer-deps`, `eslint-disable` for real findings, or `@ts-ignore`.
- Don't edit Dexie version 1 in place.
- Don't store data in localStorage (only the theme key).
- Don't use `dangerouslySetInnerHTML`, `eval` or `innerHTML`.
- Don't commit `.env` files, `dist/`, `coverage/`, `test-results/` or `playwright-report/`.
- Don't write whole-page snapshot tests or sleep-based waits.
- Don't mark a prompt done while any Acceptance criterion is unchecked.
- Don't touch files outside the current prompt's Build list, except to fix a failing check you caused.