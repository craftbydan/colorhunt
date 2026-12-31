import Dexie, { type EntityTable } from 'dexie'
import type { Hex } from '../lib/hex'
import type { Verdict } from '../lib/scoring'
import type { CustomPalette, Favorite, Setting } from './schema'

export type RoundMode = 'solo' | 'daily' | 'friends'

export interface RoundRecord {
  id: `r-${string}`
  mode: RoundMode
  targetHex: Hex
  targetName: string
  foundHex: Hex
  foundName: string
  deltaE: number
  score: number
  verdict: Verdict
  attempts: number
  playedAt: number
  dailyKey?: string
  thumbnail?: Blob
}

export class ColorHuntDB extends Dexie {
  customPalettes!: EntityTable<CustomPalette, 'id'>
  favorites!: EntityTable<Favorite, 'paletteId'>
  settings!: EntityTable<Setting, 'key'>
  rounds!: EntityTable<RoundRecord, 'id'>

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
    this.version(3)
      .stores({
        customPalettes: 'id, createdAt',
        favorites: 'paletteId, savedAt',
        settings: 'key',
        rounds: 'id, playedAt, mode, [mode+targetHex]',
      })
      .upgrade(() => {
        // v3 adds the rounds table; existing v1/v2 rows stay unchanged.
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
    database.rounds,
    async () => {
      await database.customPalettes.clear()
      await database.favorites.clear()
      await database.settings.clear()
      await database.rounds.clear()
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
