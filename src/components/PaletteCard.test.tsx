import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Palette } from '../db/schema'
import { PaletteCard } from './PaletteCard'

const samplePalette: Palette = {
  id: 's-001',
  colors: ['#AABBCC', '#112233', '#FFFFFF', '#000000'],
  tags: ['pastel', 'ocean'],
  source: 'seed',
}

describe('PaletteCard', () => {
  it('copies a hex swatch and shows copied status', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)

    render(<PaletteCard palette={samplePalette} isFavorite={false} onToggleFavorite={vi.fn()} />)

    expect(screen.getByRole('article', { name: 'Palette s-001' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copy #AABBCC' }))

    expect(writeText).toHaveBeenCalledWith('#AABBCC')
    expect(await screen.findByRole('status')).toHaveTextContent('Copied #AABBCC')
    expect(screen.queryByText(/Copy failed/)).not.toBeInTheDocument()
  })

  it('shows failure message when clipboard write rejects', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Denied'))

    render(<PaletteCard palette={samplePalette} isFavorite={false} onToggleFavorite={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Copy #AABBCC' }))

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent('Copy failed. Select the hex text and copy it manually.')
    expect(status).not.toHaveTextContent('Copied')
  })

  it('reflects favourite state and calls onToggleFavorite', async () => {
    const user = userEvent.setup()
    const onToggleFavorite = vi.fn()

    render(
      <PaletteCard palette={samplePalette} isFavorite={true} onToggleFavorite={onToggleFavorite} />,
    )

    const favButton = screen.getByRole('button', { name: 'Favourite palette' })
    expect(favButton).toHaveAttribute('aria-pressed', 'true')

    await user.click(favButton)
    expect(onToggleFavorite).toHaveBeenCalledWith('s-001')
  })

  it('copies palette as Tailwind theme format from Copy as menu', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)

    render(<PaletteCard palette={samplePalette} isFavorite={false} onToggleFavorite={vi.fn()} />)

    await user.click(screen.getByText('Copy as…'))
    await user.click(screen.getByRole('button', { name: 'Tailwind theme' }))

    expect(writeText).toHaveBeenCalledWith(
      `@theme {\n  --color-palette-1: #AABBCC;\n  --color-palette-2: #112233;\n  --color-palette-3: #FFFFFF;\n  --color-palette-4: #000000;\n}`,
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Copied as Tailwind theme')
  })

  it('shows failure message when Copy as clipboard write rejects', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Denied'))

    render(<PaletteCard palette={samplePalette} isFavorite={false} onToggleFavorite={vi.fn()} />)

    await user.click(screen.getByText('Copy as…'))
    await user.click(screen.getByRole('button', { name: 'Tailwind theme' }))

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent('Copy failed. Select the hex text and copy it manually.')
    expect(status).not.toHaveTextContent('Copied as')
  })
})
