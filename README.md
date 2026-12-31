# colorhunt

A real-world colour hunt game where you get a target colour with a human name, find something nearby that matches it, photograph it, pick the exact spot with a reticle, and see how close you got.

**Live**: https://craftbydan.github.io/colorhunt/

![colorhunt home screen](docs/screenshot.png)

## How to play

1. Pick a local nickname (stored only on this device, no sign-up).
2. Choose a mode:
   - **Solo** (`/solo`): Hunt a random target colour with up to 3 attempts and an optional 30 s or 60 s timer. Your best attempt is saved locally.
   - **Daily colour** (`/daily`): One shared target colour worldwide each UTC day, playable once per day with up to 3 attempts. Track your local daily streak and optionally compare scores on the live-only board.
   - **Play with friends** (`/friends` → `/r/:code`): Create a 5-character room, share the code, link, or QR code, pick rounds (1–10) and timer (30, 60, or 90 s), and race friends in real time over WebRTC.
3. Find something nearby matching the target colour, tap **Take a photo** (or **Upload a photo** if camera access is blocked or unavailable), move the reticle onto the best spot, and confirm to see your closeness score.

No backend, accounts, ads, or analytics are required.

## Scoring

Found colours are compared against the target using the CIEDE2000 colour difference (`ΔE`) and converted into a 0–100 closeness score:

```
score = round(100 × exp(-ΔE / 25))
```

Reference points: `ΔE 0` → `100`, `ΔE 2` (barely noticeable) → `92`, `ΔE 10` → `67`, `ΔE 25` → `37`, `ΔE 50` → `14`.

Verdicts:

- **95–100**: Perfect match
- **85–94**: Very close
- **65–84**: Close
- **40–64**: Not quite
- **0–39**: Way off

## Privacy

- **Photos stay on your device:** When you take or upload a photo, it is drawn onto an in-browser `<canvas>` (scaled so the longest side is at most 1600px) and sampled directly on your device using a 9×9 pixel average around the reticle. Photos are never uploaded anywhere and are not stored in `localStorage` or IndexedDB during capture.
- **Rooms share scores and sampled colours only:** In Friends rooms and the Daily live board, only your nickname, score, and found hex colour are shared with other connected players.
- **Thumbnails are opt-in:** In Friends rooms, the **Share a small photo thumbnail** switch is off by default. When turned on, only a small JPEG thumbnail (≤ 8 KB) of the sampled spot is sent to peers in that room.
- **Share cards are generated locally:** **Share** creates a `1080×1350` PNG on a local `<canvas>` and hands it to the Web Share API or downloads it directly.

## Daily colour and live-only board

Every player worldwide gets the same target colour each UTC day (`YYYY-MM-DD`).

- Play once per UTC day with up to 3 attempts; your best attempt is saved locally in IndexedDB.
- After finishing, today's result stays on screen with **Come back tomorrow** until the next UTC day begins.
- **Streaks** count consecutive UTC days with a completed daily round (playing yesterday keeps your streak alive until you play today).
- **Live-only global board:** Because there is no backend, the Daily board shows **live players only** who are currently online in today's peer-to-peer room and resets as they leave. There is no permanent global leaderboard. If the live board cannot connect, daily play still works normally.

## History

Open **History** (`/history`) to view your personal best (overall, solo, and daily), current and longest daily streaks, and past rounds newest first. Filter by **All**, **Solo**, **Daily**, or **Friends**, share any round as a PNG card, or clear all saved rounds with **Delete history**.

## Install and offline play

colorhunt is an installable Progressive Web App (PWA):

- **iPhone / iPad (Safari):** Open https://craftbydan.github.io/colorhunt/, tap **Share**, then **Add to Home Screen**.
- **Desktop / Android (Chrome, Edge):** Use the browser's **Install** icon in the address bar or menu.
- **Offline support:** After one online visit, **Solo**, **Daily colour** (local play), and **History** work offline, including reloads and deep links. **Friends rooms** and the **Daily live board** require an internet connection and show a clear offline message when disconnected.
- **Updates:** When a new version is deployed, an **Update available** toast appears with a **Reload** button so the app never reloads mid-round.

## Connection note (Friends rooms)

Friends rooms connect directly between browsers over WebRTC, discovered via Trystero public Nostr relays. Restrictive corporate, school, or mobile networks sometimes block peer-to-peer WebRTC traffic. If you cannot connect, try another network and select **Retry**.

## Run locally

Requires Node.js >= 22.12.

```bash
npm install
npm run dev
```

Open http://localhost:5173/colorhunt/.

To run the production build locally:

```bash
npm run start
```

Open http://localhost:4173/colorhunt/.

Camera access requires HTTPS or `localhost`.

## Testing

```bash
npm run typecheck      # TypeScript strict check
npm run lint           # ESLint (flat config)
npm run format:check   # Prettier check
npm run test           # Vitest unit & component tests
npm run test:coverage  # Vitest with coverage report
npm run build          # Production build to dist/
npm run check          # typecheck + lint + format:check + test + build
npm run e2e            # Playwright E2E + axe (dev server)
npm run e2e:preview    # Playwright E2E + axe (production preview build)
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which checks, builds, and publishes `dist/` to GitHub Pages.

- Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
- Deep links (such as `/colorhunt/r/ABCDE`) are served via a `404.html` copy of `index.html`.

## Credits

Built with:

- [React](https://react.dev/), [Vite](https://vite.dev/), [TypeScript](https://www.typescriptlang.org/), [React Router](https://reactrouter.com/), and [Tailwind CSS](https://tailwindcss.com/)
- [Dexie](https://dexie.org/) & `dexie-react-hooks` (IndexedDB storage)
- [culori](https://culorijs.org/) (CIEDE2000 colour maths & WCAG contrast)
- [color-name-list](https://github.com/meodai/color-names) (human colour names)
- [zod](https://zod.dev/) (runtime schema validation)
- [Trystero](https://github.com/dmotz/trystero) (serverless WebRTC peer-to-peer rooms)
- [qrcode.react](https://github.com/zpao/qrcode.react) (QR codes for room invites)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (service worker & offline caching)
- [Base UI](https://base-ui.com/), [React Aria Components](https://react-spectrum.adobe.com/react-aria/), [Sonner](https://sonner.emilkowal.ski/), [NumberFlow](https://number-flow.barvian.me/), [Motion](https://motion.dev/), and [Phosphor Icons](https://phosphoricons.com/)
- [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque), [Geist](https://fontsource.org/fonts/geist), and [Geist Mono](https://fontsource.org/fonts/geist-mono) via Fontsource
- [Vitest](https://vitest.dev/), [Testing Library](https://testing-library.com/), [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB), [Playwright](https://playwright.dev/), and [@axe-core/playwright](https://github.com/dequelabs/axe-core-npm)

## Licence

MIT
