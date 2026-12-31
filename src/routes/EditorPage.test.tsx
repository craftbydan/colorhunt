import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../App'
import { resetDb } from '../db/db'
import * as palettesRepo from '../db/palettes-repo'
import { createCustomPalette, getCustomPalette, listCustomPalettes } from '../db/palettes-repo'

function renderAt(initialEntry: string) {
  const router = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('EditorPage', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('creates a custom palette and navigates to My palettes', async () => {
    const user = userEvent.setup()
    const router = renderAt('/palettes/new')

    await user.type(screen.getByLabelText('Name'), 'Dusk')
    const c1 = screen.getByLabelText('Colour 1 hex')
    await user.clear(c1)
    await user.type(c1, 'abc')
    await user.tab()
    expect(c1).toHaveValue('#AABBCC')

    await user.click(screen.getByRole('checkbox', { name: 'Sunset' }))
    await user.click(screen.getByRole('checkbox', { name: 'Warm' }))
    await user.click(screen.getByRole('button', { name: 'Save palette' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/library')
      expect(router.state.location.search).toBe('?tab=mine')
    })
    expect(await screen.findByRole('heading', { name: 'Dusk' })).toBeInTheDocument()

    const saved = await listCustomPalettes()
    expect(saved).toHaveLength(1)
    expect(saved[0]?.name).toBe('Dusk')
    expect(saved[0]?.colors[0]).toBe('#AABBCC')
    expect(saved[0]?.tags).toEqual(['sunset', 'warm'])
  })

  it('shows validation alerts and leaves DB empty on invalid input', async () => {
    const user = userEvent.setup()
    renderAt('/palettes/new')

    const c2 = screen.getByLabelText('Colour 2 hex')
    await user.clear(c2)
    await user.type(c2, '#12G')
    await user.click(screen.getByRole('button', { name: 'Save palette' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Enter a name (1–40 characters).')
    expect(alert).toHaveTextContent('Colour 2 must be a hex like #1A2B3C.')
    expect(await listCustomPalettes()).toHaveLength(0)
  })

  it('disables unchecked tag checkboxes once 3 tags are selected', async () => {
    const user = userEvent.setup()
    renderAt('/palettes/new')

    await user.click(screen.getByRole('checkbox', { name: 'Pastel' }))
    await user.click(screen.getByRole('checkbox', { name: 'Warm' }))
    await user.click(screen.getByRole('checkbox', { name: 'Ocean' }))

    expect(screen.getByRole('checkbox', { name: 'Pastel' })).toBeEnabled()
    expect(screen.getByRole('checkbox', { name: 'Dark' })).toBeDisabled()
  })

  it('prefills fields in edit mode and updates updatedAt on save', async () => {
    const user = userEvent.setup()
    const created = await createCustomPalette({
      name: 'Morning',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: ['light'],
    })

    const router = renderAt(`/palettes/${created.id}/edit`)

    const nameInput = await screen.findByLabelText('Name')
    expect(nameInput).toHaveValue('Morning')
    expect(screen.getByLabelText('Colour 1 hex')).toHaveValue('#112233')

    await user.clear(nameInput)
    await user.type(nameInput, 'Morning Glow')
    await user.click(screen.getByRole('button', { name: 'Save palette' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/library')
      expect(router.state.location.search).toBe('?tab=mine')
    })

    const updated = await getCustomPalette(created.id)
    expect(updated?.name).toBe('Morning Glow')
    expect(updated!.updatedAt).toBeGreaterThanOrEqual(created.updatedAt)
  })

  it('shows not found state when editing a missing palette', async () => {
    renderAt('/palettes/c-missing/edit')

    expect(await screen.findByRole('heading', { name: 'Palette not found.' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save palette' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to library' })).toBeInTheDocument()
  })

  it('generates colours 2-4 from colour 1 while preserving colour 1 and name', async () => {
    const user = userEvent.setup()
    renderAt('/palettes/new')

    await user.type(screen.getByLabelText('Name'), 'My Harmony')
    const c1 = screen.getByLabelText('Colour 1 hex')
    const c2 = screen.getByLabelText('Colour 2 hex')
    const c3 = screen.getByLabelText('Colour 3 hex')
    const c4 = screen.getByLabelText('Colour 4 hex')

    const prevC2 = (c2 as HTMLInputElement).value
    const prevC3 = (c3 as HTMLInputElement).value
    const prevC4 = (c4 as HTMLInputElement).value

    await user.clear(c1)
    await user.type(c1, '#3366CC')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Harmony rule' }), 'triadic')
    await user.click(screen.getByRole('button', { name: 'Generate from colour 1' }))

    expect(screen.getByLabelText('Name')).toHaveValue('My Harmony')
    expect(c1).toHaveValue('#3366CC')
    expect((c2 as HTMLInputElement).value).not.toBe(prevC2)
    expect((c3 as HTMLInputElement).value).not.toBe(prevC3)
    expect((c4 as HTMLInputElement).value).not.toBe(prevC4)
  })

  it('shows alert and changes nothing when generating from invalid colour 1', async () => {
    const user = userEvent.setup()
    renderAt('/palettes/new')

    const c1 = screen.getByLabelText('Colour 1 hex')
    const c2 = screen.getByLabelText('Colour 2 hex')
    const prevC2 = (c2 as HTMLInputElement).value

    await user.clear(c1)
    await user.type(c1, '#12G')
    await user.click(screen.getByRole('button', { name: 'Generate from colour 1' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Fix colour 1 before generating.')
    expect(c1).toHaveValue('#12G')
    expect(c2).toHaveValue(prevC2)
  })

  it('shows storage error alert and preserves form values when save rejects', async () => {
    const user = userEvent.setup()
    vi.spyOn(palettesRepo, 'createCustomPalette').mockRejectedValueOnce(
      new Error('QuotaExceededError'),
    )
    const router = renderAt('/palettes/new')

    const nameInput = screen.getByLabelText('Name')
    const c1 = screen.getByLabelText('Colour 1 hex')
    await user.type(nameInput, 'Saved Draft')
    await user.clear(c1)
    await user.type(c1, '#123456')

    const saveButton = screen.getByRole('button', { name: 'Save palette' })
    await user.click(saveButton)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't save. Browser storage may be full or blocked.",
    )
    expect(router.state.location.pathname).toBe('/palettes/new')
    expect(nameInput).toHaveValue('Saved Draft')
    expect(c1).toHaveValue('#123456')
    expect(saveButton).toBeEnabled()
  })
})
