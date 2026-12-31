import { z } from 'zod'
import { type ColorHuntDB, db } from './db'
import { RepoError, SettingSchema } from './schema'

export const NICKNAME_KEY = 'nickname'
export const MAX_NICKNAME_LENGTH = 20

export const NICKNAME_ERROR_MESSAGE = 'Enter a nickname (1–20 characters).'

export const NicknameSchema = z
  .string()
  .trim()
  .min(1, NICKNAME_ERROR_MESSAGE)
  .max(MAX_NICKNAME_LENGTH, NICKNAME_ERROR_MESSAGE)

export async function getSetting(
  key: string,
  database: ColorHuntDB = db,
): Promise<string | undefined> {
  const raw = await database.settings.get(key)
  if (!raw) {
    return undefined
  }
  const parsed = SettingSchema.safeParse(raw)
  return parsed.success ? parsed.data.value : undefined
}

export async function setSetting(
  key: string,
  value: string,
  database: ColorHuntDB = db,
): Promise<void> {
  const parsed = SettingSchema.safeParse({ key, value })
  if (!parsed.success) {
    throw new RepoError('INVALID_INPUT', 'Invalid setting key or value.')
  }
  await database.settings.put(parsed.data)
}

export async function getNickname(database: ColorHuntDB = db): Promise<string | undefined> {
  const raw = await getSetting(NICKNAME_KEY, database)
  if (raw === undefined) {
    return undefined
  }
  const parsed = NicknameSchema.safeParse(raw)
  return parsed.success ? parsed.data : undefined
}

export async function setNickname(name: string, database: ColorHuntDB = db): Promise<string> {
  const parsed = NicknameSchema.safeParse(name)
  if (!parsed.success) {
    throw new RepoError('INVALID_INPUT', NICKNAME_ERROR_MESSAGE)
  }
  await setSetting(NICKNAME_KEY, parsed.data, database)
  return parsed.data
}
