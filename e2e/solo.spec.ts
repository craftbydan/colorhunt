import { expect, test } from '@playwright/test'

interface FilePayloadBuffer {
  readonly byteLength: number
}

const NodeBuffer = (
  globalThis as unknown as {
    Buffer: { from(input: string, encoding: 'base64' | 'utf8'): FilePayloadBuffer }
  }
).Buffer

// Minimal valid 1x1 solid red PNG (#FF0000)
const RED_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'

function createRedPngBuffer(): FilePayloadBuffer {
  return NodeBuffer.from(RED_PNG_BASE64, 'base64')
}

test.describe('solo scoring and attempts', () => {
  test('upload image, pick spot, see score/verdict/swatches, try again, finish, and persist record', async ({
    page,
  }) => {
    await page.goto('solo')

    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await page.getByLabel(/upload a photo/i).setInputFiles({
      name: 'red.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })

    const confirmButton = page.getByRole('button', { name: /use this colour/i })
    await expect(confirmButton).toBeEnabled()
    await confirmButton.click()

    const results = page.getByTestId('results-panel')
    await expect(results).toBeVisible()
    await expect(results.getByText('out of 100')).toBeVisible()
    await expect(results.getByTestId('results-target-swatch')).toContainText('Target')
    await expect(results.getByTestId('results-found-swatch')).toContainText('Found')
    await expect(results.getByText('Attempt 1 of 3')).toBeVisible()

    // Second attempt
    await page.getByRole('button', { name: /try again/i }).click()
    await page.getByLabel(/upload a photo/i).setInputFiles({
      name: 'red-2.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })
    await expect(confirmButton).toBeEnabled()
    await confirmButton.click()
    await expect(results.getByText('Attempt 2 of 3')).toBeVisible()

    // Finish round
    await page.getByRole('button', { name: /finish round/i }).click()
    await expect(page.getByRole('button', { name: /new round/i })).toBeVisible()

    const savedCount = await page.evaluate(async () => {
      return await new Promise<number>((resolve, reject) => {
        const request = indexedDB.open('colorhunt')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('rounds', 'readonly')
          const countRequest = tx.objectStore('rounds').count()
          countRequest.onerror = () => reject(countRequest.error)
          countRequest.onsuccess = () => {
            db.close()
            resolve(countRequest.result)
          }
        }
      })
    })
    expect(savedCount).toBe(1)
  })

  test('30 s timer expires and ends the round', async ({ page }) => {
    await page.clock.install()
    await page.goto('solo')

    await page.getByText('30 s', { exact: true }).click()
    await expect(page.getByRole('radio', { name: '30 s' })).toBeChecked()
    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await expect(page.getByText('Time left: 30 s')).toBeVisible()

    await page.clock.runFor(31_000)

    await expect(page.getByText("Time's up!")).toBeVisible()
    await expect(page.getByText('No attempts made')).toBeVisible()
    await expect(page.getByText('out of 100')).toBeVisible()
    await expect(page.getByRole('button', { name: /new round/i })).toBeVisible()
  })
})
