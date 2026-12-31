# Build progress — colorhunt

| # | Prompt | Status | Commit | Notes |
|---|---|---|---|---|
| 0 | AGENTS.md | done | 9da709b | Copied from Markdown(1).md / Markdown(2).md |
| 1 | Project setup and test harness | done | 3dd38a7 | Added `.prettierignore` for doc markdown files; `*.tsbuildinfo` in `.gitignore` |
| 2 | Data model | in_progress | — | |
| 3 | Core loop (browse, copy, favourite, create) | pending | — | |
| 4 | Extra features (colour search, export formats, backup, harmony) | pending | — | |
| 5 | Design pass (responsive at 390px and 1440px, light and dark) | pending | — | |
| 6 | Testing and hardening | pending | — | |
| 7 | Run locally | pending | — | |

## What exists now
- Vite 8.4.6 + React 19.3.1 + TypeScript 6.0.3 (strict) + Tailwind CSS 4.3.5 + React Router 8.5.5 + Dexie 4.4.7 + dexie-react-hooks 4.4.0 + culori 4.0.2 + zod 4.6.7 + lucide-react 1.98.0.
- Test harness: Vitest 5.1.2 + jsdom 31.3.0 + Testing Library + fake-indexeddb 6.2.9 (`src/test/setup.ts`).
- Lint/format: ESLint 9.39.5 (flat config) + typescript-eslint 8.79.0 + react-hooks + jsx-a11y + Prettier 3.10.3.
- Placeholder `src/App.tsx` with `h1` "colorhunt"; `npm run check` passes.

## Waiting on you
None — 100% local-only app with no API keys, accounts, or external services required.

## Deviations
- Copied `Markdown(1).md` to `AGENTS.md` and `Markdown(2).md` to `prompts.md` so `/followthis` matches the expected filenames.
- `typescript` pinned to `6.0.3` (peer range of `typescript-eslint@8.79.0` is `>=4.8.4 <6.1.0`).
- `eslint` / `@eslint/js` pinned to `9.39.5` (peer range of `eslint-plugin-jsx-a11y@6.10.2` is `^3–^9`).
- `@testing-library/jest-dom` pinned to `6.9.1` (6.10.0 is deprecated on npm).
- Added `.prettierignore` ignoring `AGENTS.md`, `prompts.md`, `PROGRESS.md`, `Markdown(1).md`, `Markdown(2).md`, `make-pack-prompt.md` so `npm run format:check` passes without altering the prompt pack.
