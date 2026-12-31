import { expect, test } from '@playwright/test'

test.describe('persistence', () => {
  test('nickname survives reload and can be changed', async ({ page }) => {
    await page.goto('./')

    const dialog = page.getByRole('dialog', { name: 'Pick a nickname' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Nickname').fill('Dan')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('Playing as Dan')).toBeVisible()

    await page.reload()
    await expect(page.getByText('Playing as Dan')).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Pick a nickname' })).toBeHidden()

    await page.getByRole('button', { name: 'Change nickname' }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Nickname').fill('Sam')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()

    await page.reload()
    await expect(page.getByText('Playing as Sam')).toBeVisible()
  })

  test('fresh browser context asks for a nickname again', async ({ browser, baseURL }) => {
    expect(baseURL).toBeTruthy()
    const freshContext = await browser.newContext()
    try {
      const freshPage = await freshContext.newPage()
      await freshPage.goto(baseURL!)
      await expect(freshPage.getByRole('dialog', { name: 'Pick a nickname' })).toBeVisible()
    } finally {
      await freshContext.close()
    }
  })
})
