import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../db/db'
import { addFavorite, listFavorites } from '../db/favorites-repo'
import { createCustomPalette, listCustomPalettes } from '../db/palettes-repo'
import { RepoError } from '../db/schema'
import {
  backupFilename,
  createBackup,
  importBackup,
  MAX_BACKUP_BYTES,
  serializeBackup,
} from './backup'

async function expectInvalidInput(json: string) {
  let caught: unknown
  try {
    await importBackup(json)
  } catch (error) {
    caught = error
  }
  expect(caught).toBeInstanceOf(RepoError)
  const repoError = caught as RepoError
  expect(repoError.code).toBe('INVALID_INPUT')
  expect(repoError.message.length).toBeGreaterThan(0)
}

describe('backup', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('round-trips custom palettes and favourites identically', async () => {
    const p1 = await createCustomPalette({
      name: 'Sunset',
      colors: ['#112233', '#445566', '#778899', '#AABBCC'],
      tags: ['sunset', 'warm'],
    })
    const p2 = await createCustomPalette({
      name: 'Ocean',
      colors: ['#001122', '#113344', '#225566', '#337788'],
      tags: ['ocean'],
    })
    await addFavorite('s-001')
    await addFavorite(p1.id)

    const beforePalettes = await listCustomPalettes()
    const beforeFavorites = await listFavorites()

    const backup = await createBackup()
    const json = serializeBackup(backup)

    await resetDb()
    expect(await listCustomPalettes()).toHaveLength(0)
    expect(await listFavorites()).toHaveLength(0)

    const result = await importBackup(json)
    expect(result).toEqual({
      palettesImported: 2,
      favoritesImported: 2,
      favoritesSkipped: 0,
    })

    expect(await listCustomPalettes()).toEqual(beforePalettes)
    expect(await listFavorites()).toEqual(beforeFavorites)
    expect(p2.id).toMatch(/^c-/)
  })

  it('formats backup filename using local date', () => {
    expect(backupFilename(new Date(2026, 0, 5))).toBe('colorhunt-backup-2026-01-05.json')
  })

  it('skips orphaned favourites and counts them in favoritesSkipped', async () => {
    const json = serializeBackup({
      app: 'colorhunt',
      version: 1,
      exportedAt: new Date(2026, 0, 5).toISOString(),
      customPalettes: [],
      favorites: [
        { paletteId: 's-001', savedAt: 1000 },
        { paletteId: 's-999', savedAt: 2000 },
      ],
    })

    const result = await importBackup(json)
    expect(result).toEqual({
      palettesImported: 0,
      favoritesImported: 1,
      favoritesSkipped: 1,
    })
    expect((await listFavorites()).map((f) => f.paletteId)).toEqual(['s-001'])
  })

  it('rejects non-JSON text and leaves DB unchanged', async () => {
    await createCustomPalette({
      name: 'Keep',
      colors: ['#111111', '#222222', '#333333', '#444444'],
      tags: [],
    })

    await expectInvalidInput('not json at all')
    expect(await listCustomPalettes()).toHaveLength(1)
  })

  it('rejects wrong app field and leaves DB unchanged', async () => {
    await expectInvalidInput(JSON.stringify({ app: 'other' }))
    expect(await listCustomPalettes()).toHaveLength(0)
  })

  it('rejects unsupported backup version and leaves DB unchanged', async () => {
    await expectInvalidInput(
      JSON.stringify({
        app: 'colorhunt',
        version: 2,
        exportedAt: new Date().toISOString(),
        customPalettes: [],
        favorites: [],
      }),
    )
    expect(await listCustomPalettes()).toHaveLength(0)
  })

  it('rejects a palette with only 3 colours and leaves DB unchanged', async () => {
    await expectInvalidInput(
      JSON.stringify({
        app: 'colorhunt',
        version: 1,
        exportedAt: new Date().toISOString(),
        customPalettes: [
          {
            id: 'c-11111111-1111-4111-8111-111111111111',
            name: 'Bad',
            colors: ['#112233', '#445566', '#778899'],
            tags: [],
            createdAt: 1,
            updatedAt: 1,
          },
        ],
        favorites: [],
      }),
    )
    expect(await listCustomPalettes()).toHaveLength(0)
  })

  it('rejects backups larger than MAX_BACKUP_BYTES', async () => {
    const oversized = ' '.repeat(MAX_BACKUP_BYTES + 1)
    await expectInvalidInput(oversized)
    expect(await listCustomPalettes()).toHaveLength(0)
  })

  it('writes nothing when one of three palettes is invalid', async () => {
    await expectInvalidInput(
      JSON.stringify({
        app: 'colorhunt',
        version: 1,
        exportedAt: new Date().toISOString(),
        customPalettes: [
          {
            id: 'c-11111111-1111-4111-8111-111111111111',
            name: 'Good 1',
            colors: ['#112233', '#445566', '#778899', '#AABBCC'],
            tags: [],
            createdAt: 1,
            updatedAt: 1,
          },
          {
            id: 'c-22222222-2222-4222-8222-222222222222',
            name: 'Invalid',
            colors: ['#112233', '#445566', '#778899'],
            tags: [],
            createdAt: 2,
            updatedAt: 2,
          },
          {
            id: 'c-33333333-3333-4333-8333-333333333333',
            name: 'Good 3',
            colors: ['#112233', '#445566', '#778899', '#AABBCC'],
            tags: [],
            createdAt: 3,
            updatedAt: 3,
          },
        ],
        favorites: [],
      }),
    )
    expect(await listCustomPalettes()).toHaveLength(0)
  })
})
