import { isTag, type Tag } from '../data/tags'
import type { CustomPalette, Favorite, Palette, SeedPalette } from '../db/schema'
import { lightness } from './color'

export type Sort = 'featured' | 'lightest' | 'darkest'

export interface BrowseParams {
  tag: Tag | null
  sort: Sort
}

export function seedToPalette(seed: SeedPalette): Palette {
  return {
    id: seed.id,
    colors: seed.colors,
    tags: seed.tags,
    source: 'seed',
  }
}

export function customToPalette(custom: CustomPalette): Palette {
  return {
    id: custom.id,
    name: custom.name,
    colors: custom.colors,
    tags: custom.tags,
    source: 'custom',
  }
}

function isSort(value: string | null): value is Sort {
  return value === 'featured' || value === 'lightest' || value === 'darkest'
}

export function parseBrowseParams(params: URLSearchParams): BrowseParams {
  const rawTag = params.get('tag')
  const rawSort = params.get('sort')
  return {
    tag: isTag(rawTag) ? rawTag : null,
    sort: isSort(rawSort) ? rawSort : 'featured',
  }
}

function meanLightness(palette: Palette): number {
  const [c1, c2, c3, c4] = palette.colors
  return (lightness(c1) + lightness(c2) + lightness(c3) + lightness(c4)) / 4
}

export function filterPalettes(palettes: readonly Palette[], params: BrowseParams): Palette[] {
  const filtered =
    params.tag === null
      ? [...palettes]
      : palettes.filter((palette) => palette.tags.includes(params.tag as Tag))

  if (params.sort === 'featured') {
    return filtered
  }

  const direction = params.sort === 'lightest' ? -1 : 1
  return filtered
    .map((palette, index) => ({
      palette,
      index,
      score: meanLightness(palette),
    }))
    .sort((a, b) => {
      if (a.score === b.score) {
        return a.index - b.index
      }
      return (a.score - b.score) * direction
    })
    .map((entry) => entry.palette)
}

export function resolveFavorites(
  favorites: readonly Favorite[],
  seeds: readonly SeedPalette[],
  customs: readonly CustomPalette[],
): Palette[] {
  const byId = new Map<string, Palette>()
  for (const seed of seeds) {
    byId.set(seed.id, seedToPalette(seed))
  }
  for (const custom of customs) {
    byId.set(custom.id, customToPalette(custom))
  }

  const resolved: Palette[] = []
  for (const favorite of favorites) {
    const palette = byId.get(favorite.paletteId)
    if (palette !== undefined) {
      resolved.push(palette)
    }
  }
  return resolved
}
