# colorhunt

A real-world colour hunt game where you find and photograph things that match a target colour, alone, with friends, or in a daily global hunt.

**Live**: https://craftbydan.github.io/colorhunt/

![colorhunt home screen](docs/screenshot.png)

Screenshot coming soon.

## How to play

1. Pick a local nickname (stored only on this device, no sign-up).
2. Choose a mode: **Play solo**, **Daily colour**, or **Play with friends**.
3. Find something nearby that matches the target colour, photograph it, and see how close you got.

Camera capture, scoring, rooms, and history are being added across the v2 prompts. No backend or accounts are required.

## Routes

- `/` — Home (mode picker and local nickname)
- `/solo` — Solo mode
- `/daily` — Daily colour and live-only board
- `/friends` — Play with friends
- `/r/:code` — Room screen
- `/history` — History, personal bests, streaks, and shareable result cards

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

Each solo round allows up to 3 attempts (with an optional 30 s or 60 s timer) and saves the best attempt to local IndexedDB history.

## Photos and privacy

When you take or upload a photo, it is drawn onto an in-browser `<canvas>` (scaled so the longest side is at most 1600px) and sampled directly on your device using a 9×9 pixel average around the reticle. Photos are never uploaded anywhere and are not stored in `localStorage` or IndexedDB during capture. If your browser blocks camera access or does not support it, you can always use **Upload a photo** instead.

## Daily colour and streaks

Every player worldwide gets the same target colour each UTC day, derived deterministically from the UTC date (`YYYY-MM-DD`).

- Play once per UTC day with up to 3 attempts; your best attempt is saved locally in IndexedDB.
- After finishing, today's result stays on screen with **Come back tomorrow** until the next UTC day begins.
- **Streaks** count consecutive UTC days with a completed daily round (playing yesterday keeps your streak alive until you play today). Your current and longest streaks are stored locally on your device.
- **Live board:** Online players in today's room share only their nickname, best score, and found hex colour (no photos or thumbnails). The board shows **live players only** who are online right now and resets when they leave—there is no permanent global leaderboard. If the live board cannot connect, daily play still works normally.

## Friends rooms

Play together in real time with no backend or accounts:

1. Open **Play with friends** and choose **Create room**.
2. Share the 5-character room code, link, or QR code with friends.
3. The host picks the number of rounds (1–10) and round timer (30, 60, or 90 seconds), then starts the game. Everyone hunts the same target colour from the host's seed.

**Privacy:** By default, only your nickname, score, and the hex colour you picked are sent to other players. Photos stay on your device. An optional **Share a small photo thumbnail** switch is off by default; when turned on, only a small JPEG thumbnail (≤ 8 KB) of the sampled spot is shared.

**Connection note:** Friends rooms connect directly between browsers over WebRTC (discovered via Trystero public Nostr relays). Some restrictive corporate, school, or mobile networks block peer-to-peer WebRTC connections. If players cannot connect, try switching networks (for example mobile data or another Wi-Fi network) and press **Retry**.

## History and sharing

Every finished Solo, Daily colour, and Friends round is stored locally in IndexedDB on your device.

- Open **History** (`/history`) to view your personal best (overall, solo, and daily), current and longest daily streaks, and past rounds newest first.
- Filter rounds by **All**, **Solo**, **Daily**, or **Friends**.
- Select **Share** on any round (or **Share result** after finishing a round) to generate a `1080×1350` PNG result card on a local `<canvas>`. On browsers that support the Web Share API with files (such as iOS Safari), the share sheet opens; otherwise the PNG downloads straight to your device. Nothing is uploaded anywhere.
- Use **Delete history** to clear all saved rounds after confirmation.

## Install and offline play

colorhunt is an installable Progressive Web App (PWA):

- **iPhone / iPad (Safari):** Open https://craftbydan.github.io/colorhunt/, tap **Share**, then **Add to Home Screen**.
- **Desktop / Android (Chrome, Edge):** Use the browser's **Install** icon in the address bar or menu.
- **Offline support:** After one online visit, **Solo**, **Daily colour** (local play), and **History** work offline, including reloads and deep links. **Friends rooms** and the **Daily live board** require an internet connection and show a clear offline message when disconnected.
- **Updates:** When a new version is deployed, an **Update available** toast appears with a **Reload** button so the app never reloads unexpectedly mid-round.

## Testing

```bash
npm run check
npm run test:coverage
npm run e2e
npm run e2e:preview
```

## Deploy

Every push to `main` runs the GitHub Actions workflow in `.github/workflows/deploy.yml`, which checks, builds, and publishes `dist/` to GitHub Pages.

- Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
- Deep links (such as `/colorhunt/r/ABCDE`) are served via a `404.html` copy of `index.html`.

## Licence

MIT
