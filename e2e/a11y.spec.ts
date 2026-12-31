import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const URLS = ['/', '/library', '/library?tab=mine', '/library?tab=backup', '/palettes/new'] as const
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
})
