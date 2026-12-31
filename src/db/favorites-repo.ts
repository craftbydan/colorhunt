import { getSeedById } from '../data/seed'
import { type ColorHuntDB, db } from './db'
import { type Favorite, FavoriteSchema, RepoError } from './schema'

async function paletteExists(paletteId: string, database: ColorHuntDB): Promise<boolean> {
  if (getSeedById(paletteId) !== undefined) {
    return true
  }
  const custom = await database.customPalettes.get(paletteId)
  return custom !== undefined
}

export async function listFavorites(database: ColorHuntDB = db): Promise<Favorite[]> {
  const rows = await database.favorites.orderBy('savedAt').reverse().toArray()
  const result: Favorite[] = []
  for (const row of rows) {
    const parsed = FavoriteSchema.safeParse(row)
    if (!parsed.success) {
      continue
    }
    if (await paletteExists(parsed.data.paletteId, database)) {
      result.push(parsed.data)
    }
  }
  return result
}

export async function addFavorite(
  paletteId: string,
  database: ColorHuntDB = db,
): Promise<Favorite> {
  return database.transaction('rw', database.customPalettes, database.favorites, async () => {
    const exists = await paletteExists(paletteId, database)
    if (!exists) {
      throw new RepoError('NOT_FOUND', `Palette "${paletteId}" was not found`)
    }
    const existing = await database.favorites.get(paletteId)
    if (existing) {
      const parsed = FavoriteSchema.safeParse(existing)
      if (parsed.success) {
        return parsed.data
      }
    }
    const record: Favorite = {
      paletteId,
      savedAt: Date.now(),
    }
    await database.favorites.put(record)
    return record
  })
}

export async function removeFavorite(paletteId: string, database: ColorHuntDB = db): Promise<void> {
  await database.favorites.delete(paletteId)
}

export async function toggleFavorite(
  paletteId: string,
  database: ColorHuntDB = db,
): Promise<boolean> {
  return database.transaction('rw', database.customPalettes, database.favorites, async () => {
    const existing = await database.favorites.get(paletteId)
    if (existing) {
      await database.favorites.delete(paletteId)
      return false
    }
    const exists = await paletteExists(paletteId, database)
    if (!exists) {
      throw new RepoError('NOT_FOUND', `Palette "${paletteId}" was not found`)
    }
    await database.favorites.put({
      paletteId,
      savedAt: Date.now(),
    })
    return true
  })
}
