import { expect, test } from '@playwright/test'

test.describe('core game shell flows', () => {
  test('first visit prompts for nickname, validates blank input, saves, and remembers across reload', async ({
    page,
  }) => {
    await page.goto('./')

    const dialog = page.getByRole('dialog', { name: 'Pick a nickname' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Stored only on this device. No sign-up.')).toBeVisible()

    // Failure case: blank nickname keeps dialog open and shows alert
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog.getByRole('alert')).toHaveText('Enter a nickname (1–20 characters).')
    await expect(dialog).toBeVisible()

    // Happy path: save valid nickname
    await dialog.getByLabel('Nickname').fill('Dan')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('Playing as Dan')).toBeVisible()

    // Mode links visible on Home
    await expect(page.getByRole('heading', { name: 'colorhunt' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Play solo/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Daily colour/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Play with friends/ })).toBeVisible()
    await expect(page.getByRole('main').getByRole('link', { name: 'History' })).toBeVisible()

    // Reload: nickname remembered, dialog not shown again
    await page.reload()
    await expect(page.getByText('Playing as Dan')).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Pick a nickname' })).toBeHidden()
  })

  test('placeholder routes and room code render their headings', async ({ page }) => {
    await page.goto('solo')
    await expect(page.getByRole('heading', { name: 'Solo' })).toBeVisible()
    await expect(page.getByText('Coming soon.')).toBeVisible()

    await page.goto('daily')
    await expect(page.getByRole('heading', { name: 'Daily colour' })).toBeVisible()
    await expect(page.getByText('Coming soon.')).toBeVisible()

    await page.goto('friends')
    await expect(page.getByRole('heading', { name: 'Play with friends' })).toBeVisible()
    await expect(page.getByText('Coming soon.')).toBeVisible()

    await page.goto('r/ABCDE')
    await expect(page.getByRole('heading', { name: 'Room' })).toBeVisible()
    await expect(page.getByText('ABCDE')).toBeVisible()
    await expect(page.getByText('Coming soon.')).toBeVisible()

    await page.goto('history')
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()
    await expect(page.getByText('Coming soon.')).toBeVisible()
  })

  test('removed palette routes and unknown routes render Page not found', async ({ page }) => {
    await page.goto('library')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    await page.getByRole('link', { name: 'Back to home' }).click()
    await expect(page.getByRole('heading', { name: 'colorhunt' })).toBeVisible()

    await page.goto('palettes/new')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  })
})
