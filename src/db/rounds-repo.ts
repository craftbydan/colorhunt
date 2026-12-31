import { z } from 'zod'
import type { Hex } from '../lib/hex'
import { MAX_ATTEMPTS } from '../lib/scoring'
import { type ColorHuntDB, db, type RoundMode, type RoundRecord } from './db'
import { HexSchema, RepoError } from './schema'

export const VerdictSchema = z.enum([
  'Perfect match',
  'Very close',
  'Close',
  'Not quite',
  'Way off',
])

export const RoundModeSchema = z.enum(['solo', 'daily', 'friends'])

export const RoundRecordSchema = z.object({
  id: z.string().regex(/^r-[0-9a-f-]{36}$/) as z.ZodType<`r-${string}`>,
  mode: RoundModeSchema,
  targetHex: HexSchema,
  targetName: z.string().trim().min(1),
  foundHex: HexSchema,
  foundName: z.string().trim().min(1),
  deltaE: z.number().finite().min(0),
  score: z.number().int().min(0).max(100),
  verdict: VerdictSchema,
  attempts: z.number().int().min(0).max(MAX_ATTEMPTS),
  playedAt: z.number().finite(),
  dailyKey: z.string().min(1).optional(),
  thumbnail: z.instanceof(Blob).optional(),
})

export interface ListRoundsFilter {
  mode?: RoundMode
  targetHex?: Hex
}

function getRowId(raw: unknown): string {
  if (typeof raw === 'object' && raw !== null && 'id' in raw) {
    const id = (raw as { id?: unknown }).id
    if (typeof id === 'string' && id.length > 0) {
      return id
    }
  }
  return 'unknown'
}

function parseRoundRow(raw: unknown): RoundRecord | undefined {
  const parsed = RoundRecordSchema.safeParse(raw)
  if (!parsed.success) {
    console.warn(`Skipping malformed round record (${getRowId(raw)})`)
    return undefined
  }
  return parsed.data
}

export async function saveRound(
  record: RoundRecord,
  database: ColorHuntDB = db,
): Promise<RoundRecord> {
  const parsed = RoundRecordSchema.safeParse(record)
  if (!parsed.success) {
    throw new RepoError('INVALID_INPUT', 'Invalid round record.')
  }
  await database.rounds.put(parsed.data)
  return parsed.data
}

export async function listRounds(
  filter?: ListRoundsFilter,
  database: ColorHuntDB = db,
): Promise<RoundRecord[]> {
  let rawRows: unknown[]
  if (filter?.mode && filter.targetHex) {
    rawRows = await database.rounds
      .where('[mode+targetHex]')
      .equals([filter.mode, filter.targetHex])
      .toArray()
  } else if (filter?.mode) {
    rawRows = await database.rounds.where('mode').equals(filter.mode).toArray()
  } else {
    rawRows = await database.rounds.toArray()
  }

  const rounds: RoundRecord[] = []
  for (const row of rawRows) {
    const parsed = parseRoundRow(row)
    if (!parsed) {
      continue
    }
    if (filter?.targetHex && parsed.targetHex !== filter.targetHex) {
      continue
    }
    rounds.push(parsed)
  }

  rounds.sort((a, b) => b.playedAt - a.playedAt)
  return rounds
}

export async function personalBest(
  mode?: RoundMode,
  database: ColorHuntDB = db,
): Promise<RoundRecord | undefined> {
  const rounds = await listRounds(mode ? { mode } : undefined, database)
  let best: RoundRecord | undefined
  for (const round of rounds) {
    if (best === undefined || round.score > best.score) {
      best = round
    }
  }
  return best
}

export async function bestForTarget(
  targetHex: Hex,
  database: ColorHuntDB = db,
): Promise<RoundRecord | undefined> {
  const rounds = await listRounds({ targetHex }, database)
  let best: RoundRecord | undefined
  for (const round of rounds) {
    if (best === undefined || round.score > best.score) {
      best = round
    }
  }
  return best
}

export async function getDailyRound(
  dailyKey: string,
  database: ColorHuntDB = db,
): Promise<RoundRecord | undefined> {
  const rounds = await listRounds({ mode: 'daily' }, database)
  let match: RoundRecord | undefined
  for (const round of rounds) {
    if (round.dailyKey !== dailyKey) {
      continue
    }
    if (
      match === undefined ||
      round.score > match.score ||
      (round.score === match.score && round.playedAt > match.playedAt)
    ) {
      match = round
    }
  }
  return match
}

export async function listDailyKeys(database: ColorHuntDB = db): Promise<string[]> {
  const rounds = await listRounds({ mode: 'daily' }, database)
  const keys = new Set<string>()
  for (const round of rounds) {
    if (round.dailyKey) {
      keys.add(round.dailyKey)
    }
  }
  return [...keys].sort()
}

export async function deleteAllRounds(database: ColorHuntDB = db): Promise<void> {
  await database.rounds.clear()
}
