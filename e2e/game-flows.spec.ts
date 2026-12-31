import { expect, test, type BrowserContext, type Page } from '@playwright/test'

interface FilePayloadBuffer {
  readonly byteLength: number
}

const NodeBuffer = (
  globalThis as unknown as {
    Buffer: { from(input: string, encoding: 'base64' | 'utf8'): FilePayloadBuffer }
  }
).Buffer

// Minimal valid 1x1 solid red PNG (#FF0000)
const RED_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'

function createRedPngBuffer(): FilePayloadBuffer {
  return NodeBuffer.from(RED_PNG_BASE64, 'base64')
}

async function seedNickname(page: Page, nickname: string) {
  await page.goto('')
  const dialog = page.getByRole('dialog')
  if (await dialog.isVisible()) {
    await dialog.getByLabel('Nickname').fill(nickname)
    await dialog.getByRole('button', { name: 'Save nickname' }).click()
    await expect(dialog).not.toBeVisible()
    return
  }
  await page.evaluate(async (name) => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('colorhunt')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        const tx = db.transaction('settings', 'readwrite')
        tx.objectStore('settings').put({ key: 'nickname', value: name })
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onerror = () => reject(tx.error)
      }
    })
  }, nickname)
}

class TestChannelBridge {
  private readonly peers = new Map<string, Set<Page>>()

  async attach(context: BrowserContext, page: Page, hubId: string) {
    await context.addInitScript(
      ({ hub }) => {
        localStorage.setItem('colorhunt:e2e-hub', hub)
      },
      { hub: hubId },
    )

    await page.exposeFunction('__e2eBroadcastPost', (channelName: string, data: unknown) => {
      const set = this.peers.get(channelName)
      if (!set) {
        return
      }
      for (const target of set) {
        if (target === page || target.isClosed()) {
          continue
        }
        void target
          .evaluate(
            ({ name, payload }) => {
              const fn = (
                window as unknown as {
                  __e2eBroadcastReceive?: (name: string, payload: unknown) => void
                }
              ).__e2eBroadcastReceive
              fn?.(name, payload)
            },
            { name: channelName, payload: data },
          )
          .catch(() => {
            // Target page may have closed mid-delivery.
          })
      }
    })

    await page.exposeFunction('__e2eBroadcastRegister', (channelName: string) => {
      let set = this.peers.get(channelName)
      if (!set) {
        set = new Set()
        this.peers.set(channelName, set)
      }
      set.add(page)
    })

    await page.exposeFunction('__e2eBroadcastUnregister', (channelName: string) => {
      this.peers.get(channelName)?.delete(page)
    })

    await page.addInitScript(() => {
      const channels = new Map<string, Set<MessageListener>>()
      type MessageListener = (event: { data: unknown }) => void

      const win = window as unknown as {
        __e2eBroadcastPost: (name: string, data: unknown) => void
        __e2eBroadcastRegister: (name: string) => void
        __e2eBroadcastUnregister: (name: string) => void
        __e2eBroadcastReceive: (name: string, data: unknown) => void
      }

      win.__e2eBroadcastReceive = (name: string, data: unknown) => {
        const listeners = channels.get(name)
        if (!listeners) {
          return
        }
        for (const listener of listeners) {
          listener({ data })
        }
      }

      class BridgedBroadcastChannel {
        readonly name: string
        onmessage: ((event: MessageEvent) => void) | null = null
        private readonly listener: MessageListener

        constructor(name: string) {
          this.name = name
          this.listener = (event) => {
            this.onmessage?.(event as MessageEvent)
          }
          let listeners = channels.get(name)
          if (!listeners) {
            listeners = new Set()
            channels.set(name, listeners)
          }
          listeners.add(this.listener)
          win.__e2eBroadcastRegister(name)
        }

        postMessage(data: unknown) {
          win.__e2eBroadcastPost(this.name, data)
        }

        close() {
          const listeners = channels.get(this.name)
          if (listeners) {
            listeners.delete(this.listener)
            if (listeners.size === 0) {
              channels.delete(this.name)
              win.__e2eBroadcastUnregister(this.name)
            }
          }
        }
      }

      ;(window as unknown as { BroadcastChannel: unknown }).BroadcastChannel =
        BridgedBroadcastChannel
    })
  }
}

