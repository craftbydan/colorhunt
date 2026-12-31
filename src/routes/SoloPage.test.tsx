import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TARGET_COLORS } from '../data/target-colors'
import { SoloPage } from './SoloPage'

describe('SoloPage', () => {
  it('shows a target name and hex from TARGET_COLORS', () => {
    render(<SoloPage />)
    const heading = screen.getByRole('heading', { level: 1 })
    const match = TARGET_COLORS.find((color) => color.name === heading.textContent)
    expect(match).toBeDefined()
    expect(screen.getByText(match!.hex)).toBeInTheDocument()
  })

  it('changes the target colour when pressing New colour', async () => {
    const user = userEvent.setup()
    render(<SoloPage />)
    const initialName = screen.getByRole('heading', { level: 1 }).textContent
    const button = screen.getByRole('button', { name: /new colour/i })

    let changed = false
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await user.click(button)
      const nextName = screen.getByRole('heading', { level: 1 }).textContent
      if (nextName !== initialName) {
        changed = true
        break
      }
    }

    expect(changed).toBe(true)
  })
})
