import { z } from 'zod'
import { type SeedPalette, SeedPaletteSchema } from '../db/schema'
import rawSeedPalettes from './seed-palettes.json'

const SeedPalettesArraySchema = z.array(SeedPaletteSchema)

export const SEED_PALETTES: SeedPalette[] = SeedPalettesArraySchema.parse(rawSeedPalettes)

const SEED_BY_ID = new Map<string, SeedPalette>(
  SEED_PALETTES.map((palette) => [palette.id, palette]),
)

export function getSeedById(id: string): SeedPalette | undefined {
  return SEED_BY_ID.get(id)
}
