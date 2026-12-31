import Dexie from 'dexie'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createDb, resetDb, type RoundRecord } from './db'
import { bestForTarget, listRounds, personalBest, saveRound } from './rounds-repo'
import { RepoError } from './schema'
import { getNickname } from './settings-repo'

function makeRound(overrides: Partial<RoundRecord> = {}): RoundRecord {
  return {
    id: `r-${crypto.randomUUID()}`,
    mode: 'solo',
    targetHex: '#3B82F6',
    targetName: 'Blue',
    foundHex: '#3A80F0',
    foundName: 'Azure',
    deltaE: 1.5,
    score: 94,
    verdict: 'Very close',
    attempts: 2,
    playedAt: Date.now(),
    ...overrides,
  }
}

describe('rounds-repo', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('saves and lists rounds newest first with optional mode filter', async () => {
    const older = makeRound({ mode: 'solo', playedAt: 1000, score: 70 })
    const newer = makeRound({ mode: 'solo', playedAt: 2000, score: 90 })
    const daily = makeRound({ mode: 'daily', playedAt: 3000, score: 85, dailyKey: '2026-01-01' })

    await saveRound(older)
    await saveRound(newer)
    await saveRound(daily)

    const all = await listRounds()
    expect(all.map((r) => r.id)).toEqual([daily.id, newer.id, older.id])

    const soloOnly = await listRounds({ mode: 'solo' })
    expect(soloOnly.map((r) => r.id)).toEqual([newer.id, older.id])
  })

  it('computes personalBest and bestForTarget', async () => {
    await saveRound(makeRound({ mode: 'solo', targetHex: '#FF0000', score: 62, playedAt: 1000 }))
    const bestSolo = await saveRound(
      makeRound({ mode: 'solo', targetHex: '#FF0000', score: 88, playedAt: 2000 }),
    )
    const bestOverall = await saveRound(
      makeRound({ mode: 'daily', targetHex: '#00FF00', score: 96, playedAt: 3000 }),
    )

    expect((await personalBest())?.id).toBe(bestOverall.id)
    expect((await personalBest('solo'))?.id).toBe(bestSolo.id)
    expect((await bestForTarget('#FF0000'))?.id).toBe(bestSolo.id)
    expect(await bestForTarget('#123456')).toBeUndefined()
  })

  it('rejects invalid round records with RepoError(INVALID_INPUT)', async () => {
    const invalid = makeRound({ score: 101 })
    await expect(saveRound(invalid)).rejects.toThrow(RepoError)
    await expect(saveRound(invalid)).rejects.toMatchObject({ code: 'INVALID_INPUT' })
  })

  it('skips malformed rows on read and logs only the row id', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const db = createDb(`rounds-malformed-${crypto.randomUUID()}`)
      const valid = makeRound({ score: 80 })
      await saveRound(valid, db)

      const badId = `r-${crypto.randomUUID()}`
      await db.rounds.put({
        id: badId,
        mode: 'solo',
        targetHex: '#000000',
        targetName: 'SECRET-NAME',
        foundHex: '#FFFFFF',
        foundName: 'White',
        deltaE: 100,
        score: 999,
        verdict: 'Way off',
        attempts: 1,
        playedAt: Date.now(),
      } as unknown as RoundRecord)

      const result = await listRounds(undefined, db)
      expect(result.map((r) => r.id)).toEqual([valid.id])
      expect(warnSpy).toHaveBeenCalledTimes(1)
      expect(warnSpy.mock.calls[0]?.[0]).toContain(badId)
      expect(warnSpy.mock.calls[0]?.[0]).not.toContain('SECRET-NAME')
      await db.delete()
    } finally {
      warnSpy.mockRestore()
    }
  })

  it('migrates from version 2 to version 3 preserving settings rows', async () => {
    const dbName = `rounds-migration-${crypto.randomUUID()}`

    const v2 = new Dexie(dbName)
    v2.version(1).stores({
      customPalettes: 'id, createdAt',
      favorites: 'paletteId, savedAt',
    })
    v2.version(2).stores({
      customPalettes: 'id, createdAt',
      favorites: 'paletteId, savedAt',
      settings: 'key',
    })
    await v2.open()
    await v2.table('settings').put({ key: 'nickname', value: 'Dan' })
    v2.close()

    const v3 = createDb(dbName)
    await v3.open()
    expect(await getNickname(v3)).toBe('Dan')

    const round = makeRound()
    await saveRound(round, v3)
    expect((await listRounds(undefined, v3)).map((r) => r.id)).toEqual([round.id])
    await v3.delete()
  })
})
