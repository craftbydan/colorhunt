import { describe, expect, it } from 'vitest'
import { hashSeed, mulberry32, pickIndex } from './rng'

describe('hashSeed', () => {
  it('returns the same 32-bit unsigned integer for identical input', () => {
    const first = hashSeed('colorhunt-daily-2026-12-31')
    const second = hashSeed('colorhunt-daily-2026-12-31')
    expect(first).toBe(second)
    expect(Number.isInteger(first)).toBe(true)
    expect(first).toBeGreaterThanOrEqual(0)
    expect(first).toBeLessThanOrEqual(0xffffffff)
  })

  it('produces different hashes for different inputs', () => {
    expect(hashSeed('alpha')).not.toBe(hashSeed('beta'))
  })

  it('handles empty and unicode strings deterministically', () => {
    expect(hashSeed('')).toBe(hashSeed(''))
    expect(hashSeed('')).toBeGreaterThanOrEqual(0)
    expect(hashSeed('colour-🎨-2026')).toBe(hashSeed('colour-🎨-2026'))
  })
})

describe('mulberry32', () => {
  it('produces a deterministic sequence in [0, 1)', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    for (let i = 0; i < 20; i += 1) {
      const va = a()
      const vb = b()
      expect(va).toBe(vb)
      expect(va).toBeGreaterThanOrEqual(0)
      expect(va).toBeLessThan(1)
    }
  })

  it('diverges for different seeds', () => {
    const a = mulberry32(1)
    const b = mulberry32(2)
    expect(a()).not.toBe(b())
  })
})

describe('pickIndex', () => {
  it('maps values from [0, 1) into valid array indices', () => {
    expect(pickIndex(() => 0, 10)).toBe(0)
    expect(pickIndex(() => 0.999999, 10)).toBe(9)
    expect(pickIndex(() => 0.5, 10)).toBe(5)
  })

  it('throws on non-positive or non-integer length', () => {
    expect(() => pickIndex(() => 0.5, 0)).toThrow(RangeError)
    expect(() => pickIndex(() => 0.5, -3)).toThrow(RangeError)
    expect(() => pickIndex(() => 0.5, 2.5)).toThrow(RangeError)
  })
})
