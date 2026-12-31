import { expect, test } from '@playwright/test'

const URLS = ['/', '/library', '/library?tab=backup', '/palettes/new'] as const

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

  test('browse grid has expected column count in the first row', async ({ page }, testInfo) => {
    await page.goto('/')
    const cards = page.getByRole('article')
    await expect(cards.first()).toBeVisible()

    const distinctLefts = await cards.evaluateAll((elements) => {
      const firstTop = elements[0]?.getBoundingClientRect().top ?? 0
      const lefts = new Set<number>()
      for (const el of elements) {
        const rect = el.getBoundingClientRect()
        if (Math.abs(rect.top - firstTop) <= 4) {
          lefts.add(Math.round(rect.left))
        }
      }
      return lefts.size
    })

    if (testInfo.project.name === 'mobile-390') {
      expect(distinctLefts).toBe(1)
    } else {
      expect(distinctLefts).toBe(4)
    }
  })

  test('primary nav sits at bottom on 390px and top on 1440px', async ({ page }, testInfo) => {
    await page.goto('/')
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

  test('touch targets are at least 44x44 at 390px', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-390', 'Touch target check is for 390px viewport')
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav).toBeVisible()
    const favButtons = page.getByRole('button', { name: 'Favourite palette' })
    await expect(favButtons.first()).toBeVisible()

    const navTargets = nav.locator('a, button')
    const navCount = await navTargets.count()
    for (let i = 0; i < navCount; i++) {
      const box = await navTargets.nth(i).boundingBox()
      expect(box).not.toBeNull()
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(44)
        expect(box.height).toBeGreaterThanOrEqual(44)
      }
    }

    const favCount = await favButtons.count()
    for (let i = 0; i < favCount; i++) {
      const box = await favButtons.nth(i).boundingBox()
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
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const theme = await page.evaluate(() => document.documentElement.dataset.theme)
    expect(theme).toBe('dark')
  })

  test('reduced motion clamps swatch transition duration', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const firstSwatch = page.getByRole('article').first().locator('button').first()
    await expect(firstSwatch).toBeVisible()

    const durationSeconds = await firstSwatch.evaluate((el) => {
      const raw = getComputedStyle(el).transitionDuration.split(',')[0]?.trim() ?? '0s'
      if (raw.endsWith('ms')) {
        return Number.parseFloat(raw) / 1000
      }
      return Number.parseFloat(raw)
    })
    expect(durationSeconds).toBeLessThanOrEqual(0.01)
  })

  test('keyboard focus on first swatch shows outline >= 2px', async ({ page }) => {
    await page.goto('/')
    const firstSwatch = page.getByRole('article').first().locator('button').first()
    await expect(firstSwatch).toBeVisible()

    let focused = false
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      focused = await firstSwatch.evaluate((el) => document.activeElement === el)
      if (focused) {
        break
      }
    }
    expect(focused).toBe(true)

    const outlineWidth = await firstSwatch.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).outlineWidth),
    )
    expect(outlineWidth).toBeGreaterThanOrEqual(2)
  })
})
