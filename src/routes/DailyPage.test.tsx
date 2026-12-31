import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetDb } from '../db/db'
import { listRounds, saveRound } from '../db/rounds-repo'
import { dailyTarget } from '../lib/targets'
import { DailyPage } from './DailyPage'

vi.mock('../net/trystero-transport', () => ({
  createTrysteroTransport: () => {
    const handlers = new Set<(status: 'connecting' | 'connected' | 'failed') => void>()
    return {
      selfId: 'test-self',
      send: () => {},
      onMessage: () => () => {},
      onPeerJoin: () => () => {},
      onPeerLeave: () => () => {},
      onStatus: (handler: (status: 'connecting' | 'connected' | 'failed') => void) => {
        handlers.add(handler)
        handler('connected')
        return () => {
          handlers.delete(handler)
        }
      },
      leave: () => {
        handlers.clear()
      },
    }
  },
}))

vi.mock('../components/PhotoCapture', () => ({
  PhotoCapture: ({
    onPhoto,
  }: {
    onPhoto: (photo: { url: string; width: number; height: number }) => void
  }) => (
    <button
      type="button"
      onClick={() => onPhoto({ url: 'data:image/png;base64,fake', width: 10, height: 10 })}
    >
      Mock capture photo
    </button>
  ),
}))

vi.mock('../components/ReticlePicker', () => ({
  ReticlePicker: ({
    onConfirm,
  }: {
    onConfirm: (picked: { hex: `#${string}`; name: string; cropDataUrl?: string }) => void
  }) => (
    <button type="button" onClick={() => onConfirm({ hex: '#336699', name: 'Steel Blue' })}>
      Mock confirm pick
    </button>
  ),
}))

describe('DailyPage', () => {
  beforeEach(async () => {
    await resetDb()
    window.history.replaceState({}, '', '/colorhunt/daily')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the deterministic daily target for a fixed UTC date', () => {
    vi.useFakeTimers()
    const fixed = new Date('2026-12-31T12:00:00Z')
    vi.setSystemTime(fixed)
    const expected = dailyTarget(fixed)

    render(<DailyPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(expected.name)
    expect(screen.getByText(expected.hex)).toBeInTheDocument()
    expect(screen.getByText(/2026-12-31 UTC/)).toBeInTheDocument()
    expect(screen.getByText(/Next colour in 12:00:00/)).toBeInTheDocument()
    expect(
      screen.getByText(/Live players only\. This board shows people who are online right now/),
    ).toBeInTheDocument()
  })

  it('counts down across UTC midnight and switches to the next day target', () => {
    vi.useFakeTimers()
    const beforeMidnight = new Date('2026-12-31T23:59:59Z')
    const afterMidnight = new Date('2027-01-01T00:00:00Z')
    vi.setSystemTime(beforeMidnight)

    const todayTarget = dailyTarget(beforeMidnight)
    const tomorrowTarget = dailyTarget(afterMidnight)

    render(<DailyPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(todayTarget.name)
    expect(screen.getByText(/Next colour in 00:00:01/)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(tomorrowTarget.name)
    expect(screen.getByText(/2027-01-01 UTC/)).toBeInTheDocument()
    expect(screen.getByText(/Next colour in 24:00:00/)).toBeInTheDocument()
  })

  it('clears its interval on unmount', () => {
    vi.useFakeTimers()
    const clearSpy = vi.spyOn(window, 'clearInterval')
    vi.setSystemTime(new Date('2026-12-31T12:00:00Z'))

    const { unmount } = render(<DailyPage />)
    unmount()

    expect(clearSpy).toHaveBeenCalled()
    clearSpy.mockRestore()
  })

  it('playing saves one daily round, shows streak, and does not offer replay', async () => {
    const user = userEvent.setup()
    render(<DailyPage />)

    await user.click(await screen.findByRole('button', { name: "Play today's colour" }))
    await user.click(screen.getByRole('button', { name: 'Mock capture photo' }))
    await user.click(screen.getByRole('button', { name: 'Mock confirm pick' }))
    await user.click(screen.getByRole('button', { name: 'Finish round' }))

    await waitFor(async () => {
      const rounds = await listRounds({ mode: 'daily' })
      expect(rounds).toHaveLength(1)
      expect(rounds[0]?.dailyKey).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })

    expect(await screen.findByText('Come back tomorrow')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: "Play today's colour" })).not.toBeInTheDocument()
    expect(screen.getByTestId('daily-streak')).toHaveTextContent(/Streak:.*1.*days/)
    expect(screen.getByText('Longest: 1')).toBeInTheDocument()
  })

  it('does not offer replay when today has already been played and shows multi-day streak', async () => {
    const today = new Date()
    const yesterday = new Date(today.getTime() - 86_400_000)
    const todayKey = today.toISOString().slice(0, 10)
    const yesterdayKey = yesterday.toISOString().slice(0, 10)
    const target = dailyTarget(today)

    await saveRound({
      id: 'r-11111111-1111-4111-8111-111111111111',
      mode: 'daily',
      dailyKey: yesterdayKey,
      targetHex: target.hex,
      targetName: target.name,
      foundHex: '#112233',
      foundName: 'Midnight',
      deltaE: 5,
      score: 82,
      verdict: 'Close',
      attempts: 1,
      playedAt: yesterday.getTime(),
    })

    await saveRound({
      id: 'r-22222222-2222-4222-8222-222222222222',
      mode: 'daily',
      dailyKey: todayKey,
      targetHex: target.hex,
      targetName: target.name,
      foundHex: '#223344',
      foundName: 'Slate',
      deltaE: 3,
      score: 89,
      verdict: 'Very close',
      attempts: 2,
      playedAt: today.getTime(),
    })

    render(<DailyPage />)

    expect(await screen.findByText('Come back tomorrow')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: "Play today's colour" })).not.toBeInTheDocument()
    expect(screen.getByTestId('daily-streak')).toHaveTextContent(/Streak:.*2.*days/)
    expect(screen.getByText('Longest: 2')).toBeInTheDocument()
  })

  it('shows error and Retry when live board fails without blocking daily play', async () => {
    window.history.replaceState({}, '', '/colorhunt/daily?transport=fail')
    render(<DailyPage />)

    expect(
      await screen.findByText("Couldn't join the live board. You can still play today's colour."),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: "Play today's colour" })).toBeEnabled()
  })
})
