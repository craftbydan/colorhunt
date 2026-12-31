import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dailyTarget } from '../lib/targets'
import { DailyPage } from './DailyPage'

describe('DailyPage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the deterministic daily target for a fixed UTC date', () => {
    const fixed = new Date('2026-12-31T12:00:00Z')
    vi.setSystemTime(fixed)
    const expected = dailyTarget(fixed)

    render(<DailyPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(expected.name)
    expect(screen.getByText(expected.hex)).toBeInTheDocument()
    expect(screen.getByText(/2026-12-31 UTC/)).toBeInTheDocument()
    expect(screen.getByText(/Next colour in 12:00:00/)).toBeInTheDocument()
  })

  it('counts down across UTC midnight and switches to the next day target', () => {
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
    const clearSpy = vi.spyOn(window, 'clearInterval')
    vi.setSystemTime(new Date('2026-12-31T12:00:00Z'))

    const { unmount } = render(<DailyPage />)
    unmount()

    expect(clearSpy).toHaveBeenCalled()
    clearSpy.mockRestore()
  })
})
