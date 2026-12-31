# colorhunt

A single-user, local-only personal colour-palette web app for browsing, saving, creating, and exporting 4-colour palettes.
Everything runs in your browser on your own machine with no backend, no accounts, and no network requests at runtime.

## Requirements

- Node.js ≥ 22.12.0 (`engine-strict=true` is enabled in `.npmrc`)
- npm

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Production-style run

```bash
npm run start
```

This builds the app into `dist/` and serves it locally at http://localhost:4173.

## Where your data lives

Your favourites and custom palettes are stored in your browser's **IndexedDB** under the exact origin you open (`scheme + host + port`):

- `http://localhost:5173` (development server) and `http://localhost:4173` (preview/production build) have **separate** libraries.
- Clearing site data in your browser deletes your saved palettes and favourites.
- Use **Library → Backup** to export a JSON backup file and import it again whenever you switch origins or want a safe copy.

Your theme preference (`system`, `light`, or `dark`) is stored in `localStorage` under `colorhunt:theme`.

## Scripts

| Script                  | Purpose                                                                   |
| ----------------------- | ------------------------------------------------------------------------- |
| `npm run dev`           | Start the Vite development server on `http://localhost:5173`              |
| `npm run build`         | Type-check and build the production bundle into `dist/`                   |
| `npm run preview`       | Serve the existing `dist/` build on `http://localhost:4173`               |
| `npm run start`         | Build and serve the production bundle on `http://localhost:4173`          |
| `npm run typecheck`     | Run TypeScript type checking (`tsc -b`)                                   |
| `npm run lint`          | Run ESLint across the project                                             |
| `npm run lint:fix`      | Run ESLint and automatically fix issues where possible                    |
| `npm run format`        | Format all files with Prettier                                            |
| `npm run format:check`  | Check formatting with Prettier without modifying files                    |
| `npm run test`          | Run unit and component tests once with Vitest                             |
| `npm run test:watch`    | Run Vitest in watch mode                                                  |
| `npm run test:coverage` | Run Vitest with V8 coverage reporting                                     |
| `npm run e2e`           | Run Playwright end-to-end tests against `http://localhost:5173`           |
| `npm run e2e:preview`   | Build and run Playwright end-to-end tests against `http://localhost:4173` |
| `npm run check`         | Run typecheck, lint, format check, unit tests, and production build       |

## Testing

```bash
npm run check
npx playwright install chromium
npm run e2e
npm run e2e:preview
```

On Windows PowerShell, run the preview E2E suite with:

```powershell
$env:E2E_TARGET="preview"; npm run e2e
```

## Phone testing

To test on a phone on the same local network, opt in explicitly with:

```bash
npm run dev -- --host
```

This is not the default. Note that copy-to-clipboard will not work over plain-HTTP LAN addresses because browsers require a secure context (`localhost` or HTTPS) for the Clipboard API.

## Troubleshooting

- **Port 5173 or 4173 is already in use:** Both servers use `strictPort: true` and exit non-zero by design instead of silently picking another port. Stop the other process using that port and re-run.
- **Blank "Storage unavailable" screen:** In **Chrome**, allow site data / cookies for `localhost` (Settings → Privacy and security → Site settings → On-device site data) and make sure you are not blocking IndexedDB in the current profile or Incognito window.
- **Library looks empty after switching ports:** IndexedDB is scoped per origin, so `http://localhost:5173` and `http://localhost:4173` do not share data. Export your backup from the original URL and import it via **Library → Backup** on the new one.

## Privacy

colorhunt makes no external network requests at runtime, includes no analytics or telemetry, and never sends your palettes or preferences off your machine. Once loaded, in-app navigation and palette edits continue to work even if you go offline.
