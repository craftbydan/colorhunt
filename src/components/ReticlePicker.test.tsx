import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ReticlePicker } from './ReticlePicker'

const WIDTH = 100
const HEIGHT = 100

function createQuadrantPixels(width: number, height: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const left = x < width / 2
      const top = y < height / 2
      if (top && left) {
        // Red
        data[offset] = 255
        data[offset + 1] = 0
        data[offset + 2] = 0
      } else if (top && !left) {
        // Green
        data[offset] = 0
        data[offset + 1] = 255
        data[offset + 2] = 0
      } else if (!top && left) {
        // Blue
        data[offset] = 0
        data[offset + 1] = 0
        data[offset + 2] = 255
      } else {
        // Yellow
        data[offset] = 255
        data[offset + 1] = 255
        data[offset + 2] = 0
      }
      data[offset + 3] = 255
    }
  }
  return data
}

describe('ReticlePicker', () => {
  const originalImage = globalThis.Image
  const originalGetContext = HTMLCanvasElement.prototype.getContext
  const originalToDataUrl = HTMLCanvasElement.prototype.toDataURL

  beforeEach(() => {
    const pixels = createQuadrantPixels(WIDTH, HEIGHT)

    class MockImage {
      naturalWidth = WIDTH
      naturalHeight = HEIGHT
      width = WIDTH
      height = HEIGHT
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        queueMicrotask(() => {
          this.onload?.()
        })
      }
    }

    globalThis.Image = MockImage as unknown as typeof Image

    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
      drawImage: vi.fn(),
      clearRect: vi.fn(),
      imageSmoothingEnabled: false,
      getImageData: () => ({ data: pixels, width: WIDTH, height: HEIGHT }),
    }) as unknown as typeof HTMLCanvasElement.prototype.getContext

    HTMLCanvasElement.prototype.toDataURL = vi
      .fn()
      .mockReturnValue('data:image/png;base64,MOCKCROP')
  })

  afterEach(() => {
    globalThis.Image = originalImage
    HTMLCanvasElement.prototype.getContext = originalGetContext
    HTMLCanvasElement.prototype.toDataURL = originalToDataUrl
  })

  it('updates sampled colour on pointer tap and keyboard move, then confirms with hex and crop', async () => {
    const onConfirm = vi.fn()
    render(
      <ReticlePicker
        photoUrl="data:image/png;base64,TEST"
        onConfirm={onConfirm}
        onRetake={vi.fn()}
      />,
    )

    const reticle = await screen.findByRole('button', { name: 'Pick spot' })
    const stage = screen.getByTestId('reticle-stage')
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 200,
      right: 200,
      bottom: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })

    // Tap top-left quadrant (red)
    fireEvent.pointerDown(stage, { clientX: 25, clientY: 25, pointerId: 1 })
    fireEvent.pointerUp(stage, { pointerId: 1 })

    await waitFor(() => {
      expect(screen.getByText('#FF0000')).toBeInTheDocument()
    })

    // Move right across the center with Shift+ArrowRight into top-right quadrant (green)
    const user = userEvent.setup()
    reticle.focus()
    for (let i = 0; i < 6; i += 1) {
      await user.keyboard('{Shift>}{ArrowRight}{/Shift}')
    }

    await waitFor(() => {
      expect(screen.getByText('#00FF00')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /use this colour/i }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm.mock.calls[0]?.[0]).toMatchObject({
      hex: '#00FF00',
      cropDataUrl: 'data:image/png;base64,MOCKCROP',
    })
  })

  it('supports remaining arrow keys and retake action', async () => {
    const onRetake = vi.fn()
    render(
      <ReticlePicker
        photoUrl="data:image/png;base64,TEST"
        onConfirm={vi.fn()}
        onRetake={onRetake}
      />,
    )

    const reticle = await screen.findByRole('button', { name: 'Pick spot' })
    const user = userEvent.setup()
    reticle.focus()
    await user.keyboard('{ArrowLeft}{ArrowUp}{ArrowDown}')
    await user.click(screen.getByRole('button', { name: /retake photo/i }))
    expect(onRetake).toHaveBeenCalledTimes(1)
  })

  it('shows an alert if the photo fails to load', async () => {
    class FailingImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_value: string) {
        queueMicrotask(() => {
          this.onerror?.()
        })
      }
    }
    globalThis.Image = FailingImage as unknown as typeof Image

    render(
      <ReticlePicker photoUrl="data:image/png;base64,BAD" onConfirm={vi.fn()} onRetake={vi.fn()} />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't load that photo/i)
  })
})
