import { describe, expect, it } from 'vitest'
import { isHex } from '../lib/hex'
import { getSeedById, SEED_PALETTES } from './seed'
import { TAGS, type Tag } from './tags'

describe('SEED_PALETTES', () => {
  it('contains at least 96 palettes with unique sequential ids matching /^s-\\d{3}$/', () => {
    expect(SEED_PALETTES.length).toBeGreaterThanOrEqual(96)
    const ids = new Set<string>()
    SEED_PALETTES.forEach((palette, index) => {
      expect(palette.id).toMatch(/^s-\d{3}$/)
      expect(palette.id).toBe(`s-${String(index + 1).padStart(3, '0')}`)
      expect(ids.has(palette.id)).toBe(false)
      ids.add(palette.id)
    })
  })

  it('uses strict uppercase hex colours everywhere', () => {
    for (const palette of SEED_PALETTES) {
      expect(palette.colors).toHaveLength(4)
      for (const color of palette.colors) {
        expect(isHex(color)).toBe(true)
      }
    }
  })

  it('has no two palettes sharing the same colour set (order-insensitive)', () => {
    const seen = new Set<string>()
    for (const palette of SEED_PALETTES) {
      const key = [...palette.colors].sort().join(',')
      expect(seen.has(key)).toBe(false)
      seen.add(key)
    }
  })

  it('uses each tag at least 6 times and has no duplicate tags within a palette', () => {
    const counts = new Map<Tag, number>(TAGS.map((tag) => [tag, 0]))
    for (const palette of SEED_PALETTES) {
      expect(palette.tags.length).toBeGreaterThanOrEqual(1)
      expect(palette.tags.length).toBeLessThanOrEqual(3)
      expect(new Set(palette.tags).size).toBe(palette.tags.length)
      for (const tag of palette.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    for (const tag of TAGS) {
      expect(counts.get(tag) ?? 0).toBeGreaterThanOrEqual(6)
    }
  })

  it('returns palettes via getSeedById and undefined for missing ids', () => {
    expect(getSeedById('s-001')).toEqual(SEED_PALETTES[0])
    expect(getSeedById('s-999')).toBeUndefined()
  })
})
