import { expect, test } from '@playwright/test'

test.describe('core game shell flows', () => {
  test('home shows HEXHUNTER poster with no blocking dialog and menu allows saving nickname', async ({
    page,
  }) => {
    await page.goto('./')

    // No blocking nickname dialog on first visit
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'HEXHUNTER' })).toBeVisible()
    await expect(page.getByText('CRAFTBYDAN')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Play solo' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Play with friends/i })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Daily colour' })).toBeVisible()

    // Open menu drawer and set nickname
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.getByRole('button', { name: 'Change nickname' }).click()

    const dialog = page.getByRole('dialog', { name: 'Pick a nickname' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Stored only on this device. No sign-up.')).toBeVisible()

    // Save valid nickname
    await dialog.getByLabel('Nickname').fill('Dan')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()

    // Reload: nickname remembered inside menu drawer
    await page.reload()
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByText('Dan', { exact: true })).toBeVisible()
  })

  test('game routes and room code render their content', async ({ page }) => {
    await page.goto('solo')
    await expect(page.getByText('Solo target')).toBeVisible()
    await expect(page.getByRole('button', { name: 'New colour' })).toBeVisible()

    await page.goto('daily')
    await expect(page.getByText(/Daily colour · \d{4}-\d{2}-\d{2} UTC/)).toBeVisible()
    await expect(page.getByText(/Next colour in \d{2}:\d{2}:\d{2}/)).toBeVisible()

    await page.goto('friends')
    await expect(page.getByRole('heading', { name: 'Play with friends' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create room' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Join' })).toBeVisible()

    await page.goto('r/ABCDE')
    await expect(page.getByRole('heading', { name: /ABCDE/ })).toBeVisible()

    await page.goto('history')
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible()
    await expect(page.getByText('No rounds yet. Play a round to see it here.')).toBeVisible()
  })

  test('removed palette routes and unknown routes render Page not found', async ({ page }) => {
    await page.goto('library')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    await page.getByRole('link', { name: 'Back to home' }).click()
    await expect(page).toHaveURL(/\/colorhunt\/?$/)
    await expect(page.getByRole('heading', { name: 'HEXHUNTER' })).toBeVisible()

    await page.goto('palettes/new')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  })
})
