# AGENTS.md — colorhunt

## Summary
colorhunt is a **real-world colour hunt game** where the app picks a target colour with a human name, you find something nearby of that colour, photograph it, and see how close you got. Modes: **Solo**, **Daily colour** (one shared UTC colour worldwide), and **Play with friends** (peer-to-peer rooms).

There is no backend, accounts, auth, payments, ads or analytics. Player nickname and game settings are stored locally in IndexedDB. Static site deployed to GitHub Pages at `https://craftbydan.github.io/colorhunt/` with Vite `base: '/colorhunt/'`.

Palette-only UI and repositories from v1 were removed in v2 prompt 9 and remain available in git history.

## Stack and why
| Layer | Choice | Why |
|---|---|---|
| Build/dev | Vite | Fast dev server, static build, no server needed |
| UI | React 19 + TypeScript (strict) | Mainstream, well-typed, easy to test |
| Routing | React Router (data router, `createBrowserRouter`, imports from `react-router`) | Real URLs for modes and room codes; testable with `createMemoryRouter` |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite` | No config file or PostCSS step; design tokens live in CSS |
| Storage | Dexie (IndexedDB) + `dexie-react-hooks` | Structured data, transactions, live queries; far more room than localStorage |
| Colour maths | culori | Real colour spaces, ΔE2000, WCAG contrast, gamut mapping |
| Validation | zod | One schema gives runtime validation and static types |
| Icons | `@phosphor-icons/react` | Consistent maintained icon set, no network |
| UI primitives | `@base-ui/react` + Tailwind | Base UI by MUI: maintained, accessible, unstyled |
| Colour swatches | `react-aria-components` | Adobe's accessible colour components |
| Toasts | `sonner` | Emil Kowalski's toast library |
| Animated numbers | `@number-flow/react` | Maxwell Barvian's number transitions |
| Motion | `motion` (`motion/react`) | Layout, enter and exit animation with reduced-motion support |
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
├─ PROGRESS.md
├─ README.md
├─ LICENSE
├─ .env.example
├─ .gitignore  .npmrc  .prettierrc.json  .prettierignore
├─ package.json  package-lock.json
├─ index.html
├─ vite.config.ts             (Vite + Vitest config, base: '/colorhunt/')
├─ playwright.config.ts
├─ eslint.config.js
├─ tsconfig.json  tsconfig.app.json  tsconfig.node.json
├─ e2e/                       (Playwright specs: a11y, capture, daily, design, flows, friends, game-flows, history, local-only, persistence, pwa, responsive, solo)
└─ src/
   ├─ main.tsx
   ├─ App.tsx                 (exports `routes` + `App`, basename: import.meta.env.BASE_URL)
   ├─ index.css               (Tailwind import + design tokens)
   ├─ data/                   (target-colors)
   ├─ components/             (AppShell, Guards, NicknameDialog, PhotoCapture, PwaPrompts, ResultsPanel, ReticlePicker, RoomShare, Scoreboard, ShareResultButton, ThemeToggle)
   ├─ routes/                 (HomePage, SoloPage, DailyPage, FriendsPage, RoomPage, HistoryPage, NotFoundPage)
   ├─ lib/                    (camera, clipboard, color, hex, motion, online, result-card, rng, sampling, scoring, share-result, streaks, targets, theme)
   ├─ net/                    (daily-session, memory-transport, protocol, room-codes, room-session, transport, trystero-transport)
   ├─ db/                     (db, rounds-repo, schema, settings-repo)
   └─ test/                   (setup.ts, harness.test.ts)
```
Tests sit next to the file they test (`hex.ts` → `hex.test.ts`).

## Component sources
| Job | Library | Why |
|---|---|---|
| Dialogs, alert dialogs, drawers, popovers, tooltips, menus, tabs, selects, sliders, switches, toggle groups, scroll areas | `@base-ui/react` + Tailwind | Base UI by MUI: maintained, accessible, unstyled |
| Colour swatches and colour inputs | `react-aria-components` | Adobe's accessible colour components |
| Toasts | `sonner` | Emil Kowalski's toast library |
| Scores, timers, counts | `@number-flow/react` | Maxwell Barvian's number transitions |
| Signature animations | `motion` (`motion/react`) | Layout, enter and exit animation with reduced-motion support |
| Icons | `@phosphor-icons/react` | Consistent maintained icon set |
| Fonts | Fontsource Bricolage Grotesque, Geist, Geist Mono | Self-hosted |

