import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TARGET_COLORS } from '../data/target-colors'
import { SoloPage } from './SoloPage'

describe('SoloPage', () => {
  const originalMediaDevices = navigator.mediaDevices
  const originalSecureContext = window.isSecureContext
  const originalImage = globalThis.Image
  const originalGetContext = HTMLCanvasElement.prototype.getContext
  const originalToDataUrl = HTMLCanvasElement.prototype.toDataURL

  afterEach(() => {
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

  it('walks through capture, reticle picking, found state, and try again', async () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })

    const pixels = new Uint8ClampedArray(10 * 10 * 4)
    for (let i = 0; i < 100; i += 1) {
      pixels[i * 4] = 255
      pixels[i * 4 + 1] = 0
      pixels[i * 4 + 2] = 0
      pixels[i * 4 + 3] = 255
    }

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
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
      drawImage: vi.fn(),
      clearRect: vi.fn(),
      imageSmoothingEnabled: false,
      getImageData: () => ({ data: pixels, width: 10, height: 10 }),
    }) as unknown as typeof HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.toDataURL = vi.fn().mockReturnValue('data:image/png;base64,CROP')

    const user = userEvent.setup()
    render(<SoloPage />)

    await user.click(screen.getByRole('button', { name: /find it and take a photo/i }))
    expect(screen.getByRole('heading', { name: /take or upload a photo/i })).toBeInTheDocument()

    const input = screen.getByLabelText(/upload a photo/i) as HTMLInputElement
    const imageFile = new File([new Uint8Array([137, 80, 78, 71])], 'red.png', {
      type: 'image/png',
    })
    await user.upload(input, imageFile)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /use this colour/i })).toBeEnabled()
    })

    await user.click(screen.getByRole('button', { name: /use this colour/i }))
    expect(screen.getByText(/Found:/)).toBeInTheDocument()
    expect(screen.getByText('#FF0000')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(screen.getByRole('heading', { name: /take or upload a photo/i })).toBeInTheDocument()
  })
})
