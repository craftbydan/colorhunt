import { expect, test } from '@playwright/test'

test.describe('core user flows', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  })

  test('browse, filter by Ocean, and copy swatch hex to clipboard', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Ocean' }).click()

    const firstSwatch = page.getByRole('article').first().locator('button').first()
    await expect(firstSwatch).toBeVisible()
    const label = await firstSwatch.getAttribute('aria-label')
    expect(label).toMatch(/^Copy #[0-9A-F]{6}$/)
    const expectedHex = label?.replace('Copy ', '') ?? ''

    await firstSwatch.click()
    await expect(page.getByText(`Copied ${expectedHex}`)).toBeVisible()
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText())
    expect(clipboardText).toBe(expectedHex)
  })

  test('favourite persists across reload and appears in Library Favourites', async ({ page }) => {
    await page.goto('/')
    const firstFav = page.getByRole('button', { name: 'Favourite palette' }).first()
    await expect(firstFav).toHaveAttribute('aria-pressed', 'false')

    await firstFav.click()
    await expect(firstFav).toHaveAttribute('aria-pressed', 'true')

    await page.reload()
    await expect(page.getByRole('button', { name: 'Favourite palette' }).first()).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Library' })
      .click()
    await expect(page.getByRole('article')).toHaveCount(1)
  })

  test('create, edit, and delete a custom palette', async ({ page }) => {
    await page.goto('/palettes/new')
    await page.getByLabel('Name').fill('E2E Dusk')
    await page.getByRole('button', { name: 'Save palette' }).click()

    await expect(page).toHaveURL(/\/library\?tab=mine$/)
    await expect(page.getByRole('heading', { name: 'E2E Dusk' })).toBeVisible()

    await page.getByRole('link', { name: 'Edit E2E Dusk' }).click()
    await expect(page.getByLabel('Name')).toHaveValue('E2E Dusk')
    await page.getByLabel('Name').fill('E2E Twilight')
    await page.getByRole('button', { name: 'Save palette' }).click()

    await expect(page).toHaveURL(/\/library\?tab=mine$/)
    await expect(page.getByRole('heading', { name: 'E2E Twilight' })).toBeVisible()

    await page.getByRole('button', { name: 'Delete E2E Twilight' }).click()
    await page.getByRole('button', { name: 'Confirm delete' }).click()
    await expect(page.getByRole('heading', { name: 'E2E Twilight' })).toHaveCount(0)
  })

  test('backup round trip restores deleted custom palette', async ({ page }) => {
    await page.goto('/palettes/new')
    await page.getByLabel('Name').fill('Backup Me')
    await page.getByRole('button', { name: 'Save palette' }).click()
    await expect(page.getByRole('heading', { name: 'Backup Me' })).toBeVisible()

    await page.getByRole('button', { name: 'Favourite palette' }).first().click()
    await expect(page.getByRole('button', { name: 'Favourite palette' }).first()).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page
      .getByRole('navigation', { name: 'Library sections' })
      .getByRole('link', { name: 'Backup' })
      .click()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export backup' }).click(),
    ])
    const downloadPath = await download.path()
    expect(downloadPath).not.toBeNull()

    await page
      .getByRole('navigation', { name: 'Library sections' })
      .getByRole('link', { name: 'My palettes' })
      .click()
    await page.getByRole('button', { name: 'Delete Backup Me' }).click()
    await page.getByRole('button', { name: 'Confirm delete' }).click()
    await expect(page.getByRole('heading', { name: 'Backup Me' })).toHaveCount(0)

    await page
      .getByRole('navigation', { name: 'Library sections' })
      .getByRole('link', { name: 'Backup' })
      .click()
    await page.getByLabel('Choose backup file').setInputFiles(downloadPath!)
    await expect(page.getByRole('status')).toContainText('Imported 1 palettes')

    await page
      .getByRole('navigation', { name: 'Library sections' })
      .getByRole('link', { name: 'My palettes' })
      .click()
    await expect(page.getByRole('heading', { name: 'Backup Me' })).toBeVisible()
  })

  test('invalid backup file shows alert and leaves data unchanged', async ({ page }) => {
    await page.goto('/palettes/new')
    await page.getByLabel('Name').fill('Keep Me')
    await page.getByRole('button', { name: 'Save palette' }).click()
    await expect(page.getByRole('heading', { name: 'Keep Me' })).toBeVisible()

    await page
      .getByRole('navigation', { name: 'Library sections' })
      .getByRole('link', { name: 'Backup' })
      .click()
    await page.getByLabel('Choose backup file').evaluate((input: HTMLInputElement) => {
      const file = new File(['{"app":"other","version":99}'], 'bad.json', {
        type: 'application/json',
      })
      const transfer = new DataTransfer()
      transfer.items.add(file)
      input.files = transfer.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })

    await expect(page.getByRole('alert')).toContainText("isn't a valid colorhunt backup")

    await page
      .getByRole('navigation', { name: 'Library sections' })
      .getByRole('link', { name: 'My palettes' })
      .click()
    await expect(page.getByRole('article')).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'Keep Me' })).toBeVisible()
  })

  test('unknown route renders Page not found', async ({ page }) => {
    await page.goto('/nope')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    await page.getByRole('link', { name: 'Browse palettes' }).click()
    await expect(page.getByRole('heading', { name: 'Browse palettes' })).toBeVisible()
  })
})
