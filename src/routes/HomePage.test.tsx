import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../db/db'
import { getNickname, setNickname } from '../db/settings-repo'
import { HomePage } from './HomePage'

function renderHome() {
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }], {
    initialEntries: ['/'],
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('HomePage and NicknameDialog', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('prompts for a nickname on first visit, validates blank input, saves, and shows it', async () => {
    const user = userEvent.setup()
    renderHome()

    expect(await screen.findByRole('heading', { name: 'Pick a nickname' })).toBeInTheDocument()
    expect(screen.getByText('Stored only on this device. No sign-up.')).toBeInTheDocument()

    // Failure case: blank nickname keeps dialog open and shows alert
    await user.click(screen.getByRole('button', { name: 'Save nickname' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a nickname (1–20 characters).',
    )
    expect(screen.getByRole('heading', { name: 'Pick a nickname' })).toBeInTheDocument()

    // Happy path: save valid nickname
    await user.type(screen.getByLabelText('Nickname'), '  Dan  ')
    await user.click(screen.getByRole('button', { name: 'Save nickname' }))

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Pick a nickname' })).not.toBeInTheDocument()
    })
    expect(await getNickname()).toBe('Dan')
    expect(screen.getByText('Dan')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Change nickname' })).toBeInTheDocument()
  })

  it('does not prompt again when nickname is already stored and supports changing or cancelling', async () => {
    await setNickname('Alex')
    const user = userEvent.setup()
    renderHome()

    expect(await screen.findByText('Alex')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Pick a nickname' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Change nickname' }))
    const input = screen.getByLabelText('Nickname')
    expect(input).toHaveValue('Alex')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('heading', { name: 'Pick a nickname' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Change nickname' }))
    const inputAgain = screen.getByLabelText('Nickname')
    await user.clear(inputAgain)
    await user.type(inputAgain, 'Sam')
    await user.click(screen.getByRole('button', { name: 'Save nickname' }))

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Pick a nickname' })).not.toBeInTheDocument()
    })
    expect(await getNickname()).toBe('Sam')
    expect(screen.getByText('Sam')).toBeInTheDocument()
  })
})
