import { describe, expect, it } from 'vitest'
import { TARGET_COLORS } from '../data/target-colors'
import type { Hex } from './hex'
import {
  dailyTarget,
  msUntilNextUtcDay,
  nearestColorName,
  randomSeed,
  targetForSeed,
  utcDateKey,
} from './targets'

describe('targetForSeed', () => {
  it('returns the same target for the same seed', () => {
    expect(targetForSeed('abc')).toEqual(targetForSeed('abc'))
  })

  it('returns a target from TARGET_COLORS', () => {
    const target = targetForSeed('room-42')
    expect(TARGET_COLORS).toContainEqual(target)
  })

  it('handles an empty seed string deterministically', () => {
    const first = targetForSeed('')
    expect(first).toEqual(targetForSeed(''))
    expect(TARGET_COLORS).toContainEqual(first)
  })
})

describe('randomSeed', () => {
  it('returns a non-empty hex seed string', () => {
    const seed = randomSeed()
    expect(seed).toMatch(/^[0-9a-f]{16}$/)
  })
})

describe('utcDateKey', () => {
  it('uses UTC date rather than local timezone offset', () => {
    expect(utcDateKey(new Date('2026-12-31T23:30:00-05:00'))).toBe('2027-01-01')
  })

  it('preserves leap day UTC date', () => {
    expect(utcDateKey(new Date('2024-02-29T12:00:00Z'))).toBe('2024-02-29')
  })

  it('throws on an invalid date', () => {
    expect(() => utcDateKey(new Date('not-a-date'))).toThrow(RangeError)
  })
})

describe('dailyTarget', () => {
  it('returns the same target for two times on the same UTC day', () => {
    const morning = new Date('2026-12-31T01:00:00Z')
    const night = new Date('2026-12-31T23:59:59Z')
    expect(dailyTarget(morning)).toEqual(dailyTarget(night))
  })

  it('is deterministic across repeated calls for multiple dates', () => {
    const dates = [
      new Date('2024-02-29T00:00:00Z'),
      new Date('2026-06-15T12:30:00Z'),
      new Date('2027-01-01T23:59:59Z'),
    ]
    for (const date of dates) {
      expect(dailyTarget(date)).toEqual(dailyTarget(new Date(date.getTime())))
    }
  })

  it('can differ across different UTC days', () => {
    const names = new Set<string>()
    for (let day = 1; day <= 10; day += 1) {
      const date = new Date(Date.UTC(2026, 0, day, 12, 0, 0))
      names.add(dailyTarget(date).name)
    }
    expect(names.size).toBeGreaterThan(1)
  })
})

describe('msUntilNextUtcDay', () => {
  it('computes milliseconds remaining until next UTC midnight', () => {
    const oneSecondLeft = new Date('2026-12-31T23:59:59.000Z')
    expect(msUntilNextUtcDay(oneSecondLeft)).toBe(1000)

    const midnight = new Date('2027-01-01T00:00:00.000Z')
    expect(msUntilNextUtcDay(midnight)).toBe(86_400_000)
  })

  it('throws on an invalid date', () => {
    expect(() => msUntilNextUtcDay(new Date(Number.NaN))).toThrow(RangeError)
  })
})

describe('nearestColorName', () => {
  it('returns the exact target name for every target hex', () => {
    for (const target of TARGET_COLORS) {
      expect(nearestColorName(target.hex)).toBe(target.name)
    }
  })

  it('throws on invalid hex input', () => {
    expect(() => nearestColorName('#zzzzzz' as Hex)).toThrow(RangeError)
    expect(() => nearestColorName('#abcdef' as Hex)).toThrow(RangeError)
  })
})
