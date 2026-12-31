import { describe, expect, it } from 'vitest'
import { bestAttempt, closenessScore, MAX_ATTEMPTS, scoreAttempt, verdictFor } from './scoring'

describe('closenessScore', () => {
  it('follows the documented exponential curve reference points', () => {
    expect(closenessScore(0)).toBe(100)
    expect(closenessScore(2)).toBe(92)
    expect(closenessScore(10)).toBe(67)
    expect(closenessScore(25)).toBe(37)
    expect(closenessScore(50)).toBe(14)
    expect(closenessScore(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('is monotonically non-increasing as deltaE increases', () => {
    let previous = closenessScore(0)
    for (let de = 0.5; de <= 120; de += 0.5) {
      const current = closenessScore(de)
      expect(current).toBeLessThanOrEqual(previous)
      previous = current
    }
  })

  it('throws RangeError for NaN or negative deltaE', () => {
    expect(() => closenessScore(Number.NaN)).toThrow(RangeError)
    expect(() => closenessScore(-0.01)).toThrow(RangeError)
    expect(() => closenessScore(-10)).toThrow(RangeError)
  })
})

describe('verdictFor', () => {
  it('maps boundary scores to the expected verdicts', () => {
    expect(verdictFor(100)).toBe('Perfect match')
    expect(verdictFor(95)).toBe('Perfect match')
    expect(verdictFor(94)).toBe('Very close')
    expect(verdictFor(85)).toBe('Very close')
    expect(verdictFor(84)).toBe('Close')
    expect(verdictFor(65)).toBe('Close')
    expect(verdictFor(64)).toBe('Not quite')
    expect(verdictFor(40)).toBe('Not quite')
    expect(verdictFor(39)).toBe('Way off')
    expect(verdictFor(0)).toBe('Way off')
  })
})

describe('scoreAttempt', () => {
  it('returns 100 and Perfect match for identical colours', () => {
    const result = scoreAttempt('#3B82F6', '#3B82F6')
    expect(result.deltaE).toBe(0)
    expect(result.score).toBe(100)
    expect(result.verdict).toBe('Perfect match')
  })

  it('returns a lower score for contrasting colours', () => {
    const result = scoreAttempt('#000000', '#FFFFFF')
    expect(result.deltaE).toBeGreaterThan(50)
    expect(result.score).toBeLessThan(40)
    expect(result.verdict).toBe('Way off')
  })

  it('throws on invalid hex input', () => {
    expect(() => scoreAttempt('not-a-hex' as '#000000', '#FFFFFF')).toThrow()
    expect(() => scoreAttempt('#000000', '#gggggg' as '#FFFFFF')).toThrow()
  })
})

describe('bestAttempt', () => {
  it('exposes MAX_ATTEMPTS as 3', () => {
    expect(MAX_ATTEMPTS).toBe(3)
  })

  it('returns undefined when there are no attempts', () => {
    expect(bestAttempt([])).toBeUndefined()
  })

  it('handles a single zero-score attempt', () => {
    const only = { id: 'only', score: 0 }
    expect(bestAttempt([only])).toBe(only)
  })

  it('returns the highest score and keeps the earlier attempt on ties', () => {
    const first = { id: 'first', score: 80 }
    const second = { id: 'second', score: 92 }
    const third = { id: 'third', score: 92 }
    expect(bestAttempt([first, second, third])).toBe(second)
  })
})
