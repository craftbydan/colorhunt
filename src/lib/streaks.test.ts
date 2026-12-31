import { describe, expect, it } from 'vitest'
import { computeStreak, parseUtcDateKey } from './streaks'

describe('parseUtcDateKey', () => {
  it('parses valid YYYY-MM-DD UTC dates', () => {
    const d1 = parseUtcDateKey('2026-12-31')
    const d2 = parseUtcDateKey('2027-01-01')
    expect(d1).not.toBeNull()
    expect(d2).toBe((d1 as number) + 1)
  })

  it('rejects malformed or impossible dates', () => {
    expect(parseUtcDateKey('')).toBeNull()
    expect(parseUtcDateKey('2026-13-01')).toBeNull()
    expect(parseUtcDateKey('2026-02-30')).toBeNull()
    expect(parseUtcDateKey('26-12-31')).toBeNull()
    expect(parseUtcDateKey('2026/12/31')).toBeNull()
    expect(parseUtcDateKey('not-a-date')).toBeNull()
  })
})

describe('computeStreak', () => {
  it('counts consecutive days ending today', () => {
    const result = computeStreak(['2026-05-01', '2026-05-02', '2026-05-03'], '2026-05-03')
    expect(result).toEqual({ current: 3, longest: 3 })
  })

  it('resets current streak when there is a gap before today', () => {
    const result = computeStreak(['2026-05-01', '2026-05-02', '2026-05-05'], '2026-05-05')
    expect(result).toEqual({ current: 1, longest: 2 })
  })

  it('keeps streak alive when played yesterday but not yet today', () => {
    const result = computeStreak(['2026-05-01', '2026-05-02', '2026-05-03'], '2026-05-04')
    expect(result).toEqual({ current: 3, longest: 3 })
  })

  it('counts duplicate keys once', () => {
    const result = computeStreak(
      ['2026-05-01', '2026-05-01', '2026-05-02', '2026-05-02', '2026-05-02'],
      '2026-05-02',
    )
    expect(result).toEqual({ current: 2, longest: 2 })
  })

  it('handles month and year boundaries cleanly', () => {
    const monthBoundary = computeStreak(['2026-01-30', '2026-01-31', '2026-02-01'], '2026-02-01')
    expect(monthBoundary).toEqual({ current: 3, longest: 3 })

    const yearBoundary = computeStreak(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01')
    expect(yearBoundary).toEqual({ current: 3, longest: 3 })

    const leapBoundary = computeStreak(['2024-02-28', '2024-02-29', '2024-03-01'], '2024-03-01')
    expect(leapBoundary).toEqual({ current: 3, longest: 3 })
  })

  it('preserves longest streak when current streak drops to zero', () => {
    const result = computeStreak(['2026-05-01', '2026-05-02', '2026-05-03'], '2026-05-10')
    expect(result).toEqual({ current: 0, longest: 3 })
  })

  it('handles unsorted input keys', () => {
    const result = computeStreak(['2026-05-03', '2026-05-01', '2026-05-02'], '2026-05-03')
    expect(result).toEqual({ current: 3, longest: 3 })
  })

  it('ignores malformed keys without crashing', () => {
    const result = computeStreak(
      ['bad-key', '2026-02-30', '2026-12-30', '2026-12-31', ''],
      '2026-12-31',
    )
    expect(result).toEqual({ current: 2, longest: 2 })
  })

  it('returns zeros when no valid keys exist', () => {
    expect(computeStreak([], '2026-12-31')).toEqual({ current: 0, longest: 0 })
    expect(computeStreak(['invalid'], '2026-12-31')).toEqual({ current: 0, longest: 0 })
  })
})
