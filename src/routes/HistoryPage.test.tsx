import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb, type RoundRecord } from '../db/db'
import { saveRound } from '../db/rounds-repo'
import { utcDateKey } from '../lib/targets'
import { HistoryPage } from './HistoryPage'

function makeRound(overrides: Partial<RoundRecord> = {}): RoundRecord {
  return {
    id: `r-${crypto.randomUUID()}`,
    mode: 'solo',
    targetHex: '#1D4ED8',
    targetName: 'Royal Cobalt',
    foundHex: '#2563EB',
    foundName: 'Bright Cobalt',
    deltaE: 2.1,
    score: 92,
    verdict: 'Very close',
    attempts: 2,
    playedAt: Date.now(),
    ...overrides,
  }
}

function renderHistoryPage() {
  const router = createMemoryRouter([{ path: '/history', element: <HistoryPage /> }], {
    initialEntries: ['/history'],
  })
  return render(<RouterProvider router={router} />)
}

describe('HistoryPage', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('shows empty state with link to Solo when no rounds exist', async () => {
    renderHistoryPage()

    expect(await screen.findByText('No rounds yet. Play a round to see it here.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Play solo' })).toHaveAttribute('href', '/solo')
  })

  it('lists rounds newest first, shows personal bests and streak, and filters by mode', async () => {
    const user = userEvent.setup()
    const todayKey = utcDateKey(new Date())

    await saveRound(
      makeRound({
        mode: 'solo',
        targetName: 'Crimson Spark',
        score: 74,
        verdict: 'Close',
        playedAt: Date.now() - 10_000,
      }),
    )
    await saveRound(
      makeRound({
        mode: 'daily',
        dailyKey: todayKey,
        targetName: 'Daily Emerald',
        score: 96,
        verdict: 'Perfect match',
        playedAt: Date.now() - 1_000,
      }),
    )

    renderHistoryPage()

    const rows = await screen.findAllByTestId('history-round-row')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Daily Emerald')
    expect(rows[1]).toHaveTextContent('Crimson Spark')

    expect(screen.getByTestId('history-best-all')).toHaveTextContent('96')
    expect(screen.getByTestId('history-best-solo')).toHaveTextContent('74')
    expect(screen.getByTestId('history-best-daily')).toHaveTextContent('96')
    expect(screen.getByTestId('history-streak-current')).toHaveTextContent('1')
    expect(screen.getByTestId('history-streak-longest')).toHaveTextContent('1')

    await user.click(screen.getByRole('tab', { name: 'Solo' }))
    const soloRows = await screen.findAllByTestId('history-round-row')
    expect(soloRows).toHaveLength(1)
    expect(soloRows[0]).toHaveTextContent('Crimson Spark')

    await user.click(screen.getByRole('tab', { name: 'Friends' }))
    expect(await screen.findByText('No rounds yet. Play a round to see it here.')).toBeVisible()
  })

  it('keeps rounds when delete is cancelled and clears them when confirmed', async () => {
    const user = userEvent.setup()
    await saveRound(makeRound({ targetName: 'Ocean Teal', score: 88 }))

    renderHistoryPage()
    expect(await screen.findByText('Ocean Teal')).toBeVisible()

    // Cancel keeps rounds
    await user.click(screen.getByRole('button', { name: 'Delete history' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Delete all history?')).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText('Ocean Teal')).toBeVisible()

    // Confirm deletes rounds
    await user.click(screen.getByRole('button', { name: 'Delete history' }))
    const confirmDialog = await screen.findByRole('alertdialog')
    await user.click(within(confirmDialog).getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('No rounds yet. Play a round to see it here.')).toBeVisible()
  })
})
