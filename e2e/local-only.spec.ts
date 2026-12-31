import { expect, test } from '@playwright/test'

function isAllowedUrl(rawUrl: string, baseOrigin: string): boolean {
  if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return true
  }
  try {
    return new URL(rawUrl).origin === baseOrigin
  } catch {
    return false
  }
}

test.describe('local-only and offline behaviour', () => {
  test('makes zero external requests and supports offline in-app navigation', async ({
    page,
    context,
    baseURL,
  }) => {
    expect(baseURL).toBeTruthy()
    const baseOrigin = new URL(baseURL!).origin
    const recordedUrls: string[] = []

    page.on('request', (request) => {
      recordedUrls.push(request.url())
    })

    await page.goto('./')
    const dialog = page.getByRole('dialog', { name: 'Pick a nickname' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Nickname').fill('Local')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('Playing as Local')).toBeVisible()

    for (const [path, marker] of [
      ['solo', 'Solo target'],
      ['daily', /Daily colour · \d{4}-\d{2}-\d{2} UTC/],
      ['friends', 'Play with friends'],
      ['r/ABCDE', 'Room'],
      ['history', 'History'],
    ] as const) {
      await page.goto(path)
      await expect(page.getByText(marker).first()).toBeVisible()
    }

    const externalUrls = recordedUrls.filter((url) => !isAllowedUrl(url, baseOrigin))
    expect(externalUrls).toEqual([])

    await page.goto('./')
    await expect(page.getByText('Playing as Local')).toBeVisible()

    await context.setOffline(true)

    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Daily' })
      .click()
    await expect(page).toHaveURL(/\/daily$/)
    await expect(page.getByText(/Daily colour · \d{4}-\d{2}-\d{2} UTC/)).toBeVisible()

    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Home' })
      .click()
    await expect(page.getByText('Playing as Local')).toBeVisible()

    await context.setOffline(false)
  })
})