## Design direction
- **The target colour is the hero**: full-bleed colour screens with the human colour name in very large display type (`Bricolage Grotesque`) and text colour chosen by `readableTextOn`.
- **Mobile-first 390px** primary layout; 1440px desktop also feels balanced and intentional.
- **Typography**: `Bricolage Grotesque` for headings, logo, and target names; `Geist` for body and UI; `Geist Mono` for hex codes, scores, and timers (all self-hosted via Fontsource).
- **Quiet neutral chrome**: WCAG AA light and dark neutral surfaces and hairlines so the hunted colour dominates.
- **No slop**: no decorative gradients, no glassmorphism, no purple-blue AI default gradients, no emoji UI, no hand-built modals/toasts/tooltips.
- **Motion rules**: four signature moments only — target reveal (≤ 300ms), swatch comparison (≤ 300ms), score reveal via NumberFlow (up to ~800ms), and scoreboard reorder (≤ 300ms). Springs or ease-out only; nothing loops; nothing blocks input; `prefers-reduced-motion` disables all movement and counting.

## Data model
**Conventions:** hex is always uppercase `#RRGGBB`. Timestamps are `Date.now()` milliseconds.

| Entity | Where | Fields |
|---|---|---|
| `Setting` | Dexie table `settings` (v2) | `key` (primary key), `value` (string). `key: 'nickname'` holds the trimmed 1–20 char player nickname. |
| `RoundRecord` | Dexie table `rounds` (v3) | `id` (`r-...`), `mode` (`'solo' | 'daily' | 'friends'`), `targetHex`, `targetName`, `foundHex`, `foundName`, `deltaE`, `score`, `verdict`, `attempts`, `playedAt`, `dailyKey?`, `thumbnail?` |
| `CustomPalette` (legacy v1) | Dexie table `customPalettes` (kept untouched for v1→v2→v3 migration) | `id`, `name`, `colors`, `tags`, `createdAt`, `updatedAt` |
| `Favorite` (legacy v1) | Dexie table `favorites` (kept untouched for v1→v2→v3 migration) | `paletteId`, `savedAt` |

**Dexie schema:**
- **version 1** (never edit in place): `customPalettes: 'id, createdAt'`, `favorites: 'paletteId, savedAt'`
- **version 2**: `customPalettes: 'id, createdAt'`, `favorites: 'paletteId, savedAt'`, `settings: 'key'` (upgrade preserves all v1 rows)
- **version 3**: `customPalettes: 'id, createdAt'`, `favorites: 'paletteId, savedAt'`, `settings: 'key'`, `rounds: 'id, playedAt, mode, [mode+targetHex]'` (upgrade preserves all v1/v2 rows)

**Transport abstraction (`src/net/`):**
- `transport.ts` defines the `RoomTransport` interface and envelope parser (`parseEnvelope`).
- `protocol.ts` defines versioned zod schemas for `hello`, `start`, `submit`, `end`, `state`, `daily-score`, and optional ≤ 8 KB JPEG thumbnails.
- `trystero-transport.ts` is the production WebRTC transport over Trystero public Nostr relays.
- `memory-transport.ts` provides `MemoryHub` (unit tests) and a test-only `BroadcastChannel` transport (Playwright E2E, enabled only when `localStorage['colorhunt:e2e-hub']` is set and `?transport=memory` is present).
- `room-session.ts` and `daily-session.ts` wrap any `RoomTransport` with deterministic host/peer state and live scoreboard sync.

**Other persistence:** `localStorage['colorhunt:theme']` holds `'system' | 'light' | 'dark'`. This is the only localStorage use.

**Integrity rules:**
- A malformed stored row is skipped on read, never thrown.
- Nickname is trimmed, 1–20 characters, validated with zod; invalid input throws `RepoError('INVALID_INPUT')`.

