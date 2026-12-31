import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDb, resetDb } from './db'
import { addFavorite, listFavorites, removeFavorite, toggleFavorite } from './favorites-repo'
import { createCustomPalette } from './palettes-repo'
import { type Favorite, RepoError } from './schema'

const testDb = createDb('test-favorites-repo')

describe('favorites-repo', () => {
  beforeEach(async () => {
    await resetDb(testDb)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('toggles a seed palette favourite on and off', async () => {
    expect(await toggleFavorite('s-001', testDb)).toBe(true)
    expect(await listFavorites(testDb)).toHaveLength(1)

    expect(await toggleFavorite('s-001', testDb)).toBe(false)
    expect(await listFavorites(testDb)).toEqual([])
  })

  it('is idempotent when adding the same favourite twice', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1000)
    const first = await addFavorite('s-001', testDb)

    vi.setSystemTime(5000)
    const second = await addFavorite('s-001', testDb)

    expect(second).toEqual(first)
    expect(second.savedAt).toBe(1000)
    expect(await listFavorites(testDb)).toEqual([first])
  })

  it('lists favourites newest savedAt first and allows removing', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1000)
    await addFavorite('s-001', testDb)
    vi.setSystemTime(2000)
    const custom = await createCustomPalette(
      {
        name: 'Mine',
        colors: ['#112233', '#445566', '#778899', '#AABBCC'],
        tags: ['cool'],
      },
      testDb,
    )
    await addFavorite(custom.id, testDb)

    const list = await listFavorites(testDb)
    expect(list.map((f) => f.paletteId)).toEqual([custom.id, 's-001'])

    await removeFavorite(custom.id, testDb)
    expect((await listFavorites(testDb)).map((f) => f.paletteId)).toEqual(['s-001'])
  })

  it('throws NOT_FOUND when adding or toggling an unknown palette id', async () => {
    await expect(addFavorite('s-999', testDb)).rejects.toSatisfy(
      (err: unknown) => err instanceof RepoError && err.code === 'NOT_FOUND',
    )
    await expect(addFavorite('c-nope', testDb)).rejects.toMatchObject({
      name: 'RepoError',
      code: 'NOT_FOUND',
    })
    await expect(toggleFavorite('s-999', testDb)).rejects.toMatchObject({
      name: 'RepoError',
      code: 'NOT_FOUND',
    })

    expect(await listFavorites(testDb)).toEqual([])
  })

  it('ignores orphaned and malformed rows on read', async () => {
    await addFavorite('s-001', testDb)
    await testDb.favorites.put({ paletteId: 's-999', savedAt: 99999 })
    await testDb.favorites.put({ paletteId: '', savedAt: Number.NaN } as Favorite)

    const list = await listFavorites(testDb)
    expect(list.map((f) => f.paletteId)).toEqual(['s-001'])
  })
})
