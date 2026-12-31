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
- `/solo` — Solo mode (coming soon)
- `/daily` — Daily colour (coming soon)
- `/friends` — Play with friends (coming soon)
- `/r/:code` — Room screen (coming soon)
- `/history` — History (coming soon)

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
