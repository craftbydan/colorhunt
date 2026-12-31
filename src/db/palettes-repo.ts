import { type ColorHuntDB, db } from './db'
import {
  type CustomPalette,
  type CustomPaletteInput,
  CustomPaletteInputSchema,
  CustomPaletteSchema,
  RepoError,
} from './schema'

function parseInput(input: CustomPaletteInput) {
  const parsed = CustomPaletteInputSchema.safeParse(input)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid palette input'
    throw new RepoError('INVALID_INPUT', firstIssue)
  }
  return parsed.data
}

function warnMalformedRow(row: unknown): void {
  const id =
    typeof row === 'object' && row !== null && 'id' in row && typeof row.id === 'string'
      ? row.id
      : 'unknown'
  console.warn(`Skipped malformed custom palette row: ${id}`)
}

export async function listCustomPalettes(database: ColorHuntDB = db): Promise<CustomPalette[]> {
  const rows = await database.customPalettes.toArray()
  const result: CustomPalette[] = []
  for (const row of rows) {
    const parsed = CustomPaletteSchema.safeParse(row)
    if (parsed.success) {
      result.push(parsed.data)
    } else {
      warnMalformedRow(row)
    }
  }
  return result.sort((a, b) => b.createdAt - a.createdAt)
}

export async function getCustomPalette(
  id: string,
  database: ColorHuntDB = db,
): Promise<CustomPalette | undefined> {
  const row = await database.customPalettes.get(id)
  if (!row) {
    return undefined
  }
  const parsed = CustomPaletteSchema.safeParse(row)
  if (!parsed.success) {
    warnMalformedRow(row)
    return undefined
  }
  return parsed.data
}

export async function createCustomPalette(
  input: CustomPaletteInput,
  database: ColorHuntDB = db,
): Promise<CustomPalette> {
  const data = parseInput(input)
  const now = Date.now()
  const record: CustomPalette = {
    id: `c-${crypto.randomUUID()}`,
    name: data.name,
    colors: data.colors,
    tags: data.tags,
    createdAt: now,
    updatedAt: now,
  }
  await database.customPalettes.add(record)
  return record
}

export async function updateCustomPalette(
  id: string,
  input: CustomPaletteInput,
  database: ColorHuntDB = db,
): Promise<CustomPalette> {
  const data = parseInput(input)
  return database.transaction('rw', database.customPalettes, async () => {
    const existing = await database.customPalettes.get(id)
    if (!existing) {
      throw new RepoError('NOT_FOUND', `Palette "${id}" was not found`)
    }
    const updated: CustomPalette = {
      id: existing.id,
      name: data.name,
      colors: data.colors,
      tags: data.tags,
      createdAt: existing.createdAt,
      updatedAt: Date.now(),
    }
    await database.customPalettes.put(updated)
    return updated
  })
}

export async function deleteCustomPalette(id: string, database: ColorHuntDB = db): Promise<void> {
  await database.transaction('rw', database.customPalettes, database.favorites, async () => {
    const existing = await database.customPalettes.get(id)
    if (!existing) {
      throw new RepoError('NOT_FOUND', `Palette "${id}" was not found`)
    }
    await database.customPalettes.delete(id)
    await database.favorites.delete(id)
  })
}
