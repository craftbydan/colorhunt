import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../db/db'
import { setNickname } from '../db/settings-repo'
import { RoomPage } from './RoomPage'

function renderRoom(initialEntry: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <div>Home route</div> },
      { path: '/friends', element: <div>Friends route</div> },
      { path: '/history', element: <div>History route</div> },
      { path: '/r/:code', element: <RoomPage /> },
    ],
    { initialEntries: [initialEntry] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('RoomPage', () => {
  beforeEach(async () => {
    await resetDb()
    await setNickname('Alice')
    window.localStorage.setItem('colorhunt:e2e-hub', `room-test-${Math.random()}`)
  })

  afterEach(() => {
    window.localStorage.removeItem('colorhunt:e2e-hub')
  })

  it('shows invalid room code screen for malformed code', async () => {
    renderRoom('/r/12')
    expect(await screen.findByRole('heading', { name: 'Invalid room code' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to friends' })).toBeInTheDocument()
  })

  it('host can configure settings, start a round, end it, and finish the game', async () => {
    const user = userEvent.setup()
    const router = renderRoom('/r/ABCDE?host=1&transport=memory')

    expect(await screen.findByRole('heading', { name: 'Room ABCDE' })).toBeInTheDocument()
    expect(screen.getByTestId('room-code')).toHaveTextContent('ABCDE')

    // Change round timer using Base UI ToggleGroup
    await user.click(screen.getByRole('button', { name: '30 seconds' }))

    // Start game (default 3 rounds)
    await user.click(screen.getByRole('button', { name: 'Start game' }))

    expect(await screen.findByTestId('room-target-name')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Only your score and the colour you picked are shared. Photos stay on your device.',
      ),
    ).toBeInTheDocument()
    const thumbSwitch = screen.getByRole('switch', { name: 'Share a small photo thumbnail' })
    expect(thumbSwitch).not.toBeChecked()
    await user.click(thumbSwitch)
    expect(thumbSwitch).toBeChecked()

    // End round 1 -> results
    await user.click(screen.getByRole('button', { name: 'End round' }))
    expect(await screen.findByRole('heading', { name: 'Round 1 complete' })).toBeInTheDocument()

    // Round 2
    await user.click(screen.getByRole('button', { name: 'Next round' }))
    expect(await screen.findByText('Round 2 / 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'End round' }))
    expect(await screen.findByRole('heading', { name: 'Round 2 complete' })).toBeInTheDocument()

    // Round 3 -> final results
    await user.click(screen.getByRole('button', { name: 'Next round' }))
    expect(await screen.findByText('Round 3 / 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'End round' }))
    expect(await screen.findByRole('heading', { name: 'Game over' })).toBeInTheDocument()

    // Leave back to friends
    await user.click(screen.getByRole('button', { name: 'Back to friends' }))
    expect(router.state.location.pathname).toBe('/friends')
  })

  it('guest sees waiting state and can leave the room', async () => {
    const user = userEvent.setup()
    const router = renderRoom('/r/VWXYZ?transport=memory')

    expect(await screen.findByRole('heading', { name: 'Room VWXYZ' })).toBeInTheDocument()
    expect(screen.getByText('Waiting for the host to start the game…')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Leave room' }))
    expect(router.state.location.pathname).toBe('/friends')
  })
})
