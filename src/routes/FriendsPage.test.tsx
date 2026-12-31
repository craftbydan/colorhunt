import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { FriendsPage } from './FriendsPage'

function renderFriends(initialEntry = '/friends') {
  const router = createMemoryRouter(
    [
      { path: '/friends', element: <FriendsPage /> },
      { path: '/r/:code', element: <div>Room route</div> },
    ],
    { initialEntries: [initialEntry] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('FriendsPage', () => {
  it('shows validation message for invalid room codes and clears on edit', async () => {
    const user = userEvent.setup()
    renderFriends()

    const input = screen.getByLabelText('Room code')
    await user.type(input, '12')
    await user.click(screen.getByRole('button', { name: 'Join' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a 5-character room code.')

    await user.type(input, '3')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('navigates to room on valid code and preserves transport=memory query param', async () => {
    const user = userEvent.setup()
    const router = renderFriends('/friends?transport=memory')

    await user.type(screen.getByLabelText('Room code'), 'ab3cd')
    await user.click(screen.getByRole('button', { name: 'Join' }))

    expect(router.state.location.pathname).toBe('/r/AB3CD')
    expect(router.state.location.search).toBe('?transport=memory')
  })

  it('creates a new 5-character room as host', async () => {
    const user = userEvent.setup()
    const router = renderFriends('/friends')

    await user.click(screen.getByRole('button', { name: 'Create room' }))

    expect(router.state.location.pathname).toMatch(/^\/r\/[A-Z2-9]{5}$/)
    expect(router.state.location.search).toBe('?host=1')
  })
})
