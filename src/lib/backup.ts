import { getSeedById } from '../data/seed'
import { type ColorHuntDB, db } from '../db/db'
import { listFavorites } from '../db/favorites-repo'
import { listCustomPalettes } from '../db/palettes-repo'
import {
  type CustomPalette,
  CustomPaletteSchema,
  type Favorite,
  FavoriteSchema,
  RepoError,
} from '../db/schema'

export const MAX_BACKUP_BYTES = 2_000_000

export interface BackupV1 {
  app: 'colorhunt'
  version: 1
  exportedAt: string
  customPalettes: CustomPalette[]
  favorites: Favorite[]
}

export interface ImportBackupResult {
  palettesImported: number
  favoritesImported: number
  favoritesSkipped: number
}

export async function createBackup(database: ColorHuntDB = db): Promise<BackupV1> {
  const [customPalettes, favorites] = await Promise.all([
    listCustomPalettes(database),
    listFavorites(database),
  ])
  return {
    app: 'colorhunt',
    version: 1,
    exportedAt: new Date().toISOString(),
    customPalettes,
    favorites,
  }
}

export function serializeBackup(backup: BackupV1): string {
  return JSON.stringify(backup, null, 2)
}

export function backupFilename(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `colorhunt-backup-${year}-${month}-${day}.json`
}

export async function importBackup(
  json: string,
  database: ColorHuntDB = db,
): Promise<ImportBackupResult> {
  const byteLength = new TextEncoder().encode(json).byteLength
  if (byteLength > MAX_BACKUP_BYTES) {
    throw new RepoError('INVALID_INPUT', 'File is larger than the 2 MB maximum.')
  }

  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    throw new RepoError('INVALID_INPUT', 'File is not valid JSON.')
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new RepoError('INVALID_INPUT', 'Backup must be a JSON object.')
  }

  const record = raw as Record<string, unknown>

  if (record.app !== 'colorhunt') {
    throw new RepoError('INVALID_INPUT', 'Expected app to be "colorhunt".')
  }

  if (record.version !== 1) {
    throw new RepoError('INVALID_INPUT', 'Unsupported backup version.')
  }

  if (!Array.isArray(record.customPalettes)) {
    throw new RepoError('INVALID_INPUT', 'Expected customPalettes to be an array.')
  }

  if (!Array.isArray(record.favorites)) {
    throw new RepoError('INVALID_INPUT', 'Expected favorites to be an array.')
  }

  const parsedPalettes: CustomPalette[] = []
  for (let i = 0; i < record.customPalettes.length; i++) {
    const parsed = CustomPaletteSchema.safeParse(record.customPalettes[i])
    if (!parsed.success) {
      const reason = parsed.error.issues[0]?.message ?? 'Invalid palette entry'
      throw new RepoError('INVALID_INPUT', `Palette ${i + 1} is invalid: ${reason}.`)
    }
    parsedPalettes.push(parsed.data)
  }

  const parsedFavorites: Favorite[] = []
  for (let i = 0; i < record.favorites.length; i++) {
    const parsed = FavoriteSchema.safeParse(record.favorites[i])
    if (!parsed.success) {
      const reason = parsed.error.issues[0]?.message ?? 'Invalid favourite entry'
      throw new RepoError('INVALID_INPUT', `Favourite ${i + 1} is invalid: ${reason}.`)
    }
    parsedFavorites.push(parsed.data)
  }

  return database.transaction('rw', database.customPalettes, database.favorites, async () => {
    const existingKeys = await database.customPalettes.toCollection().primaryKeys()
    const knownCustomIds = new Set<string>(existingKeys)
    for (const palette of parsedPalettes) {
      knownCustomIds.add(palette.id)
    }

    const validFavorites: Favorite[] = []
    let favoritesSkipped = 0
    for (const favorite of parsedFavorites) {
      if (getSeedById(favorite.paletteId) !== undefined || knownCustomIds.has(favorite.paletteId)) {
        validFavorites.push(favorite)
      } else {
        favoritesSkipped += 1
      }
    }

    if (parsedPalettes.length > 0) {
      await database.customPalettes.bulkPut(parsedPalettes)
    }
    if (validFavorites.length > 0) {
      await database.favorites.bulkPut(validFavorites)
    }

    return {
      palettesImported: parsedPalettes.length,
      favoritesImported: validFavorites.length,
      favoritesSkipped,
    }
  })
}
