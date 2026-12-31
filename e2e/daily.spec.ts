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

async function playDailyWithUploadedRed(page: Page) {
  await page.getByRole('button', { name: "Play today's colour" }).click()
  const fileInput = page.locator('input[type="file"]')
  await fileInput.setInputFiles({
    name: 'red.png',
    mimeType: 'image/png',
    buffer: createRedPngBuffer() as unknown as Uint8Array,
  })
  await expect(page.getByRole('button', { name: 'Use this colour' })).toBeVisible()
  await page.getByRole('button', { name: 'Use this colour' }).click()
  await expect(page.getByRole('button', { name: 'Finish round' })).toBeVisible()
  await page.getByRole('button', { name: 'Finish round' }).click()
  await expect(page.getByText('Come back tomorrow')).toBeVisible()
}

/**
 * Bridges BroadcastChannel messages across separate Playwright BrowserContexts
 * (Chromium isolates BroadcastChannel per storage partition / BrowserContext).
 */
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

    await context.addInitScript(() => {
      const channels = new Map<string, Set<MockBroadcastChannel>>()

      class MockBroadcastChannel {
        readonly name: string
        onmessage: ((event: MessageEvent<unknown>) => void) | null = null

        constructor(name: string) {
          this.name = name
          let set = channels.get(name)
          if (!set) {
            set = new Set()
            channels.set(name, set)
          }
          set.add(this)
          const reg = (window as unknown as { __e2eBroadcastRegister?: (n: string) => void })
            .__e2eBroadcastRegister
          void reg?.(name)
        }

        postMessage(data: unknown) {
          const post = (
            window as unknown as { __e2eBroadcastPost?: (n: string, d: unknown) => void }
          ).__e2eBroadcastPost
          void post?.(this.name, data)
        }

        close() {
          const set = channels.get(this.name)
          set?.delete(this)
          if (set && set.size === 0) {
            channels.delete(this.name)
            const unreg = (window as unknown as { __e2eBroadcastUnregister?: (n: string) => void })
              .__e2eBroadcastUnregister
            void unreg?.(this.name)
          }
        }
      }

      ;(
        window as unknown as {
          __e2eBroadcastReceive: (name: string, payload: unknown) => void
        }
      ).__e2eBroadcastReceive = (name: string, payload: unknown) => {
        const set = channels.get(name)
        if (!set) {
          return
        }
        for (const ch of set) {
          ch.onmessage?.({ data: payload } as MessageEvent<unknown>)
        }
      }

      ;(window as unknown as { BroadcastChannel: typeof MockBroadcastChannel }).BroadcastChannel =
        MockBroadcastChannel
    })
  }
}

test('playing daily colour persists across reload, prevents replay, and shows streak 1', async ({
  page,
}) => {
  await seedNickname(page, 'Alice')
  await page.goto('daily?transport=fail')

  await playDailyWithUploadedRed(page)
  await expect(page.getByTestId('daily-streak')).toHaveAttribute('aria-label', 'Streak: 1 days')
  await expect(page.getByText('Longest: 1')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Come back tomorrow')).toBeVisible()
  await expect(page.getByRole('button', { name: "Play today's colour" })).toHaveCount(0)
  await expect(page.getByTestId('daily-streak')).toHaveAttribute('aria-label', 'Streak: 1 days')
  await expect(page.getByTestId('daily-completed-card')).toBeVisible()
})

test('two contexts see each other on the live daily board after playing', async ({ browser }) => {
  const hubId = `daily-hub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const bridge = new TestChannelBridge()

  const ctxA = await browser.newContext()
  const ctxB = await browser.newContext()
  const pageA = await ctxA.newPage()
  const pageB = await ctxB.newPage()

  try {
    await bridge.attach(ctxA, pageA, hubId)
    await bridge.attach(ctxB, pageB, hubId)

    await seedNickname(pageA, 'Alice')
    await seedNickname(pageB, 'Bob')

    await pageA.goto('daily?transport=memory')
    await pageB.goto('daily?transport=memory')

    await expect(pageA.getByTestId('daily-live-board')).toContainText('Bob')
    await expect(pageB.getByTestId('daily-live-board')).toContainText('Alice')

    await playDailyWithUploadedRed(pageA)
    await playDailyWithUploadedRed(pageB)

    await expect(pageA.getByTestId('daily-live-board')).toContainText('2 players online')
    await expect(pageB.getByTestId('daily-live-board')).toContainText('2 players online')
    await expect(pageA.getByTestId('daily-live-board')).not.toContainText('Not played')
    await expect(pageB.getByTestId('daily-live-board')).not.toContainText('Not played')
  } finally {
    await ctxA.close()
    await ctxB.close()
  }
})

test('forced transport failure shows error and Retry while daily play still works', async ({
  page,
}) => {
  await seedNickname(page, 'SoloDaily')
  await page.goto('daily?transport=fail')

  await expect(
    page.getByText("Couldn't join the live board. You can still play today's colour."),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  await expect(
    page.getByText(/Live players only\. This board shows people who are online right now/),
  ).toBeVisible()

  await playDailyWithUploadedRed(page)
  await expect(page.getByTestId('daily-streak')).toHaveAttribute('aria-label', 'Streak: 1 days')
})
