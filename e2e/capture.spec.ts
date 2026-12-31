import { expect, test, type Page } from '@playwright/test'

interface FilePayloadBuffer {
  readonly byteLength: number
}

const NodeBuffer = (
  globalThis as unknown as {
    Buffer: { from(input: string, encoding: 'base64' | 'utf8'): FilePayloadBuffer }
  }
).Buffer

async function generateQuadrantPngBuffer(page: Page): Promise<FilePayloadBuffer> {
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 200
    canvas.height = 200
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#FF0000'
    ctx.fillRect(0, 0, 100, 100)
    ctx.fillStyle = '#00FF00'
    ctx.fillRect(100, 0, 100, 100)
    ctx.fillStyle = '#0000FF'
    ctx.fillRect(0, 100, 100, 100)
    ctx.fillStyle = '#FFFF00'
    ctx.fillRect(100, 100, 100, 100)
    return canvas.toDataURL('image/png')
  })
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
  return NodeBuffer.from(base64, 'base64')
}

test('uploads a 4-quadrant image, picks a spot, and shows the matching colour', async ({
  page,
}) => {
  await page.goto('solo')

  const pngBuffer = await generateQuadrantPngBuffer(page)

  await page.getByRole('button', { name: /find it and take a photo/i }).click()

  const fileInput = page.locator('input[type="file"]')
  await fileInput.setInputFiles({
    name: 'quadrants.png',
    mimeType: 'image/png',
    buffer: pngBuffer as never,
  })

  const stage = page.getByTestId('reticle-stage')
  await expect(stage).toBeVisible()
  const box = await stage.boundingBox()
  expect(box).not.toBeNull()

  // Click in the top-left red quadrant (25%, 25%)
  await page.mouse.click(box!.x + box!.width * 0.25, box!.y + box!.height * 0.25)
  await expect(page.getByText('#FF0000', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: /use this colour/i }).click()
  await expect(page.getByTestId('results-found-swatch')).toContainText('Found')
  await expect(page.getByText('#FF0000', { exact: true })).toBeVisible()
})

test('uploading a non-image file shows an error alert', async ({ page }) => {
  await page.goto('solo')
  await page.getByRole('button', { name: /find it and take a photo/i }).click()

  const fileInput = page.locator('input[type="file"]')
  await fileInput.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: NodeBuffer.from('not an image', 'utf8') as never,
  })

  await expect(page.getByRole('alert').filter({ hasText: 'Please choose an image.' })).toBeVisible()
})

test('shows blocked message and upload option when camera permission is denied', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: () =>
          Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
        enumerateDevices: () => Promise.resolve([]),
      },
    })
  })

  await page.goto('solo')
  await page.getByRole('button', { name: /find it and take a photo/i }).click()

  await expect(
    page.getByRole('alert').filter({ hasText: /Camera access was blocked/ }),
  ).toBeVisible()
  await expect(page.getByText(/Upload a photo/)).toBeVisible()
})

test('navigating away stops active camera tracks', async ({ page }) => {
  await page.addInitScript(() => {
    const state = { trackCount: 0, stoppedCount: 0 }
    ;(window as unknown as { __cameraTestState: typeof state }).__cameraTestState = state

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: () => {
          state.trackCount += 1
          const track = {
            stop: () => {
              state.stoppedCount += 1
            },
          }
          return Promise.resolve({
            getTracks: () => [track],
          })
        },
        enumerateDevices: () => Promise.resolve([]),
      },
    })
  })

  await page.goto('solo')
  await page.getByRole('button', { name: /find it and take a photo/i }).click()

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { __cameraTestState: { trackCount: number } }).__cameraTestState
            .trackCount,
      ),
    )
    .toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Home' }).click()

  await expect
    .poll(() =>
      page.evaluate(() => {
        const state = (
          window as unknown as {
            __cameraTestState: { trackCount: number; stoppedCount: number }
          }
        ).__cameraTestState
        return state.trackCount > 0 && state.stoppedCount === state.trackCount
      }),
    )
    .toBe(true)
})
