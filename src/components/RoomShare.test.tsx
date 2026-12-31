import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RoomShare } from './RoomShare'

const copyTextMock = vi.fn<() => Promise<boolean>>()
const toastSuccessMock = vi.fn()
const toastErrorMock = vi.fn()

vi.mock('../lib/clipboard', () => ({
  copyText: (...args: []) => copyTextMock(...args),
}))

vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

describe('RoomShare', () => {
  beforeEach(() => {
    copyTextMock.mockReset()
    toastSuccessMock.mockReset()
    toastErrorMock.mockReset()
  })

  it('renders room code, link, QR code, and copies link with toast', async () => {
    copyTextMock.mockResolvedValue(true)
    const user = userEvent.setup()

    render(<RoomShare code="ABCDE" shareUrl="https://example.com/colorhunt/r/ABCDE" />)

    expect(screen.getByTestId('room-code')).toHaveTextContent('ABCDE')
    expect(screen.getByText('https://example.com/colorhunt/r/ABCDE')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'QR code to join room ABCDE' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(copyTextMock).toHaveBeenCalledTimes(1)
    expect(toastSuccessMock).toHaveBeenCalledWith('Link copied')
  })

  it('shows error toast when copying fails', async () => {
    copyTextMock.mockResolvedValue(false)
    const user = userEvent.setup()

    render(<RoomShare code="ABCDE" shareUrl="https://example.com/colorhunt/r/ABCDE" />)

    await user.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(toastErrorMock).toHaveBeenCalledWith(
      "Couldn't copy the link. Copy it from the address bar instead.",
    )
  })
})