test.describe('hardening game flows', () => {
  test('solo round end to end saves to history and downloads share card', async ({ page }) => {
    await seedNickname(page, 'Dan')
    await page.goto('solo')

    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await page.locator('input[type="file"]').setInputFiles({
      name: 'red.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })

    await page.getByRole('button', { name: /use this colour/i }).click()
    await expect(page.getByTestId('results-panel')).toBeVisible()
    await page.getByRole('button', { name: /finish round/i }).click()
    await expect(page.getByRole('button', { name: /share result/i })).toBeVisible()

    await page.getByRole('button', { name: 'Open menu' }).click()
    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'History' })
      .click()
    const rows = page.getByTestId('history-round-row')
    await expect(rows).toHaveCount(1)

    const downloadPromise = page.waitForEvent('download')
    await rows.first().getByRole('button', { name: /Share/i }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/^colorhunt-solo-.*\.png$/)
  })

  test('daily colour allows playing once per UTC day', async ({ page }) => {
    await seedNickname(page, 'Dan')
    await page.goto('daily')

    await page.getByRole('button', { name: "Play today's colour" }).click()
    await page.locator('input[type="file"]').setInputFiles({
      name: 'red.png',
      mimeType: 'image/png',
      buffer: createRedPngBuffer() as never,
    })
    await page.getByRole('button', { name: 'Use this colour' }).click()
    await page.getByRole('button', { name: 'Finish round' }).click()
    await expect(page.getByText('Come back tomorrow')).toBeVisible()

    await page.reload()
    await expect(page.getByText('Come back tomorrow')).toBeVisible()
    await expect(page.getByRole('button', { name: "Play today's colour" })).toHaveCount(0)
  })

  test('camera denied falls back to upload option', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: () =>
            Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
          enumerateDevices: () => Promise.resolve([]),
        },
      })
    })

    await page.goto('solo')
    await page.getByRole('button', { name: /find it and take a photo/i }).click()
    await expect(
      page.getByRole('alert').filter({ hasText: /Camera access was blocked/ }),
    ).toBeVisible()
    await expect(page.getByText(/Upload a photo/)).toBeVisible()
  })

  test('invalid room code shows validation message', async ({ page }) => {
    await page.goto('friends')
    await page.getByLabel('Room code').fill('12')
    await page.getByRole('button', { name: 'Join' }).click()
    await expect(page.getByText('Enter a 5-character room code.')).toBeVisible()
  })

  test('room connection failure shows error and Retry recovers', async ({ page }) => {
    await seedNickname(page, 'Dan')
    await page.addInitScript(() => {
      localStorage.setItem('colorhunt:e2e-hub', 'retry-test-hub')
      const NativeBC = window.BroadcastChannel
      const win = window as unknown as { __e2eAllowConnect?: boolean }
      win.__e2eAllowConnect = false
      ;(window as unknown as { BroadcastChannel: unknown }).BroadcastChannel = class extends (
        NativeBC
      ) {
        constructor(name: string) {
          if (name.startsWith('colorhunt-e2e-') && !win.__e2eAllowConnect) {
            throw new Error('Simulated transport failure')
          }
          super(name)
        }
      }
    })

    await page.goto('r/ABCDE?transport=memory&host=1')
    await expect(page.getByRole('heading', { name: 'Connection failed' })).toBeVisible()

    await page.evaluate(() => {
      ;(window as unknown as { __e2eAllowConnect?: boolean }).__e2eAllowConnect = true
    })
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(page.getByTestId('room-code')).toContainText('ABCDE')
    await expect(page.getByTestId('room-scoreboard')).toBeVisible()
  })

  test('two-context friends room covers create, join, start, submit, scoreboard, and host leaving', async ({
    browser,
  }) => {
    const hubId = `flows-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const bridge = new TestChannelBridge()

    const hostContext = await browser.newContext()
    const guestContext = await browser.newContext()
    const hostPage = await hostContext.newPage()
    const guestPage = await guestContext.newPage()

    try {
      await bridge.attach(hostContext, hostPage, hubId)
      await bridge.attach(guestContext, guestPage, hubId)

      await seedNickname(hostPage, 'Alice')
      await seedNickname(guestPage, 'Bob')

      await hostPage.goto('friends?transport=memory')
      await hostPage.getByRole('button', { name: 'Create room' }).click()
      const code = (await hostPage.getByTestId('room-code').textContent())?.trim() ?? ''
      expect(code).toMatch(/^[A-Z2-9]{5}$/)

      await guestPage.goto('friends?transport=memory')
      await guestPage.getByLabel('Room code').fill(code)
      await guestPage.getByRole('button', { name: 'Join' }).click()

      await expect(hostPage.getByTestId('room-scoreboard')).toContainText('Bob')
      await hostPage.getByRole('button', { name: 'Start game' }).click()

      const hostTarget = (await hostPage.getByTestId('room-target-name').textContent())?.trim()
      const guestTarget = (await guestPage.getByTestId('room-target-name').textContent())?.trim()
      expect(hostTarget).toBe(guestTarget)

      await hostPage.getByRole('button', { name: 'Take a photo' }).click()
      await hostPage.getByLabel(/upload a photo/i).setInputFiles({
        name: 'host.png',
        mimeType: 'image/png',
        buffer: createRedPngBuffer() as never,
      })
      await hostPage.getByRole('button', { name: /use this colour/i }).click()

      await guestPage.getByRole('button', { name: 'Take a photo' }).click()
      await guestPage.getByLabel(/upload a photo/i).setInputFiles({
        name: 'guest.png',
        mimeType: 'image/png',
        buffer: createRedPngBuffer() as never,
      })
      await guestPage.getByRole('button', { name: /use this colour/i }).click()

      await expect(hostPage.getByTestId('room-scoreboard')).toContainText('#FF0000')
      await expect(guestPage.getByTestId('room-scoreboard')).toContainText('#FF0000')

      await hostPage.close({ runBeforeUnload: true })
      await expect(guestPage.getByText('The host left the room.')).toBeVisible()
    } finally {
      await Promise.allSettled([hostContext.close(), guestContext.close()])
    }
  })
})
