import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../App'
import { resetDb } from '../db/db'
import { addFavorite, listFavorites } from '../db/favorites-repo'
import { createCustomPalette, listCustomPalettes } from '../db/palettes-repo'

function renderAt(initialEntry: string) {
  const router = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('LibraryPage', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('shows empty favourites state and falls back for unknown tab', async () => {
    renderAt('/library?tab=bogus')

    expect(
      await screen.findByText('No favourites yet. Browse palettes and tap the heart.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Favourites' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows favourited palettes and removes them immediately when unfavourited', async () => {
    const user = userEvent.setup()
    await addFavorite('s-001')

    renderAt('/library')

    expect(await screen.findByRole('article', { name: 'Palette s-001' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Favourite palette' }))

    expect(
      await screen.findByText('No favourites yet. Browse palettes and tap the heart.'),
    ).toBeInTheDocument()
    await waitFor(async () => {
      expect(await listFavorites()).toHaveLength(0)
    })
  })

  it('cancels or confirms deletion of a favourited custom palette', async () => {
    const user = userEvent.setup()
    const created = await createCustomPalette({
      name: 'Dusk',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: ['sunset'],
    })
    await addFavorite(created.id)

    renderAt('/library?tab=mine')

    expect(await screen.findByRole('heading', { name: 'Dusk' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete Dusk' }))
    expect(screen.getByText('Delete Dusk?')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('heading', { name: 'Dusk' })).toBeInTheDocument()
    expect(await listCustomPalettes()).toHaveLength(1)
    expect(await listFavorites()).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Delete Dusk' }))
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }))

    expect(await screen.findByText("You haven't made any palettes yet.")).toBeInTheDocument()
    expect(await listCustomPalettes()).toHaveLength(0)
    expect(await listFavorites()).toHaveLength(0)
  })
})
