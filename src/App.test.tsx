import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from './App'
import { resetDb } from './db/db'
import { setNickname } from './db/settings-repo'

function renderAt(initialEntry = '/') {
  const router = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('App navigation', () => {
  beforeEach(async () => {
    await resetDb()
    await setNickname('Dan')
  })

  it('navigates between primary routes and tracks aria-current', async () => {
    const user = userEvent.setup()
    renderAt('/')

    expect(await screen.findByRole('heading', { name: 'colorhunt' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Play solo/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Daily colour/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Play with friends/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')

    const nav = screen.getByRole('navigation', { name: 'Primary' })

    await user.click(nav.querySelector('a[href="/solo"]')!)
    expect(await screen.findByText('Solo target')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New colour' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Solo' })).toHaveAttribute('aria-current', 'page')

    await user.click(nav.querySelector('a[href="/daily"]')!)
    expect(await screen.findByText(/Daily colour · \d{4}-\d{2}-\d{2} UTC/)).toBeInTheDocument()
    expect(screen.getByText(/Next colour in \d{2}:\d{2}:\d{2}/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Daily' })).toHaveAttribute('aria-current', 'page')

    await user.click(nav.querySelector('a[href="/friends"]')!)
    expect(await screen.findByRole('heading', { name: 'Play with friends' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Friends' })).toHaveAttribute('aria-current', 'page')

    await user.click(nav.querySelector('a[href="/history"]')!)
    expect(await screen.findByRole('heading', { name: 'History' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page')
  })

  it('renders RoomPage with the room code from params', async () => {
    window.localStorage.setItem('colorhunt:e2e-hub', 'app-test')
    try {
      renderAt('/r/ABCDE?host=1')

      expect(await screen.findByRole('heading', { name: 'Room ABCDE' })).toBeInTheDocument()
      expect(screen.getByTestId('room-code')).toHaveTextContent('ABCDE')
      expect(screen.getByRole('button', { name: 'Start game' })).toBeInTheDocument()
    } finally {
      window.localStorage.removeItem('colorhunt:e2e-hub')
    }
  })

  it('renders NotFoundPage for removed palette URLs and unknown paths', async () => {
    const user = userEvent.setup()
    const router = renderAt('/library')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Back to home' }))

    expect(await screen.findByRole('heading', { name: 'colorhunt' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('renders NotFoundPage for /palettes/new', async () => {
    renderAt('/palettes/new')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('renders under the configured basename', async () => {
    const basename = import.meta.env.BASE_URL
    const router = createMemoryRouter(routes, {
      basename,
      initialEntries: [`${basename}daily`],
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByText(/Daily colour · \d{4}-\d{2}-\d{2} UTC/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/daily')
  })
})
