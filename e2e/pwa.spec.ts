import { expect, test } from '@playwright/test'

interface FilePayloadBuffer {
  readonly byteLength: number
}

const NodeBuffer = (
  globalThis as unknown as {
    Buffer: { from(input: string, encoding: 'base64' | 'utf8'): FilePayloadBuffer }
  }
).Buffer

const nodeProcess = (globalThis as { process?: { env?: Record<string, string | undefined> } })
  .process
const isPreview = nodeProcess?.env?.E2E_TARGET === 'preview'

// Minimal valid 1x1 solid red PNG (#FF0000)
const RED_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'

function createRedPngBuffer(): FilePayloadBuffer {
  return NodeBuffer.from(RED_PNG_BASE64, 'base64')
}

interface WebManifest {
  name?: string
  short_name?: string
  start_url?: string
  scope?: string
  display?: string
  icons?: Array<{ src: string; sizes: string; type?: string; purpose?: string }>
}

test.describe('PWA and offline mode', () => {
  test('serves valid manifest and icons under /colorhunt/', async ({ page, request }) => {
    if (!isPreview) {
      await page.goto('')
      await expect(page).toHaveTitle('colorhunt')
      return
    }

    await page.goto('')
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href')
    expect(manifestHref).toBeTruthy()

    const manifestRes = await request.get('/colorhunt/manifest.webmanifest')
    expect(manifestRes.status()).toBe(200)
    const manifest = (await manifestRes.json()) as WebManifest

    expect(manifest.name).toBe('colorhunt')
    expect(manifest.start_url).toBe('/colorhunt/')
    expect(manifest.scope).toBe('/colorhunt/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons?.length).toBeGreaterThanOrEqual(3)

    for (const icon of manifest.icons ?? []) {
      const iconRes = await request.get(icon.src)
      expect(iconRes.status()).toBe(200)
    }

    const appleIconRes = await request.get('/colorhunt/icons/apple-touch-icon.png')
    expect(appleIconRes.status()).toBe(200)
    const faviconRes = await request.get('/colorhunt/favicon.svg')
    expect(faviconRes.status()).toBe(200)
  })

  test('offline solo, daily, history, deep link, and friends message', async ({
    page,
    context,
  }) => {
    if (!isPreview) {
      await page.goto('friends')
      await context.setOffline(true)
      await page.evaluate(() => window.dispatchEvent(new Event('offline')))
      await expect(page.getByTestId('offline-banner')).toContainText(
        "You're offline. Solo and Daily still work.",
      )
      await expect(page.getByTestId('friends-offline-message')).toContainText(
        "You're offline. Multiplayer needs a connection.",
      )
      await context.setOffline(false)
      return
    }

    // Visit online once so the service worker registers and precaches assets.
    await page.goto('')
    const swActivated = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) {
        return false
      }
      const registration = await navigator.serviceWorker.ready
      return Boolean(registration.active)
    })
    expect(swActivated).toBe(true)

    // Ensure the page is controlled by the service worker before going offline.
    await page.reload()
    const isControlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller))
    expect(isControlled).toBe(true)

    await context.setOffline(true)

    // Solo reloads and plays a round offline.
    await page.goto('solo')
    await expect(page.getByTestId('offline-banner')).toContainText(
      "You're offline. Solo and Daily still work.",
    )
    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await page.getByLabel(/upload a photo/i).setInputFiles({
      name: 'red-offline.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })
    await page.getByRole('button', { name: /use this colour/i }).click()
    await expect(page.getByTestId('results-panel')).toBeVisible()
    await page.getByRole('button', { name: /finish round/i }).click()
    await expect(page.getByRole('button', { name: /new round/i })).toBeVisible()

    // Daily reloads offline, shows offline message on live board, and plays locally.
    await page.goto('daily')
    await expect(page.getByTestId('daily-offline-message')).toContainText(
      "You're offline. Multiplayer needs a connection.",
    )
    await page.getByRole('button', { name: /play today's colour/i }).click()
    await page.getByLabel(/upload a photo/i).setInputFiles({
      name: 'daily-offline.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })
    await page.getByRole('button', { name: /use this colour/i }).click()
    await expect(page.getByTestId('results-panel')).toBeVisible()
    await page.getByRole('button', { name: /finish round/i }).click()
    await expect(page.getByTestId('daily-completed-card')).toBeVisible()

    // History loads offline with saved rounds.
    await page.goto('history')
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()

    // Friends shows the offline multiplayer message.
    await page.goto('friends')
    await expect(page.getByTestId('friends-offline-message')).toContainText(
      "You're offline. Multiplayer needs a connection.",
    )

    // Deep link loads app shell offline.
    await page.goto('r/ABCDE')
    await expect(page.getByRole('heading', { name: /Room ABCDE/i })).toBeVisible()
    await expect(page.getByText("You're offline. Multiplayer needs a connection.")).toBeVisible()

    await context.setOffline(false)
  })
})
