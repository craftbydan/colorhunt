import Dexie, { type EntityTable } from 'dexie'
import type { CustomPalette, Favorite } from './schema'

export class ColorHuntDB extends Dexie {
  customPalettes!: EntityTable<CustomPalette, 'id'>
  favorites!: EntityTable<Favorite, 'paletteId'>

  constructor(name = 'colorhunt') {
    super(name)
    this.version(1).stores({
      customPalettes: 'id, createdAt',
      favorites: 'paletteId, savedAt',
    })
  }
}

export function createDb(name = 'colorhunt'): ColorHuntDB {
  return new ColorHuntDB(name)
}

export const db = createDb()

export async function resetDb(database: ColorHuntDB = db): Promise<void> {
  await database.transaction('rw', database.customPalettes, database.favorites, async () => {
    await database.customPalettes.clear()
    await database.favorites.clear()
  })
}

export type StorageCheckResult = { ok: true } | { ok: false; reason: string }

export async function checkStorage(database: ColorHuntDB = db): Promise<StorageCheckResult> {
  try {
    await database.open()
    return { ok: true }
  } catch (error) {
    const reason =
      error instanceof Error && error.message.trim().length > 0
        ? error.message
        : 'IndexedDB could not be opened.'
    return { ok: false, reason }
  }
}
