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

  it('finds palettes by colour, disables sort, and clears back to previous order', async () => {
    const user = userEvent.setup()
    const router = renderAt('/')

    const initialFirst = screen.getAllByRole('article')[0]?.getAttribute('aria-label')

    await user.type(screen.getByLabelText('Find by colour'), '#ff0000')
    await user.click(screen.getByRole('button', { name: 'Find' }))

    expect(router.state.location.search).toBe('?color=FF0000')
    expect(screen.getByText('Sorted by closest colour')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Sort palettes' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Clear' }))

    expect(router.state.location.search).toBe('')
    expect(screen.queryByText('Sorted by closest colour')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Sort palettes' })).toBeEnabled()
    expect(screen.getAllByRole('article')[0]?.getAttribute('aria-label')).toBe(initialFirst)
  })

  it('shows alert on invalid colour search and leaves list unchanged', async () => {
    const user = userEvent.setup()
    renderAt('/')

    const initialLabels = screen.getAllByRole('article').map((el) => el.getAttribute('aria-label'))

    await user.type(screen.getByLabelText('Find by colour'), '#12G')
    await user.click(screen.getByRole('button', { name: 'Find' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a hex like #1A2B3C.')
    const afterLabels = screen.getAllByRole('article').map((el) => el.getAttribute('aria-label'))
    expect(afterLabels).toEqual(initialLabels)
  })

  it('ignores invalid color query param in URL without crashing', () => {
    renderAt('/?color=zzz')

    expect(screen.queryByText('Sorted by closest colour')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Sort palettes' })).toBeEnabled()
    expect(screen.getAllByRole('article')).toHaveLength(24)
  })
})
