import { afterEach, describe, expect, it, vi } from 'vitest'
import { describeCameraError, isCameraSupported, startRearCamera, stopStream } from './camera'

describe('describeCameraError', () => {
  it('maps NotAllowedError to the blocked message', () => {
    const err = new DOMException('Permission denied', 'NotAllowedError')
    expect(describeCameraError(err)).toBe(
      'Camera access was blocked. Allow the camera in your browser settings, or upload a photo instead.',
    )
  })

  it('maps NotFoundError to the no-camera message', () => {
    const err = new DOMException('Requested device not found', 'NotFoundError')
    expect(describeCameraError(err)).toBe('No camera found. Upload a photo instead.')
  })

  it('maps NotReadableError to the busy message', () => {
    const err = new DOMException('Device in use', 'NotReadableError')
    expect(describeCameraError(err)).toBe(
      'The camera is busy in another app. Close it and try again, or upload a photo.',
    )
  })

  it('maps unknown errors to the generic fallback', () => {
    expect(describeCameraError(new Error('boom'))).toBe(
      "Couldn't start the camera. Upload a photo instead.",
    )
    expect(describeCameraError('something')).toBe(
      "Couldn't start the camera. Upload a photo instead.",
    )
  })
})

describe('isCameraSupported', () => {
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

  it('returns false when mediaDevices is missing', () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })
    expect(isCameraSupported()).toBe(false)
  })

  it('returns false when not in a secure context', () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn() },
    })
    expect(isCameraSupported()).toBe(false)
  })

  it('returns true in a secure context with getUserMedia', () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn() },
    })
    expect(isCameraSupported()).toBe(true)
  })
})

describe('startRearCamera', () => {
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

  it('requests the rear camera by default', async () => {
    const mockStream = { getTracks: () => [] } as unknown as MediaStream
    const getUserMedia = vi.fn().mockResolvedValue(mockStream)
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    })

    const stream = await startRearCamera()
    expect(stream).toBe(mockStream)
    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
  })

  it('rejects when camera API is unsupported', async () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })
    await expect(startRearCamera()).rejects.toThrow(/not supported/i)
  })
})

describe('stopStream', () => {
  it('stops every track on the stream', () => {
    const stopA = vi.fn()
    const stopB = vi.fn()
    const stream = {
      getTracks: () => [{ stop: stopA }, { stop: stopB }],
    } as unknown as MediaStream

    stopStream(stream)
    expect(stopA).toHaveBeenCalledTimes(1)
    expect(stopB).toHaveBeenCalledTimes(1)
  })

  it('ignores null and undefined streams', () => {
    expect(() => stopStream(null)).not.toThrow()
    expect(() => stopStream(undefined)).not.toThrow()
  })
})
