import AxeBuilder from '@axe-core/playwright'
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

const URLS = ['./', 'solo', 'daily', 'friends', 'r/ABCDE', 'history'] as const
const THEMES = ['light', 'dark'] as const

test.describe('accessibility checks', () => {
  for (const theme of THEMES) {
    for (const path of URLS) {
      test(`${path} has zero axe violations in ${theme} theme`, async ({ page }) => {
        await page.addInitScript((value: string) => {
          window.localStorage.setItem('colorhunt:theme', value)
        }, theme)
        await page.goto(path)
        await expect(page.getByRole('heading').first()).toBeVisible()

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        expect(results.violations).toEqual([])
      })
    }
  }

  test('keyboard-only solo round with uploaded image', async ({ page }) => {
    await page.goto('solo')

    const startButton = page.getByRole('button', { name: /find it and take a photo/i })
    await expect(startButton).toBeVisible()
    await startButton.focus()
    await page.keyboard.press('Enter')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles({
      name: 'red.png',
      mimeType: 'image/png',
      buffer: NodeBuffer.from(RED_PNG_BASE64, 'base64') as never,
    })

    const confirmButton = page.getByRole('button', { name: /use this colour/i })
    await expect(confirmButton).toBeEnabled()
    await confirmButton.focus()
    await page.keyboard.press('Enter')

    await expect(page.getByTestId('results-panel')).toBeVisible()
    await expect(page.getByText('out of 100')).toBeVisible()

    const finishButton = page.getByRole('button', { name: /finish round/i })
    await expect(finishButton).toBeVisible()
    await finishButton.focus()
    await page.keyboard.press('Enter')

    await expect(page.getByRole('button', { name: /new round/i })).toBeVisible()
  })
})
