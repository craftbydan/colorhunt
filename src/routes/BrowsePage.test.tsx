import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../App'
import { SEED_PALETTES } from '../data/seed'
import { resetDb } from '../db/db'
import { listFavorites } from '../db/favorites-repo'

function renderAt(initialEntry: string) {
  const router = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('BrowsePage', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('shows 24 palettes initially and loads more until hidden', async () => {
    const user = userEvent.setup()
    renderAt('/')

    const total = SEED_PALETTES.length
    expect(screen.getAllByRole('article')).toHaveLength(24)
    expect(screen.getByText(`Showing 24 of ${total} palettes`)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Load more' }))
    expect(screen.getAllByRole('article')).toHaveLength(48)
    expect(screen.getByText(`Showing 48 of ${total} palettes`)).toBeInTheDocument()

    while (screen.queryByRole('button', { name: 'Load more' })) {
      await user.click(screen.getByRole('button', { name: 'Load more' }))
    }
    expect(screen.getAllByRole('article')).toHaveLength(total)
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('filters by tag via URL and sets aria-pressed', async () => {
    const user = userEvent.setup()
    const router = renderAt('/')

    const pastelCount = SEED_PALETTES.filter((p) => p.tags.includes('pastel')).length
    await user.click(screen.getByRole('button', { name: 'Pastel' }))

    expect(router.state.location.search).toBe('?tag=pastel')
    expect(screen.getByRole('button', { name: 'Pastel' })).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByText(`Showing ${Math.min(24, pastelCount)} of ${pastelCount} palettes`),
    ).toBeInTheDocument()
  })

  it('falls back safely on unknown tag and sort query params', () => {
    renderAt('/?tag=bogus&sort=nope')

    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('combobox', { name: 'Sort palettes' })).toHaveValue('featured')
    expect(screen.getByText(`Showing 24 of ${SEED_PALETTES.length} palettes`)).toBeInTheDocument()
  })

  it('toggles favourite state and persists to favorites table', async () => {
    const user = userEvent.setup()
    renderAt('/')

    const favButtons = screen.getAllByRole('button', { name: 'Favourite palette' })
    const firstFav = favButtons[0]
    expect(firstFav).toBeDefined()

    await waitFor(() => {
      expect(firstFav).not.toHaveAttribute('aria-busy')
    })

    await user.click(firstFav!)
    await waitFor(async () => {
      expect(firstFav).toHaveAttribute('aria-pressed', 'true')
      expect(await listFavorites()).toHaveLength(1)
    })

    await user.click(firstFav!)
    await waitFor(async () => {
      expect(firstFav).toHaveAttribute('aria-pressed', 'false')
      expect(await listFavorites()).toHaveLength(0)
    })
  })
})
