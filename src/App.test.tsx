import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from './App'
import { resetDb } from './db/db'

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
  })

  it('navigates between primary routes and tracks aria-current', async () => {
    const user = userEvent.setup()
    renderAt('/')

    expect(screen.getByRole('heading', { name: 'Browse palettes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse' })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('link', { name: 'Library' }))
    expect(await screen.findByRole('heading', { name: 'Library' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Browse' })).not.toHaveAttribute('aria-current')

    await user.click(screen.getByRole('link', { name: 'New palette' }))
    expect(await screen.findByRole('heading', { name: 'New palette' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New palette' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('renders NotFoundPage for unknown paths and links back to Browse', async () => {
    const user = userEvent.setup()
    const router = renderAt('/nope')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Browse palettes' }))

    expect(await screen.findByRole('heading', { name: 'Browse palettes' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('renders under the configured basename', async () => {
    const basename = import.meta.env.BASE_URL
    const router = createMemoryRouter(routes, {
      basename,
      initialEntries: [`${basename}library`],
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { name: 'Library' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/library')
  })
})
