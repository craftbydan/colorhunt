import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PhotoCapture } from './PhotoCapture'

describe('PhotoCapture', () => {
  const originalMediaDevices = navigator.mediaDevices
  const originalSecureContext = window.isSecureContext

  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    })
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: originalSecureContext,
    })
  })

  it('shows the blocked message and keeps upload available when getUserMedia rejects with NotAllowedError', async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'))
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    })

    render(<PhotoCapture onPhoto={vi.fn()} onCancel={vi.fn()} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'Camera access was blocked. Allow the camera in your browser settings, or upload a photo instead.',
    )
    expect(screen.getByLabelText(/upload a photo/i)).toBeInTheDocument()
  })

  it('shows an explanation and keeps upload available when camera is unsupported', () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })

    render(<PhotoCapture onPhoto={vi.fn()} onCancel={vi.fn()} />)

    expect(screen.getByRole('alert')).toHaveTextContent(/upload a photo instead/i)
    expect(screen.queryByRole('button', { name: /take photo/i })).not.toBeInTheDocument()
    expect(screen.getByLabelText(/upload a photo/i)).toBeInTheDocument()
  })

  it('shows an alert when uploading a non-image file', async () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })

    const onPhoto = vi.fn()
    render(<PhotoCapture onPhoto={onPhoto} onCancel={vi.fn()} />)

    const input = screen.getByLabelText(/upload a photo/i) as HTMLInputElement
    const textFile = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    const user = userEvent.setup({ applyAccept: false })
    await user.upload(input, textFile)

    const alerts = await screen.findAllByRole('alert')
    expect(alerts.some((el) => el.textContent?.includes('Please choose an image.'))).toBe(true)
    expect(onPhoto).not.toHaveBeenCalled()
  })

  it('calls onPhoto with a data URL when uploading a valid image', async () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })

    const onPhoto = vi.fn()
    render(<PhotoCapture onPhoto={onPhoto} onCancel={vi.fn()} />)

    const input = screen.getByLabelText(/upload a photo/i) as HTMLInputElement
    const imageFile = new File([new Uint8Array([137, 80, 78, 71])], 'sample.png', {
      type: 'image/png',
    })
    const user = userEvent.setup()
    await user.upload(input, imageFile)

    await waitFor(() => {
      expect(onPhoto).toHaveBeenCalledTimes(1)
    })
    expect(onPhoto.mock.calls[0]?.[0]).toMatchObject({
      fileName: 'sample.png',
    })
    expect(String(onPhoto.mock.calls[0]?.[0].url)).toMatch(/^data:image\/png;base64,/)
  })

  it('stops camera tracks when unmounting', async () => {
    const stopTrack = vi.fn()
    const mockStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream
    const getUserMedia = vi.fn().mockResolvedValue(mockStream)
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    })

    const { unmount } = render(<PhotoCapture onPhoto={vi.fn()} onCancel={vi.fn()} />)
    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledTimes(1)
    })

    unmount()
    expect(stopTrack).toHaveBeenCalled()
  })

  it('takes a photo from the active camera stream and switches cameras when multiple exist', async () => {
    const originalGetContext = HTMLCanvasElement.prototype.getContext
    const originalToDataUrl = HTMLCanvasElement.prototype.toDataURL
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
      drawImage: vi.fn(),
    }) as unknown as typeof HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.toDataURL = vi
      .fn()
      .mockReturnValue('data:image/jpeg;base64,CAPTURED')

    const stopTrack = vi.fn()
    const mockStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream
    const getUserMedia = vi.fn().mockResolvedValue(mockStream)
    const enumerateDevices = vi.fn().mockResolvedValue([
      { kind: 'videoinput', deviceId: 'cam-1', label: 'Rear' },
      { kind: 'videoinput', deviceId: 'cam-2', label: 'Front' },
    ])
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia, enumerateDevices },
    })

    const onPhoto = vi.fn()
    const onCancel = vi.fn()
    const user = userEvent.setup()
    render(<PhotoCapture onPhoto={onPhoto} onCancel={onCancel} />)

    const switchButton = await screen.findByRole('button', { name: /switch camera/i })
    await user.click(switchButton)
    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledWith({
        video: { deviceId: { exact: 'cam-2' } },
        audio: false,
      })
    })

    const takeButton = await screen.findByRole('button', { name: /take photo/i })
    await waitFor(() => {
      expect(takeButton).toBeEnabled()
    })
    await user.click(takeButton)

    expect(onPhoto).toHaveBeenCalledWith({ url: 'data:image/jpeg;base64,CAPTURED' })
    expect(stopTrack).toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /cancel photo capture/i }))
    expect(onCancel).toHaveBeenCalledTimes(1)

    HTMLCanvasElement.prototype.getContext = originalGetContext
    HTMLCanvasElement.prototype.toDataURL = originalToDataUrl
  })
})
