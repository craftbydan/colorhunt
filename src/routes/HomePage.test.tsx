import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../db/db'
import { HomePage } from './HomePage'

function renderHome() {
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }], {
    initialEntries: ['/'],
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('HomePage poster', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('renders the HEXHUNTER poster card with all three mode links and no blocking dialog', () => {
    renderHome()

    expect(screen.getByRole('heading', { name: 'HEXHUNTER' })).toBeInTheDocument()
    expect(screen.getByText('CRAFTBYDAN')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Play solo' })).toHaveAttribute('href', '/solo')
    expect(screen.getByRole('link', { name: /Play with friends/i })).toHaveAttribute(
      'href',
      '/friends',
    )
    expect(screen.getByRole('link', { name: 'Daily colour' })).toHaveAttribute('href', '/daily')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/Vandyke Red \/ Turquoise Green/i)).toBeInTheDocument()
    expect(screen.getByText('#82241F / #B5DECC')).toBeInTheDocument()
  })

  it('cycles colour pairs when clicking the caption strip', async () => {
    const user = userEvent.setup()
    renderHome()

    const captionButton = screen.getByRole('button', {
      name: /Change poster colours/i,
    })
    await user.click(captionButton)

    expect(screen.getByText(/Orange Yellow \/ Dusky Green/i)).toBeInTheDocument()
    expect(screen.getByText('#FCB315 / #004F46')).toBeInTheDocument()
  })
})
