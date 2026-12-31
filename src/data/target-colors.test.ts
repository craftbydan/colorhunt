import { colornames } from 'color-name-list/bestof'
import { describe, expect, it } from 'vitest'
import { deltaE2000, toOklch } from '../lib/color'
import { isHex } from '../lib/hex'
import { TARGET_COLORS } from './target-colors'

const HUE_FAMILY_RANGES: Record<string, (l: number, c: number, h: number) => boolean> = {
  reds: (_l, c, h) => c >= 0.08 && (h < 33 || h >= 355),
  oranges: (_l, c, h) => c >= 0.08 && h >= 25 && h < 75,
  yellows: (_l, c, h) => c >= 0.08 && h >= 75 && h < 120,
  greens: (_l, c, h) => c >= 0.03 && h >= 110 && h < 200,
  blues: (_l, c, h) => c >= 0.07 && h >= 200 && h < 285,
  purples: (_l, c, h) => c >= 0.08 && h >= 270 && h < 340,
  pinks: (_l, c, h) => c >= 0.07 && (h >= 325 || h < 25),
  browns: (l, c, h) => l < 0.89 && c >= 0.04 && c <= 0.14 && h >= 20 && h < 100,
  greys: (_l, c) => c <= 0.04,
}

describe('TARGET_COLORS', () => {
  it('contains at least 60 entries', () => {
    expect(TARGET_COLORS.length).toBeGreaterThanOrEqual(60)
  })

  it('uses strict uppercase hex values and exact names from color-name-list/bestof', () => {
    const bestofByName = new Map<string, string>()
    for (const entry of colornames) {
      if (!bestofByName.has(entry.name)) {
        bestofByName.set(entry.name, entry.hex.toUpperCase())
      }
    }

    const seenNames = new Set<string>()
    for (const target of TARGET_COLORS) {
      expect(isHex(target.hex), `${target.name} has invalid hex ${target.hex}`).toBe(true)
      expect(seenNames.has(target.name), `duplicate name ${target.name}`).toBe(false)
      seenNames.add(target.name)
      expect(bestofByName.get(target.name), `${target.name} hex mismatch`).toBe(target.hex)
    }
  })

  it('keeps OKLCH lightness in [0.30, 0.90] and chroma <= 0.30', () => {
    for (const target of TARGET_COLORS) {
      const ok = toOklch(target.hex)
      expect(ok.l, `${target.name} lightness ${ok.l}`).toBeGreaterThanOrEqual(0.3)
      expect(ok.l, `${target.name} lightness ${ok.l}`).toBeLessThanOrEqual(0.9)
      expect(ok.c, `${target.name} chroma ${ok.c}`).toBeLessThanOrEqual(0.3)
    }
  })

  it('keeps minimum pairwise ΔE2000 >= 8', () => {
    for (let i = 0; i < TARGET_COLORS.length; i += 1) {
      for (let j = i + 1; j < TARGET_COLORS.length; j += 1) {
        const a = TARGET_COLORS[i]!
        const b = TARGET_COLORS[j]!
        const distance = deltaE2000(a.hex, b.hex)
        expect(distance, `${a.name} vs ${b.name} = ${distance.toFixed(2)}`).toBeGreaterThanOrEqual(
          8,
        )
      }
    }
  })

  it('has at least 5 colours in every hue family', () => {
    for (const [family, matches] of Object.entries(HUE_FAMILY_RANGES)) {
      const count = TARGET_COLORS.filter((target) => {
        const ok = toOklch(target.hex)
        return matches(ok.l, ok.c, ok.h)
      }).length
      expect(count, `family ${family} has only ${count}`).toBeGreaterThanOrEqual(5)
    }
  })
})
