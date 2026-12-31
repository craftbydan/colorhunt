import { converter, formatHex, toGamut } from 'culori'
import type { Hex, Palette, PaletteColors } from '../db/schema'
import { deltaE2000 } from './color'
import { normalizeHex } from './hex'

export type HarmonyMode = 'analogous' | 'complementary' | 'triadic' | 'tetradic' | 'monochrome'

export const HARMONY_MODES: readonly HarmonyMode[] = [
  'analogous',
  'complementary',
  'triadic',
  'tetradic',
  'monochrome',
]

const toOklch = converter('oklch')
const clampToRgb = toGamut('rgb', 'oklch')

function wrapHue(hue: number): number {
  const wrapped = hue % 360
  return wrapped < 0 ? wrapped + 360 : wrapped
}

function clampLightness(value: number): number {
  return Math.min(0.95, Math.max(0.12, value))
}

function oklchToHex(l: number, c: number, h: number): Hex {
  const mapped = clampToRgb({ mode: 'oklch', l, c, h: wrapHue(h) })
  const formatted = formatHex(mapped)
  const normalized = formatted ? normalizeHex(formatted) : null
  return normalized ?? '#000000'
}

export function rankByColorSimilarity(palettes: readonly Palette[], hex: Hex): Palette[] {
  return palettes
    .map((palette, index) => {
      const distance = Math.min(...palette.colors.map((color) => deltaE2000(hex, color)))
      return { palette, index, distance }
    })
    .sort((a, b) => {
      if (a.distance === b.distance) {
        return a.index - b.index
      }
      return a.distance - b.distance
    })
    .map((entry) => entry.palette)
}

/**
 * Generates a deterministic 4-colour palette from a base hex colour using OKLCH.
 * Element 0 is always the normalised base colour. Achromatic bases (undefined hue) use hue 0.
 *
 * Rules:
 * - analogous:     base, +30°, -30°, +60° around the base hue.
 * - complementary: base, +180°, lighter base variant, darker complement variant.
 * - triadic:       base, +120°, +240°, lightness-shifted +120° variant.
 * - tetradic:      base, +90°, +180°, +270° around the colour wheel.
 * - monochrome:    base, plus 3 evenly spaced lightness steps at the same hue and chroma.
 */
export function generateHarmony(base: Hex, mode: HarmonyMode): PaletteColors {
  const normalizedBase = normalizeHex(base) ?? '#000000'
  const parsed = toOklch(normalizedBase)
  const baseL = parsed?.l ?? 0
  const baseC = parsed?.c ?? 0
  const baseH = parsed?.h ?? 0

  switch (mode) {
    case 'analogous':
      return [
        normalizedBase,
        oklchToHex(baseL, baseC, baseH + 30),
        oklchToHex(baseL, baseC, baseH - 30),
        oklchToHex(baseL, baseC, baseH + 60),
      ]
    case 'complementary': {
      const altBaseL = clampLightness(baseL < 0.6 ? baseL + 0.22 : baseL - 0.22)
      const altCompL = clampLightness(baseL > 0.4 ? baseL - 0.2 : baseL + 0.2)
      return [
        normalizedBase,
        oklchToHex(baseL, baseC, baseH + 180),
        oklchToHex(altBaseL, baseC, baseH),
        oklchToHex(altCompL, baseC, baseH + 180),
      ]
    }
    case 'triadic': {
      const shiftedL = clampLightness(baseL > 0.5 ? baseL - 0.2 : baseL + 0.2)
      return [
        normalizedBase,
        oklchToHex(baseL, baseC, baseH + 120),
        oklchToHex(baseL, baseC, baseH + 240),
        oklchToHex(shiftedL, baseC, baseH + 120),
      ]
    }
    case 'tetradic':
      return [
        normalizedBase,
        oklchToHex(baseL, baseC, baseH + 90),
        oklchToHex(baseL, baseC, baseH + 180),
        oklchToHex(baseL, baseC, baseH + 270),
      ]
    case 'monochrome': {
      const step = baseL > 0.5 ? -0.18 : 0.18
      return [
        normalizedBase,
        oklchToHex(clampLightness(baseL + step), baseC, baseH),
        oklchToHex(clampLightness(baseL + step * 2), baseC, baseH),
        oklchToHex(clampLightness(baseL + step * 3), baseC, baseH),
      ]
    }
  }
}
