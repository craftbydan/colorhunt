import { describe, expect, it } from 'vitest'
import type { CustomPalette, Favorite, Palette, SeedPalette } from '../db/schema'
import {
  customToPalette,
  filterPalettes,
  parseBrowseParams,
  resolveFavorites,
  seedToPalette,
} from './palette-filter'

const darkPalette: Palette = {
  id: 's-001',
  colors: ['#000000', '#111111', '#222222', '#333333'],
  tags: ['dark'],
  source: 'seed',
}

const midPalette: Palette = {
  id: 's-002',
  colors: ['#777777', '#888888', '#777777', '#888888'],
  tags: ['muted', 'pastel'],
  source: 'seed',
}

const lightPalette: Palette = {
  id: 's-003',
  colors: ['#FFFFFF', '#EEEEEE', '#DDDDDD', '#CCCCCC'],
  tags: ['light', 'pastel'],
  source: 'seed',
}

describe('palette-filter', () => {
  it('converts seed and custom palettes to Palette view type', () => {
    const seed: SeedPalette = {
      id: 's-001',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: ['ocean'],
    }
    const custom: CustomPalette = {
      id: 'c-12345678-1234-1234-1234-123456789012',
      name: 'Dusk',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: ['sunset'],
      createdAt: 1,
      updatedAt: 2,
    }

    expect(seedToPalette(seed)).toEqual({
      id: 's-001',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: ['ocean'],
      source: 'seed',
    })
    expect(customToPalette(custom)).toEqual({
      id: 'c-12345678-1234-1234-1234-123456789012',
      name: 'Dusk',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: ['sunset'],
      source: 'custom',
    })
  })

  it('parses valid browse params and falls back for unknown values', () => {
    expect(parseBrowseParams(new URLSearchParams('tag=pastel&sort=lightest'))).toEqual({
      tag: 'pastel',
      sort: 'lightest',
    })
    expect(parseBrowseParams(new URLSearchParams('tag=bogus&sort=nope'))).toEqual({
      tag: null,
      sort: 'featured',
    })
    expect(parseBrowseParams(new URLSearchParams())).toEqual({
      tag: null,
      sort: 'featured',
    })
  })

  it('filters by tag and keeps featured order', () => {
    const result = filterPalettes([darkPalette, midPalette, lightPalette], {
      tag: 'pastel',
      sort: 'featured',
    })

    expect(result.map((p) => p.id)).toEqual(['s-002', 's-003'])
  })

  it('sorts lightest first and darkest first with stable tie-breaking', () => {
    const tieA: Palette = {
      id: 's-010',
      colors: ['#808080', '#808080', '#808080', '#808080'],
      tags: ['muted'],
      source: 'seed',
    }
    const tieB: Palette = {
      id: 's-011',
      colors: ['#808080', '#808080', '#808080', '#808080'],
      tags: ['muted'],
      source: 'seed',
    }

    const lightest = filterPalettes([darkPalette, tieA, lightPalette, tieB], {
      tag: null,
      sort: 'lightest',
    })
    expect(lightest.map((p) => p.id)).toEqual(['s-003', 's-010', 's-011', 's-001'])

    const darkest = filterPalettes([lightPalette, tieA, darkPalette, tieB], {
      tag: null,
      sort: 'darkest',
    })
    expect(darkest.map((p) => p.id)).toEqual(['s-001', 's-010', 's-011', 's-003'])
  })

  it('resolves favourites in order and silently drops missing ids', () => {
    const seeds: SeedPalette[] = [
      {
        id: 's-001',
        colors: ['#111111', '#222222', '#333333', '#444444'],
        tags: ['dark'],
      },
    ]
    const customs: CustomPalette[] = [
      {
        id: 'c-12345678-1234-1234-1234-123456789012',
        name: 'Custom One',
        colors: ['#AABBCC', '#CCDDEE', '#112233', '#445566'],
        tags: ['ocean'],
        createdAt: 1,
        updatedAt: 1,
      },
    ]
    const favorites: Favorite[] = [
      { paletteId: 'c-12345678-1234-1234-1234-123456789012', savedAt: 3 },
      { paletteId: 's-missing', savedAt: 2 },
      { paletteId: 's-001', savedAt: 1 },
    ]

    const resolved = resolveFavorites(favorites, seeds, customs)
    expect(resolved.map((p) => p.id)).toEqual(['c-12345678-1234-1234-1234-123456789012', 's-001'])
  })
})
