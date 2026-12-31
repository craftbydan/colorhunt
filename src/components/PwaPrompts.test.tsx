import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockUpdateServiceWorker = vi.fn(async () => {})
let mockNeedRefresh = false

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    offlineReady: [false, vi.fn()],
    needRefresh: [mockNeedRefresh, vi.fn()],
    updateServiceWorker: mockUpdateServiceWorker,
  }),
}))

import { PwaPrompts } from './PwaPrompts'

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value,
  })
}

describe('PwaPrompts', () => {
  beforeEach(() => {
    mockNeedRefresh = false
    mockUpdateServiceWorker.mockClear()
    setOnline(true)
  })

  it('renders nothing when online and no update is waiting', () => {
    const { container } = render(
      <>
        <PwaPrompts />
        <Toaster />
      </>,
    )
    expect(container.querySelector('[data-testid="offline-banner"]')).toBeNull()
    expect(screen.queryByText(/update available/i)).toBeNull()
  })

  it('shows offline banner when offline and hides it when back online', () => {
    setOnline(false)
    render(
      <>
        <PwaPrompts />
        <Toaster />
      </>,
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      "You're offline. Solo and Daily still work.",
    )

    act(() => {
      setOnline(true)
      window.dispatchEvent(new Event('online'))
    })

    expect(screen.queryByTestId('offline-banner')).toBeNull()
  })

  it('shows an Update available toast with a Reload action that calls updateServiceWorker', async () => {
    const user = userEvent.setup()
    mockNeedRefresh = true

    render(
      <>
        <PwaPrompts />
        <Toaster />
      </>,
    )

    expect(await screen.findByText('Update available')).toBeVisible()
    const reloadButton = await screen.findByRole('button', { name: 'Reload' })
    expect(mockUpdateServiceWorker).not.toHaveBeenCalled()

    await user.click(reloadButton)
    expect(mockUpdateServiceWorker).toHaveBeenCalledWith(true)
  })
})
