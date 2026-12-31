import { describe, expect, it, vi } from 'vitest'
import {
  drawResultCard,
  RESULT_CARD_HEIGHT,
  RESULT_CARD_URL,
  RESULT_CARD_WIDTH,
  resultCardBlob,
  type ResultCardData,
} from './result-card'

const sampleData: ResultCardData = {
  targetHex: '#1D4ED8',
  targetName: 'Royal Cobalt',
  foundHex: '#2563EB',
  foundName: 'Bright Cobalt',
  score: 91,
  verdict: 'Very close',
  mode: 'solo',
  playedAt: Date.UTC(2026, 4, 10, 12, 0, 0),
  nickname: 'Dan',
}

function createMockContext() {
  const fillText = vi.fn()
  const fillRect = vi.fn()
  const beginPath = vi.fn()
  const roundRect = vi.fn()
  const moveTo = vi.fn()
  const lineTo = vi.fn()
  const quadraticCurveTo = vi.fn()
  const closePath = vi.fn()
  const fill = vi.fn()
  const stroke = vi.fn()

  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    fillText,
    fillRect,
    beginPath,
    roundRect,
    moveTo,
    lineTo,
    quadraticCurveTo,
    closePath,
    fill,
    stroke,
  } as unknown as CanvasRenderingContext2D

  return { ctx, fillText, fillRect, fill, stroke }
}

describe('result-card', () => {
  it('draws a 1080x1350 card with target name, score, verdict, wordmark, and URL', () => {
    const { ctx, fillText, fillRect } = createMockContext()
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ctx),
    } as unknown as HTMLCanvasElement

    drawResultCard(canvas, sampleData)

    expect(canvas.width).toBe(RESULT_CARD_WIDTH)
    expect(canvas.height).toBe(RESULT_CARD_HEIGHT)
    expect(fillRect).toHaveBeenCalledWith(0, 0, RESULT_CARD_WIDTH, RESULT_CARD_HEIGHT)

    const drawnText = fillText.mock.calls.map((call) => String(call[0]))
    expect(drawnText).toContain('Royal Cobalt')
    expect(drawnText).toContain('91 / 100')
    expect(drawnText).toContain('Very close')
    expect(drawnText).toContain('colorhunt')
    expect(drawnText).toContain(RESULT_CARD_URL)
    expect(drawnText).toContain('Dan')
    expect(drawnText).toContain('#1D4ED8')
    expect(drawnText).toContain('#2563EB')
  })

  it('throws a clear error when the canvas 2D context is unavailable', () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => null),
    } as unknown as HTMLCanvasElement

    expect(() => drawResultCard(canvas, sampleData)).toThrow('Canvas 2D context is unavailable.')
  })

  it('handles light target backgrounds, long names, missing nickname, and canvases without roundRect', () => {
    const { ctx, fillText } = createMockContext()
    delete (ctx as { roundRect?: unknown }).roundRect
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ctx),
    } as unknown as HTMLCanvasElement

    drawResultCard(canvas, {
      ...sampleData,
      targetHex: '#F8FAFC',
      targetName: 'Extraordinarily Long Pale Porcelain',
      nickname: undefined,
      mode: 'daily',
    })

    const drawnText = fillText.mock.calls.map((call) => String(call[0]))
    expect(drawnText).toContain('Extraordinarily Long Pale Porcelain')
    expect(drawnText).toContain('Player')
  })

  it('creates a PNG blob via canvas.toBlob', async () => {
    const { ctx } = createMockContext()
    const fakeBlob = new Blob(['png-data'], { type: 'image/png' })
    const origCreateElement = document.createElement.bind(document)

    const createSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: vi.fn(() => ctx),
          toBlob: vi.fn((cb: BlobCallback) => cb(fakeBlob)),
        } as unknown as HTMLCanvasElement
      }
      return origCreateElement(tagName)
    })

    try {
      const blob = await resultCardBlob(sampleData)
      expect(blob).toBe(fakeBlob)
    } finally {
      createSpy.mockRestore()
    }
  })

  it('rejects when canvas.toBlob returns null', async () => {
    const { ctx } = createMockContext()
    const origCreateElement = document.createElement.bind(document)

    const createSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: vi.fn(() => ctx),
          toBlob: vi.fn((cb: BlobCallback) => cb(null)),
        } as unknown as HTMLCanvasElement
      }
      return origCreateElement(tagName)
    })

    try {
      await expect(resultCardBlob(sampleData)).rejects.toThrow(
        'Could not encode result card image.',
      )
    } finally {
      createSpy.mockRestore()
    }
  })
})
