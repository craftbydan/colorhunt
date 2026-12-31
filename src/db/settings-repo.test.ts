import Dexie, { type EntityTable } from 'dexie'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDb, resetDb } from './db'
import { type CustomPalette, type Favorite, RepoError } from './schema'
import { getNickname, getSetting, NICKNAME_KEY, setNickname, setSetting } from './settings-repo'

const testDb = createDb('test-settings-repo')

describe('settings-repo', () => {
  beforeEach(async () => {
    await resetDb(testDb)
  })

  it('saves and reads a generic setting', async () => {
    expect(await getSetting('example', testDb)).toBeUndefined()
    await setSetting('example', 'value-1', testDb)
    expect(await getSetting('example', testDb)).toBe('value-1')
  })

  it('rejects empty setting keys', async () => {
    await expect(setSetting('', 'value', testDb)).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    })
  })

  it('saves, trims, and reads a nickname', async () => {
    expect(await getNickname(testDb)).toBeUndefined()
    const saved = await setNickname('  Dan  ', testDb)
    expect(saved).toBe('Dan')
    expect(await getNickname(testDb)).toBe('Dan')
  })

  it('accepts a 20-character nickname', async () => {
    const twenty = 'a'.repeat(20)
    await expect(setNickname(twenty, testDb)).resolves.toBe(twenty)
    expect(await getNickname(testDb)).toBe(twenty)
  })

  it('rejects blank and 21-character nicknames', async () => {
    await expect(setNickname('', testDb)).rejects.toBeInstanceOf(RepoError)
    await expect(setNickname('   ', testDb)).rejects.toMatchObject({ code: 'INVALID_INPUT' })
    await expect(setNickname('a'.repeat(21), testDb)).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    })
    expect(await getNickname(testDb)).toBeUndefined()
  })

  it('ignores malformed stored nickname values on read', async () => {
    await testDb.settings.put({ key: NICKNAME_KEY, value: '   ' })
    expect(await getNickname(testDb)).toBeUndefined()

    await testDb.settings.put({ key: NICKNAME_KEY, value: 'x'.repeat(25) })
    expect(await getNickname(testDb)).toBeUndefined()
  })
})

describe('Dexie v1 to v2 migration', () => {
  const migrationDbName = 'test-migration-v1-to-v2'

  afterEach(async () => {
    await Dexie.delete(migrationDbName)
  })

  it('preserves existing v1 palette and favourite rows and creates an empty settings table', async () => {
    const v1 = new Dexie(migrationDbName) as Dexie & {
      customPalettes: EntityTable<CustomPalette, 'id'>
      favorites: EntityTable<Favorite, 'paletteId'>
    }
    v1.version(1).stores({
      customPalettes: 'id, createdAt',
      favorites: 'paletteId, savedAt',
    })

    const samplePalette: CustomPalette = {
      id: 'c-12345678-1234-4123-8123-1234567890ab',
      name: 'Kept Palette',
      colors: ['#264653', '#2A9D8F', '#E9C46A', '#E76F51'],
      tags: ['warm'],
      createdAt: 1700000000000,
      updatedAt: 1700000000000,
    }
    const sampleFavorite: Favorite = {
      paletteId: samplePalette.id,
      savedAt: 1700000001000,
    }

    await v1.customPalettes.put(samplePalette)
    await v1.favorites.put(sampleFavorite)
    v1.close()

    const v2 = createDb(migrationDbName)
    try {
      await v2.open()
      expect(v2.verno).toBeGreaterThanOrEqual(2)
      expect(await v2.customPalettes.toArray()).toEqual([samplePalette])
      expect(await v2.favorites.toArray()).toEqual([sampleFavorite])
      expect(await v2.settings.toArray()).toEqual([])
    } finally {
      v2.close()
    }
  })
})
