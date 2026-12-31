import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TARGET_COLORS } from '../data/target-colors'
import { resetDb } from '../db/db'
import { listRounds } from '../db/rounds-repo'
import { scoreAttempt } from '../lib/scoring'
import { SoloPage } from './SoloPage'

function mockCanvasWithColor(r: number, g: number, b: number) {
  const pixels = new Uint8ClampedArray(10 * 10 * 4)
  for (let i = 0; i < 100; i += 1) {
    pixels[i * 4] = r
    pixels[i * 4 + 1] = g
    pixels[i * 4 + 2] = b
    pixels[i * 4 + 3] = 255
  }
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    drawImage: vi.fn(),
    clearRect: vi.fn(),
    imageSmoothingEnabled: false,
    getImageData: () => ({ data: pixels, width: 10, height: 10 }),
  }) as unknown as typeof HTMLCanvasElement.prototype.getContext
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.slice(1)
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ]
}

describe('SoloPage', () => {
  const originalMediaDevices = navigator.mediaDevices
  const originalSecureContext = window.isSecureContext
  const originalImage = globalThis.Image
  const originalGetContext = HTMLCanvasElement.prototype.getContext
  const originalToDataUrl = HTMLCanvasElement.prototype.toDataURL

  beforeEach(async () => {
    await resetDb()
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })

    class MockImage {
      naturalWidth = 10
      naturalHeight = 10
      width = 10
      height = 10
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        queueMicrotask(() => {
          this.onload?.()
        })
      }
    }
    globalThis.Image = MockImage as unknown as typeof Image
    HTMLCanvasElement.prototype.toDataURL = vi.fn().mockReturnValue('data:image/png;base64,CROP')
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    })
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: originalSecureContext,
    })
    globalThis.Image = originalImage
    HTMLCanvasElement.prototype.getContext = originalGetContext
    HTMLCanvasElement.prototype.toDataURL = originalToDataUrl
  })

  it('shows a target name and hex from TARGET_COLORS', () => {
    render(<SoloPage />)
    const heading = screen.getByRole('heading', { level: 1 })
    const match = TARGET_COLORS.find((color) => color.name === heading.textContent)
    expect(match).toBeDefined()
    expect(screen.getByText(match!.hex)).toBeInTheDocument()
  })

  it('changes the target colour when pressing New colour', async () => {
    const user = userEvent.setup()
    render(<SoloPage />)
    const initialName = screen.getByRole('heading', { level: 1 }).textContent
    const button = screen.getByRole('button', { name: /new colour/i })

    let changed = false
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await user.click(button)
      const nextName = screen.getByRole('heading', { level: 1 }).textContent
      if (nextName !== initialName) {
        changed = true
        break
      }
    }

    expect(changed).toBe(true)
  })

  it('shows score, verdict and swatches after a confirmed pick', async () => {
    render(<SoloPage />)
    const targetName = screen.getByRole('heading', { level: 1 }).textContent!
    const target = TARGET_COLORS.find((c) => c.name === targetName)!
    const [r, g, b] = hexToRgb(target.hex)
    mockCanvasWithColor(r, g, b)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /find it and take a photo/i }))

    const input = screen.getByLabelText(/upload a photo/i) as HTMLInputElement
    await user.upload(
      input,
      new File([new Uint8Array([137, 80, 78, 71])], 'match.png', { type: 'image/png' }),
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /use this colour/i })).toBeEnabled()
    })
    await user.click(screen.getByRole('button', { name: /use this colour/i }))

    expect(await screen.findByText('100')).toBeInTheDocument()
    expect(screen.getByText('out of 100')).toBeInTheDocument()
    expect(screen.getByText('Perfect match')).toBeInTheDocument()
    expect(screen.getByTestId('results-target-swatch')).toHaveTextContent('Target')
    expect(screen.getByTestId('results-found-swatch')).toHaveTextContent('Found')
    expect(screen.getByText('Attempt 1 of 3')).toBeInTheDocument()
    expect(screen.getByText('Best so far: 100')).toBeInTheDocument()
  })

  it('ends the round after 3 attempts, removes Try again, and saves one record with the best score', async () => {
    render(<SoloPage />)
    const targetName = screen.getByRole('heading', { level: 1 }).textContent!
    const target = TARGET_COLORS.find((c) => c.name === targetName)!
    const [tr, tg, tb] = hexToRgb(target.hex)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /find it and take a photo/i }))

    // Attempt 1: black/far
    mockCanvasWithColor(0, 0, 0)
    await user.upload(
      screen.getByLabelText(/upload a photo/i),
      new File([new Uint8Array([1])], 'a1.png', { type: 'image/png' }),
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /use this colour/i })).toBeEnabled()
    })
    await user.click(screen.getByRole('button', { name: /use this colour/i }))
    expect(screen.getByText('Attempt 1 of 3')).toBeInTheDocument()

    // Attempt 2: exact match
    await user.click(screen.getByRole('button', { name: /try again/i }))
    mockCanvasWithColor(tr, tg, tb)
    await user.upload(
      screen.getByLabelText(/upload a photo/i),
      new File([new Uint8Array([2])], 'a2.png', { type: 'image/png' }),
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /use this colour/i })).toBeEnabled()
    })
    await user.click(screen.getByRole('button', { name: /use this colour/i }))
    expect(screen.getByText('Attempt 2 of 3')).toBeInTheDocument()
    expect(screen.getByText('Best so far: 100')).toBeInTheDocument()

    // Attempt 3: white/far
    await user.click(screen.getByRole('button', { name: /try again/i }))
    mockCanvasWithColor(255, 255, 255)
    await user.upload(
      screen.getByLabelText(/upload a photo/i),
      new File([new Uint8Array([3])], 'a3.png', { type: 'image/png' }),
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /use this colour/i })).toBeEnabled()
    })
    await user.click(screen.getByRole('button', { name: /use this colour/i }))

    expect(screen.getByText('Attempt 3 of 3')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /try again/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /see result/i })).toBeInTheDocument()

    const expectedBest = Math.max(
      scoreAttempt(target.hex, '#000000').score,
      scoreAttempt(target.hex, target.hex).score,
      scoreAttempt(target.hex, '#FFFFFF').score,
    )

    await waitFor(async () => {
      const rounds = await listRounds()
      expect(rounds).toHaveLength(1)
      expect(rounds[0]?.mode).toBe('solo')
      expect(rounds[0]?.score).toBe(expectedBest)
      expect(rounds[0]?.attempts).toBe(3)
    })

    await user.click(screen.getByRole('button', { name: /see result/i }))
    expect(screen.getByText(`Best score: ${expectedBest}`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /new round/i })).toBeInTheDocument()
  })

  it('ends the round and saves score 0 when a 30 s timer expires', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    render(<SoloPage />)

    fireEvent.click(screen.getByRole('radio', { name: '30 s' }))
    fireEvent.click(screen.getByRole('button', { name: /find it and take a photo/i }))

    expect(screen.getByText('Time left: 30 s')).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(30_000)
    })

    expect(screen.getByText("Time's up!")).toBeInTheDocument()
    expect(screen.getByText('No attempts made')).toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /new round/i })).toBeInTheDocument()

    await waitFor(async () => {
      const rounds = await listRounds()
      expect(rounds).toHaveLength(1)
      expect(rounds[0]?.score).toBe(0)
      expect(rounds[0]?.attempts).toBe(0)
    })
  })
})
