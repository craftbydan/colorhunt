import { expect, test } from '@playwright/test'

test.describe('persistence', () => {
  test('favourite and custom palette survive reload', async ({ page }) => {
    await page.goto('/')
    const firstFav = page.getByRole('button', { name: 'Favourite palette' }).first()
    await expect(firstFav).toHaveAttribute('aria-pressed', 'false')
    await firstFav.click()
    await expect(firstFav).toHaveAttribute('aria-pressed', 'true')

    await page.goto('/palettes/new')
    await page.getByLabel('Name').fill('Persist Me')
    await page.getByRole('button', { name: 'Save palette' }).click()
    await expect(page).toHaveURL(/\/library\?tab=mine$/)
    await expect(page.getByRole('heading', { name: 'Persist Me' })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Persist Me' })).toBeVisible()

    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Browse' })
      .click()
    await expect(page.getByRole('button', { name: 'Favourite palette' }).first()).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('fresh browser context has no favourites and no custom palettes', async ({
    browser,
    baseURL,
  }) => {
    expect(baseURL).toBeTruthy()
    const freshContext = await browser.newContext()
    try {
      const freshPage = await freshContext.newPage()

      await freshPage.goto(`${baseURL}/library`)
      await expect(freshPage.getByRole('heading', { name: 'Library' })).toBeVisible()
      await expect(freshPage.getByRole('article')).toHaveCount(0)

      await freshPage.goto(`${baseURL}/library?tab=mine`)
      await expect(freshPage.getByRole('heading', { name: 'Library' })).toBeVisible()
      await expect(freshPage.getByRole('article')).toHaveCount(0)
    } finally {
      await freshContext.close()
    }
  })
})
