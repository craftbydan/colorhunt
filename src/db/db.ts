import Dexie, { type EntityTable } from 'dexie'
import type { CustomPalette, Favorite, Setting } from './schema'

export class ColorHuntDB extends Dexie {
  customPalettes!: EntityTable<CustomPalette, 'id'>
  favorites!: EntityTable<Favorite, 'paletteId'>
  settings!: EntityTable<Setting, 'key'>

  constructor(name = 'colorhunt') {
    super(name)
    this.version(1).stores({
      customPalettes: 'id, createdAt',
      favorites: 'paletteId, savedAt',
    })
    this.version(2)
      .stores({
        customPalettes: 'id, createdAt',
        favorites: 'paletteId, savedAt',
        settings: 'key',
      })
      .upgrade(() => {
        // v2 adds the settings table; existing v1 rows stay unchanged.
      })
  }
}

export function createDb(name = 'colorhunt'): ColorHuntDB {
  return new ColorHuntDB(name)
}

export const db = createDb()

export async function resetDb(database: ColorHuntDB = db): Promise<void> {
  await database.transaction(
    'rw',
    database.customPalettes,
    database.favorites,
    database.settings,
    async () => {
      await database.customPalettes.clear()
      await database.favorites.clear()
      await database.settings.clear()
    },
  )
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
