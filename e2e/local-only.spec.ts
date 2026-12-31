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
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  })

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

    // Browse and perform copy + favourite
    await page.goto('/')
    const firstCard = page.getByRole('article').first()
    await expect(firstCard).toBeVisible()

    const firstSwatch = firstCard.locator('button').first()
    await firstSwatch.click()
    await expect(page.getByText(/^Copied #[0-9A-F]{6}$/)).toBeVisible()

    const firstFav = firstCard.getByRole('button', { name: 'Favourite palette' })
    await expect(firstFav).toHaveAttribute('aria-pressed', 'false')
    await firstFav.click()
    await expect(firstFav).toHaveAttribute('aria-pressed', 'true')

    // Visit Library and Backup
    await page.goto('/library')
    await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(1)

    await page.goto('/library?tab=backup')
    await expect(page.getByRole('button', { name: 'Export backup' })).toBeVisible()

    // Visit editor and create a custom palette
    await page.goto('/palettes/new')
    await page.getByLabel('Name').fill('Local Check')
    await page.getByRole('button', { name: 'Save palette' }).click()
    await expect(page).toHaveURL(/\/library\?tab=mine$/)
    await expect(page.getByRole('heading', { name: 'Local Check' })).toBeVisible()

    // Every recorded request must match the base origin (or be data:/blob:)
    const externalUrls = recordedUrls.filter((url) => !isAllowedUrl(url, baseOrigin))
    expect(externalUrls).toEqual([])

    // Go offline and verify client-side navigation + IndexedDB write still work
    await page.goto('/')
    const browseFav = page
      .getByRole('article')
      .first()
      .getByRole('button', { name: 'Favourite palette' })
    await expect(browseFav).toHaveAttribute('aria-pressed', 'true')

    await context.setOffline(true)

    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Library' })
      .click()
    await expect(page).toHaveURL(/\/library/)
    await expect(page.getByRole('article')).toHaveCount(1)

    // Toggle favourite off while offline and confirm it persisted in IndexedDB
    const libraryFav = page
      .getByRole('article')
      .first()
      .getByRole('button', { name: 'Favourite palette' })
    await libraryFav.click()
    await expect(page.getByRole('article')).toHaveCount(0)

    const favoriteCount = await page.evaluate(async () => {
      return await new Promise<number>((resolve, reject) => {
        const req = indexedDB.open('colorhunt')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction('favorites', 'readonly')
          const store = tx.objectStore('favorites')
          const countReq = store.count()
          countReq.onerror = () => {
            db.close()
            reject(countReq.error)
          }
          countReq.onsuccess = () => {
            db.close()
            resolve(countReq.result)
          }
        }
      })
    })
    expect(favoriteCount).toBe(0)

    await context.setOffline(false)
  })
})
