import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDb, resetDb } from './db'
import { addFavorite, listFavorites } from './favorites-repo'
import {
  createCustomPalette,
  deleteCustomPalette,
  getCustomPalette,
  listCustomPalettes,
  updateCustomPalette,
} from './palettes-repo'
import { type CustomPalette, type CustomPaletteInput, MAX_NAME_LENGTH, RepoError } from './schema'

const testDb = createDb('test-palettes-repo')

const VALID_INPUT: CustomPaletteInput = {
  name: '  Coastal Morning  ',
  colors: ['#112233', '445566', '#abc', ' #def '],
  tags: ['ocean', 'cool'],
}

describe('palettes-repo', () => {
  beforeEach(async () => {
    await resetDb(testDb)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates a custom palette with normalised colours, uuid id, and matching timestamps', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'))

    const created = await createCustomPalette(VALID_INPUT, testDb)

    expect(created.id).toMatch(/^c-[0-9a-f-]{36}$/)
    expect(created.name).toBe('Coastal Morning')
    expect(created.colors).toEqual(['#112233', '#445566', '#AABBCC', '#DDEEFF'])
    expect(created.tags).toEqual(['ocean', 'cool'])
    expect(created.createdAt).toBe(created.updatedAt)

    const fetched = await getCustomPalette(created.id, testDb)
    expect(fetched).toEqual(created)
  })

  it('lists custom palettes newest createdAt first', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1000)
    const first = await createCustomPalette({ ...VALID_INPUT, name: 'First' }, testDb)
    vi.setSystemTime(2000)
    const second = await createCustomPalette({ ...VALID_INPUT, name: 'Second' }, testDb)

    const list = await listCustomPalettes(testDb)
    expect(list.map((p) => p.id)).toEqual([second.id, first.id])
  })

  it('rejects invalid inputs with INVALID_INPUT and leaves the table empty', async () => {
    const invalidInputs: CustomPaletteInput[] = [
      { ...VALID_INPUT, name: '   ' },
      { ...VALID_INPUT, name: 'x'.repeat(MAX_NAME_LENGTH + 1) },
      {
        ...VALID_INPUT,
        colors: ['#111111', '#222222', '#333333'] as unknown as [string, string, string, string],
      },
      { ...VALID_INPUT, colors: ['#12G', '#222222', '#333333', '#444444'] },
      { ...VALID_INPUT, tags: ['warm', 'cool', 'dark', 'light'] },
    ]

    for (const input of invalidInputs) {
      await expect(createCustomPalette(input, testDb)).rejects.toMatchObject({
        name: 'RepoError',
        code: 'INVALID_INPUT',
      })
    }

    expect(await listCustomPalettes(testDb)).toEqual([])
  })

  it('updates an existing palette keeping createdAt and bumping updatedAt', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(1000)
    const created = await createCustomPalette(VALID_INPUT, testDb)

    vi.setSystemTime(5000)
    const updated = await updateCustomPalette(
      created.id,
      {
        name: 'Evening Tide',
        colors: ['#001122', '#334455', '#667788', '#99AABB'],
        tags: ['ocean', 'dark'],
      },
      testDb,
    )

    expect(updated.id).toBe(created.id)
    expect(updated.name).toBe('Evening Tide')
    expect(updated.createdAt).toBe(1000)
    expect(updated.updatedAt).toBe(5000)
  })

  it('throws NOT_FOUND when updating a missing palette', async () => {
    await expect(updateCustomPalette('c-missing', VALID_INPUT, testDb)).rejects.toSatisfy(
      (err: unknown) => err instanceof RepoError && err.code === 'NOT_FOUND',
    )
  })

  it('deletes a custom palette and its favourite in one transaction', async () => {
    const created = await createCustomPalette(VALID_INPUT, testDb)
    await addFavorite(created.id, testDb)
    expect(await listFavorites(testDb)).toHaveLength(1)

    await deleteCustomPalette(created.id, testDb)

    expect(await getCustomPalette(created.id, testDb)).toBeUndefined()
    expect(await listFavorites(testDb)).toEqual([])
  })

  it('throws NOT_FOUND when deleting a missing palette', async () => {
    await expect(deleteCustomPalette('c-missing', testDb)).rejects.toMatchObject({
      name: 'RepoError',
      code: 'NOT_FOUND',
    })
  })

  it('skips malformed rows on read, warns once with row id only, and returns undefined for get', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const first = await createCustomPalette({ ...VALID_INPUT, name: 'Valid One' }, testDb)
    const second = await createCustomPalette({ ...VALID_INPUT, name: 'Valid Two' }, testDb)
    await testDb.customPalettes.put({
      id: 'c-bad',
      name: '',
      colors: ['x'],
    } as unknown as CustomPalette)

    const list = await listCustomPalettes(testDb)
    expect(list.map((p) => p.id)).toEqual([second.id, first.id])
    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0]?.[0]).toContain('c-bad')
    expect(warnSpy.mock.calls[0]?.[0]).not.toContain('colors')

    expect(await getCustomPalette('c-bad', testDb)).toBeUndefined()
  })
})