## Routes
| Path | Page |
|---|---|
| `/` | Home (`HomePage`) — mode picker + local nickname |
| `/solo` | Solo (`SoloPage`) |
| `/daily` | Daily colour (`DailyPage`) |
| `/friends` | Play with friends (`FriendsPage`) |
| `/r/:code` | Room (`RoomPage`) |
| `/history` | History (`HistoryPage`) |
| `*` | Not found (`NotFoundPage`) |

## Conventions
- TypeScript strict. No `any`. No `// @ts-ignore`. Prefer `unknown` plus zod parsing at boundaries (file import, DB reads).
- Named exports only. One component per file. Function components and hooks only.
- Code identifiers use `color`. UI copy uses "colour" (British).
- Repos take an optional trailing `database` argument (default: the singleton `db`) so tests can inject an isolated DB. Repos throw `RepoError` with `code: 'INVALID_INPUT' | 'NOT_FOUND'`. Callers catch it and show a message.
- `useLiveQuery` returns `undefined` while loading. Handle "loading" separately from "empty".
- Colour maths only through `src/lib/color.ts` (wrapper over culori). Components never import culori directly.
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
| Dev server | `npm run dev` | http://localhost:5173/colorhunt/ (`strictPort`; exits if busy) |
| Build | `npm run build` | `tsc -b && vite build` → `dist/` |
| Preview build | `npm run preview` | http://localhost:4173/colorhunt/ |
| Build + serve | `npm run start` | builds and previews |
| Type-check | `npm run typecheck` | `tsc -b` |
| Lint | `npm run lint` | `eslint .`; `npm run lint:fix` to autofix |
| Format | `npm run format` / `npm run format:check` | Prettier |
| Unit tests | `npm run test` | `vitest run` |
| Watch tests | `npm run test:watch` | `vitest` |
| Coverage | `npm run test:coverage` | `vitest run --coverage` |
| E2E (once) | `npx playwright install chromium` | downloads browser |
| E2E | `npm run e2e` | `playwright test` (dev server) |
| E2E (preview) | `npm run e2e:preview` | `E2E_TARGET=preview playwright test` (production build) |
| Everything | `npm run check` | typecheck → lint → format:check → test → build |

## Use / Avoid libraries
**Use:** `vite`, `@vitejs/plugin-react`, `react`, `react-dom`, `react-router`, `tailwindcss`, `@tailwindcss/vite`, `dexie`, `dexie-react-hooks`, `culori` (`@types/culori` only if types are missing), `zod`, `@phosphor-icons/react`, `@base-ui/react`, `react-aria-components` (colour components only), `sonner`, `@number-flow/react`, `motion`, `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, `typescript`, `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`, `@testing-library/jest-dom`, `fake-indexeddb`, `@playwright/test`, `@axe-core/playwright`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier`, `globals`, `prettier`.

**Avoid (and why):**
- `lucide-react`: replaced by `@phosphor-icons/react`.
- `@fontsource-variable/inter`: replaced by Bricolage Grotesque, Geist, and Geist Mono.
- `vaul`: unmaintained since 2024; use `@base-ui/react` drawers/dialogs instead.
- Radix / shadcn copies: use `@base-ui/react` directly.
- Hand-built modals, dialogs, drawers, menus, toasts, or tooltips: use `@base-ui/react` and `sonner`.
- Decorative gradients, glassmorphism, glow, purple-blue AI gradients, emoji UI.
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
- Don't add dependencies that are not in the Use list without asking.
- Don't use `--force`, `--legacy-peer-deps`, `eslint-disable` for real findings, or `@ts-ignore`.
- Don't edit Dexie version 1 in place.
- Don't store data in localStorage (only the theme key).
- Don't use `dangerouslySetInnerHTML`, `eval` or `innerHTML`.
- Don't commit `.env` files, `dist/`, `coverage/`, `test-results/` or `playwright-report/`.
- Don't write whole-page snapshot tests or sleep-based waits.
- Don't mark a prompt done while any Acceptance criterion is unchecked.
- Don't touch files outside the current prompt's Build list, except to fix a failing check you caused.
