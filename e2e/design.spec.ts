import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

interface FilePayloadBuffer {
  readonly byteLength: number
}

const NodeBuffer = (
  globalThis as unknown as {
    Buffer: { from(input: string, encoding: 'base64' | 'utf8'): FilePayloadBuffer }
  }
).Buffer

const RED_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'

function createRedPngBuffer(): FilePayloadBuffer {
  return NodeBuffer.from(RED_PNG_BASE64, 'base64')
}

async function seedNickname(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem('colorhunt:theme', 'light')
  })
}

async function dismissNicknameIfVisible(page: import('@playwright/test').Page) {
  const dialog = page.getByRole('dialog', { name: 'Pick a nickname' })
  await dialog.waitFor({ state: 'visible', timeout: 2000 }).catch(() => undefined)
  if (await dialog.isVisible().catch(() => false)) {
    await dialog.getByLabel('Nickname').fill('Player')
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).toBeHidden()
  }
}

test.describe('design system, fonts, motion, and screenshots', () => {
  test('loads self-hosted fonts only and computes expected font families', async ({ page }) => {
    const externalRequests: string[] = []
    page.on('request', (request) => {
      const url = request.url()
      if (
        !url.startsWith('http://localhost') &&
        !url.startsWith('http://127.0.0.1') &&
        !url.startsWith('data:') &&
        !url.startsWith('blob:')
      ) {
        externalRequests.push(url)
      }
    })

    await page.goto('solo')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const families = await page.evaluate(async () => {
      await document.fonts.ready
      const loadedFamilies = Array.from(document.fonts)
        .filter((font) => font.status === 'loaded')
        .map((font) => font.family)

      const h1 = document.querySelector('h1')
      const hex = document.querySelector('[data-testid="solo-target-swatch"] .font-mono')
      return {
        loadedFamilies,
        bodyFont: getComputedStyle(document.body).fontFamily,
        headingFont: h1 ? getComputedStyle(h1).fontFamily : '',
        monoFont: hex ? getComputedStyle(hex).fontFamily : '',
      }
    })

    expect(externalRequests).toEqual([])
    expect(families.headingFont).toContain('Bricolage Grotesque')
    expect(families.bodyFont).toContain('Geist')
    expect(families.monoFont).toContain('Geist Mono')
  })

  test('has no horizontal overflow and captures screenshots on home, solo, and results', async ({
    page,
  }, testInfo) => {
    const width = testInfo.project.name.includes('mobile') ? '390' : '1440'

    await seedNickname(page)

    // Home
    await page.goto('./')
    await dismissNicknameIfVisible(page)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    )
    expect(homeOverflow).toBe(false)
    await page.screenshot({ path: `docs/design/home-${width}.png`, fullPage: true })

    // Solo target
    await page.goto('solo')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const soloOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    )
    expect(soloOverflow).toBe(false)
    await page.screenshot({ path: `docs/design/solo-target-${width}.png`, fullPage: true })

    // Daily overflow check
    await page.goto('daily')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const dailyOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    )
    expect(dailyOverflow).toBe(false)

    // Results screen
    await page.goto('solo')
    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await page.getByLabel(/upload a photo/i).setInputFiles({
      name: 'red.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })
    const confirmButton = page.getByRole('button', { name: /use this colour/i })
    await expect(confirmButton).toBeEnabled()
    await confirmButton.click()
    await expect(page.getByTestId('results-panel')).toBeVisible()
    await page.screenshot({ path: `docs/design/results-${width}.png`, fullPage: true })
  })

  test('disables motion and counting when reducedMotion is reduce', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()

    await page.goto('solo')
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toBeVisible()
    const headingOpacity = await heading.evaluate((el) => getComputedStyle(el).opacity)
    expect(headingOpacity).toBe('1')

    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await page.getByLabel(/upload a photo/i).setInputFiles({
      name: 'red.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })
    const confirmButton = page.getByRole('button', { name: /use this colour/i })
    await expect(confirmButton).toBeEnabled()
    await confirmButton.click()

    const targetSwatch = page.getByTestId('results-target-swatch')
    await expect(targetSwatch).toBeVisible()
    const swatchState = await targetSwatch.evaluate((el) => {
      const style = getComputedStyle(el)
      return { opacity: style.opacity, transform: style.transform }
    })
    expect(swatchState.opacity).toBe('1')
    expect(swatchState.transform).toBe('none')

    await context.close()
  })

  test('buttons remain responsive during results reveal', async ({ page }) => {
    await page.goto('solo')
    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await page.getByLabel(/upload a photo/i).setInputFiles({
      name: 'red.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })
    const confirmButton = page.getByRole('button', { name: /use this colour/i })
    await expect(confirmButton).toBeEnabled()
    await confirmButton.click()

    // Immediately click "Try again" mid-animation
    const tryAgainButton = page.getByRole('button', { name: /try again/i })
    await expect(tryAgainButton).toBeVisible()
    await tryAgainButton.click()
    await expect(page.getByRole('heading', { name: /take or upload a photo/i })).toBeVisible()
  })

  test('passes axe checks in light and dark themes on solo results', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await page.addInitScript((value: string) => {
        window.localStorage.setItem('colorhunt:theme', value)
      }, theme)
      await page.goto('solo')
      await page.getByRole('button', { name: /find it and take a photo/i }).click()
      await page.getByLabel(/upload a photo/i).setInputFiles({
        name: 'red.png',
        mimeType: 'image/png',
        buffer: createRedPngBuffer() as never,
      })
      await page.getByRole('button', { name: /use this colour/i }).click()
      await expect(page.getByTestId('results-panel')).toBeVisible()
      await expect(page.getByTestId('results-found-swatch')).toHaveCSS('opacity', '1')

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      expect(results.violations).toEqual([])
    }
  })
})
