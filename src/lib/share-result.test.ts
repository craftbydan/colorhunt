import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shareResultCard } from './share-result'

describe('shareResultCard', () => {
  const originalShare = navigator.share
  const originalCanShare = navigator.canShare
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL

  beforeEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:mock-result-card'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    })
  })

  afterEach(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: originalShare,
    })
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      writable: true,
      value: originalCanShare,
    })
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: originalCreateObjectURL,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: originalRevokeObjectURL,
    })
    vi.restoreAllMocks()
  })

  it('uses Web Share API when canShare({ files }) is supported', async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined)
    const canShareMock = vi.fn(() => true)

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: shareMock,
    })
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      writable: true,
      value: canShareMock,
    })

    const blob = new Blob(['png'], { type: 'image/png' })
    const outcome = await shareResultCard(blob, 'colorhunt-solo.png')

    expect(outcome).toBe('shared')
    expect(canShareMock).toHaveBeenCalledTimes(1)
    expect(shareMock).toHaveBeenCalledTimes(1)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('returns cancelled when the user dismisses the share sheet (AbortError)', async () => {
    const abortError = new DOMException('Share cancelled', 'AbortError')
    const shareMock = vi.fn().mockRejectedValue(abortError)
    const canShareMock = vi.fn(() => true)

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: shareMock,
    })
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      writable: true,
      value: canShareMock,
    })

    const blob = new Blob(['png'], { type: 'image/png' })
    const outcome = await shareResultCard(blob, 'colorhunt-solo.png')

    expect(outcome).toBe('cancelled')
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('falls back to downloading via object URL and revokes it when Web Share is unavailable', async () => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: undefined,
    })
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      writable: true,
      value: undefined,
    })

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const blob = new Blob(['png'], { type: 'image/png' })

    const outcome = await shareResultCard(blob, 'colorhunt-solo.png')

    expect(outcome).toBe('downloaded')
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-result-card')
  })
})
