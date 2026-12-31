import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../App'
import { resetDb } from '../db/db'
import { addFavorite, listFavorites } from '../db/favorites-repo'
import { createCustomPalette, listCustomPalettes } from '../db/palettes-repo'
import { serializeBackup } from '../lib/backup'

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

  it('exports a backup file via object URL and revokes it', async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.fn(() => 'blob:mock-url')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }))
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    renderAt('/library?tab=backup')

    await user.click(screen.getByRole('button', { name: 'Export backup' }))

    await waitFor(() => {
      expect(createObjectURL).toHaveBeenCalledTimes(1)
      expect(clickSpy).toHaveBeenCalledTimes(1)
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
    })

    clickSpy.mockRestore()
    vi.unstubAllGlobals()
  })

  it('imports a valid backup file and reports counts', async () => {
    const user = userEvent.setup()
    const json = serializeBackup({
      app: 'colorhunt',
      version: 1,
      exportedAt: new Date(2026, 0, 5).toISOString(),
      customPalettes: [
        {
          id: 'c-11111111-1111-4111-8111-111111111111',
          name: 'One',
          colors: ['#112233', '#445566', '#778899', '#AABBCC'],
          tags: ['ocean'],
          createdAt: 1,
          updatedAt: 1,
        },
        {
          id: 'c-22222222-2222-4222-8222-222222222222',
          name: 'Two',
          colors: ['#223344', '#556677', '#8899AA', '#BBCCDD'],
          tags: ['cool'],
          createdAt: 2,
          updatedAt: 2,
        },
      ],
      favorites: [
        { paletteId: 's-001', savedAt: 10 },
        { paletteId: 's-002', savedAt: 20 },
        { paletteId: 'c-11111111-1111-4111-8111-111111111111', savedAt: 30 },
      ],
    })

    renderAt('/library?tab=backup')

    const input = screen.getByLabelText('Choose backup file')
    const file = new File([json], 'b.json', { type: 'application/json' })
    await user.upload(input, file)

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Imported 2 palettes and 3 favourites.',
    )
    expect(await listCustomPalettes()).toHaveLength(2)
    expect(await listFavorites()).toHaveLength(3)
  })

  it('rejects an invalid backup file and leaves existing data unchanged', async () => {
    const user = userEvent.setup()
    await createCustomPalette({
      name: 'Safe',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: [],
    })
    await addFavorite('s-001')

    renderAt('/library?tab=backup')

    const input = screen.getByLabelText('Choose backup file')
    const file = new File(['not valid json'], 'bad.json', { type: 'application/json' })
    await user.upload(input, file)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toMatch(/^That file isn't a valid colorhunt backup:/)
    expect(await listCustomPalettes()).toHaveLength(1)
    expect(await listFavorites()).toHaveLength(1)
  })
})
