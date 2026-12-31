import { describe, expect, it } from 'vitest'
import type { Hex, Palette } from '../db/schema'
import { generateHarmony, HARMONY_MODES, rankByColorSimilarity } from './color-ops'

function makePalette(id: string, colors: [Hex, Hex, Hex, Hex]): Palette {
  return { id, colors, tags: ['vivid'], source: 'seed' }
}

describe('rankByColorSimilarity', () => {
  it('places the closest colour match first', () => {
    const blue = makePalette('s-001', ['#0000FF', '#112233', '#223344', '#334455'])
    const green = makePalette('s-002', ['#00FF00', '#112233', '#223344', '#334455'])
    const red = makePalette('s-003', ['#112233', '#FF0000', '#223344', '#334455'])

    const ranked = rankByColorSimilarity([blue, green, red], '#FE0101')
    expect(ranked[0]?.id).toBe('s-003')
  })

  it('keeps input order when distances are equal', () => {
    const first = makePalette('s-001', ['#FF0000', '#000000', '#000000', '#000000'])
    const second = makePalette('s-002', ['#000000', '#FF0000', '#000000', '#000000'])
    const third = makePalette('s-003', ['#000000', '#000000', '#FF0000', '#000000'])

    const ranked = rankByColorSimilarity([first, second, third], '#FF0000')
    expect(ranked.map((p) => p.id)).toEqual(['s-001', 's-002', 's-003'])
  })
})

describe('generateHarmony', () => {
  const bases: Hex[] = ['#3366CC', '#000000', '#FFFFFF', '#808080']

  for (const mode of HARMONY_MODES) {
    for (const base of bases) {
      it(`produces 4 deterministic valid hex values for ${mode} with base ${base}`, () => {
        const first = generateHarmony(base, mode)
        const second = generateHarmony(base, mode)

        expect(first).toHaveLength(4)
        expect(first[0]).toBe(base)
        for (const hex of first) {
          expect(hex).toMatch(/^#[0-9A-F]{6}$/)
        }
        expect(second).toEqual(first)
      })
    }
  }

  it('produces 4 distinct colours for #3366CC in triadic mode', () => {
    const result = generateHarmony('#3366CC', 'triadic')
    expect(new Set(result).size).toBe(4)
  })
})
