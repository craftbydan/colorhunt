import { expect, test } from '@playwright/test'

test.describe('persistence', () => {
  test('nickname survives reload and can be changed from the menu', async ({ page }) => {
    await page.goto('./')

    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.getByRole('button', { name: 'Change nickname' }).click()

    const dialog = page.getByRole('dialog', { name: 'Pick a nickname' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Nickname').fill('Dan')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()

    await page.reload()
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByText('Dan', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Change nickname' }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Nickname').fill('Sam')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()

    await page.reload()
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByText('Sam')).toBeVisible()
  })

  test('fresh browser context shows poster without blocking nickname dialog', async ({
    browser,
    baseURL,
  }) => {
    expect(baseURL).toBeTruthy()
    const freshContext = await browser.newContext()
    try {
      const freshPage = await freshContext.newPage()
      await freshPage.goto(baseURL!)
      await expect(freshPage.getByRole('heading', { name: 'HEXHUNTER' })).toBeVisible()
      await expect(freshPage.getByRole('dialog')).toBeHidden()
    } finally {
      await freshContext.close()
    }
  })
})
