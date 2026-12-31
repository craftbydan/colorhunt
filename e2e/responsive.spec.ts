import { expect, test } from '@playwright/test'

const URLS = ['./', 'solo', 'daily', 'friends', 'r/ABCDE', 'history'] as const

test.describe('responsive layout and theme', () => {
  for (const path of URLS) {
    test(`no horizontal overflow on ${path}`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth)
    })
  }

  test('primary nav sits at bottom on 390px and top on 1440px', async ({ page }, testInfo) => {
    await page.goto('solo')
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav).toBeVisible()

    const box = await nav.boundingBox()
    const viewport = page.viewportSize()
    expect(box).not.toBeNull()
    expect(viewport).not.toBeNull()
    if (!box || !viewport) {
      return
    }

    if (testInfo.project.name === 'mobile-390') {
      expect(Math.abs(box.y + box.height - viewport.height)).toBeLessThanOrEqual(1)
    } else {
      expect(box.y).toBeLessThan(100)
    }
  })

  test('nav touch targets are at least 44x44 at 390px', async ({ page }, testInfo) => {
    if (testInfo.project.name !== 'mobile-390') {
      return
    }
    await page.goto('solo')
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav).toBeVisible()

    const navTargets = nav.locator('a, button')
    const navCount = await navTargets.count()
    expect(navCount).toBe(5)
    for (let i = 0; i < navCount; i++) {
      const box = await navTargets.nth(i).boundingBox()
      expect(box).not.toBeNull()
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(44)
        expect(box.height).toBeGreaterThanOrEqual(44)
      }
    }
  })

  test('dark theme applies before first paint when stored', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('colorhunt:theme', 'dark')
    })
    await page.goto('solo', { waitUntil: 'domcontentloaded' })
    const theme = await page.evaluate(() => document.documentElement.dataset.theme)
    expect(theme).toBe('dark')
  })

  test('keyboard focus on mode link shows outline >= 2px', async ({ page }) => {
    await page.goto('./')
    const dialog = page.getByRole('dialog', { name: 'Pick a nickname' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Nickname').fill('Dan')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()

    const soloLink = page.getByRole('link', { name: /Play solo/ })
    await expect(soloLink).toBeVisible()

    let focused = false
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab')
      focused = await soloLink.evaluate((el) => document.activeElement === el)
      if (focused) {
        break
      }
    }
    expect(focused).toBe(true)

    const outlineWidth = await soloLink.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).outlineWidth),
    )
    expect(outlineWidth).toBeGreaterThanOrEqual(2)
  })
})
