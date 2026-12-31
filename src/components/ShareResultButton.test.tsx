import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as resultCard from '../lib/result-card'
import * as shareResult from '../lib/share-result'
import { ShareResultButton } from './ShareResultButton'

const sampleData: resultCard.ResultCardData = {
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

describe('ShareResultButton', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('shows "Result shared" toast when Web Share succeeds', async () => {
    const user = userEvent.setup()
    const blob = new Blob(['png'], { type: 'image/png' })
    vi.spyOn(resultCard, 'resultCardBlob').mockResolvedValue(blob)
    vi.spyOn(shareResult, 'shareResultCard').mockResolvedValue('shared')
    const successSpy = vi.spyOn(toast, 'success')

    render(<ShareResultButton data={sampleData} />)
    await user.click(screen.getByRole('button', { name: 'Share result' }))

    await waitFor(() => {
      expect(successSpy).toHaveBeenCalledWith('Result shared')
    })
  })

  it('shows "Image downloaded" toast when falling back to download', async () => {
    const user = userEvent.setup()
    const blob = new Blob(['png'], { type: 'image/png' })
    vi.spyOn(resultCard, 'resultCardBlob').mockResolvedValue(blob)
    vi.spyOn(shareResult, 'shareResultCard').mockResolvedValue('downloaded')
    const successSpy = vi.spyOn(toast, 'success')

    render(<ShareResultButton data={sampleData} variant="primary" label="Share" />)
    await user.click(screen.getByRole('button', { name: 'Share' }))

    await waitFor(() => {
      expect(successSpy).toHaveBeenCalledWith('Image downloaded')
    })
  })

  it('does not toast when the user cancels sharing', async () => {
    const user = userEvent.setup()
    const blob = new Blob(['png'], { type: 'image/png' })
    vi.spyOn(resultCard, 'resultCardBlob').mockResolvedValue(blob)
    vi.spyOn(shareResult, 'shareResultCard').mockResolvedValue('cancelled')
    const successSpy = vi.spyOn(toast, 'success')
    const errorSpy = vi.spyOn(toast, 'error')

    render(<ShareResultButton data={sampleData} />)
    await user.click(screen.getByRole('button', { name: 'Share result' }))

    await waitFor(() => {
      expect(shareResult.shareResultCard).toHaveBeenCalledTimes(1)
    })
    expect(successSpy).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('shows failure toast when creating the image fails', async () => {
    const user = userEvent.setup()
    vi.spyOn(resultCard, 'resultCardBlob').mockRejectedValue(new Error('boom'))
    const errorSpy = vi.spyOn(toast, 'error')

    render(<ShareResultButton data={sampleData} />)
    await user.click(screen.getByRole('button', { name: 'Share result' }))

    await waitFor(() => {
      expect(errorSpy).toHaveBeenCalledWith("Couldn't create the image.")
    })
  })
})
