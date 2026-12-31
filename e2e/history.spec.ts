import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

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

async function seedNickname(page: Page, nickname: string) {
  await page.goto('')
  const dialog = page.getByRole('dialog')
  if (await dialog.isVisible()) {
    await dialog.getByLabel('Nickname').fill(nickname)
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).not.toBeVisible()
  }
}

async function playSoloRound(page: Page) {
  await page.goto('solo')
  await page.getByRole('button', { name: 'Find it and take a photo' }).click()
  const fileInput = page.locator('input[type="file"]')
  await fileInput.setInputFiles({
    name: 'red.png',
    mimeType: 'image/png',
    buffer: createRedPngBuffer() as unknown as Uint8Array,
  })
  await expect(page.getByRole('button', { name: 'Use this colour' })).toBeVisible()
  await page.getByRole('button', { name: 'Use this colour' }).click()
  await expect(page.getByRole('button', { name: 'Finish round' })).toBeVisible()
  await page.getByRole('button', { name: 'Finish round' }).click()
  await expect(page.getByRole('button', { name: 'Share result' })).toBeVisible()
}

test('history lists solo round, filters modes, downloads PNG card, confirms delete, and passes axe', async ({
  page,
}) => {
  await seedNickname(page, 'Dan')
  await playSoloRound(page)

  await page.goto('history')
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()

  const rows = page.getByTestId('history-round-row')
  await expect(rows).toHaveCount(1)
  await expect(page.getByTestId('history-best-all')).not.toContainText('—')
  await expect(page.getByTestId('history-best-solo')).not.toContainText('—')

  // Axe check on populated History page
  const axe = await new AxeBuilder({ page }).analyze()
  expect(axe.violations).toEqual([])

  // Filter Daily shows empty state
  await page.getByRole('tab', { name: 'Daily' }).click()
  await expect(page.getByText('No rounds yet. Play a round to see it here.')).toBeVisible()

  // Switch back to All and share downloads a PNG
  await page.getByRole('tab', { name: 'All' }).click()
  await expect(rows).toHaveCount(1)

  const downloadPromise = page.waitForEvent('download')
  await rows.first().getByRole('button', { name: /Share/i }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^colorhunt-solo-.*\.png$/)

  // Cancel delete keeps round
  await page.getByRole('button', { name: 'Delete history' }).click()
  const cancelDialog = page.getByRole('alertdialog')
  await expect(cancelDialog.getByText('Delete all history?')).toBeVisible()
  await cancelDialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(cancelDialog).not.toBeVisible()
  await expect(rows).toHaveCount(1)

  // Confirm delete shows empty state
  await page.getByRole('button', { name: 'Delete history' }).click()
  const confirmDialog = page.getByRole('alertdialog')
  await confirmDialog.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No rounds yet. Play a round to see it here.')).toBeVisible()
})
