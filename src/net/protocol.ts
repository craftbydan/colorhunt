import { z } from 'zod'
import { HexSchema } from '../db/schema'
import { MAX_ATTEMPTS } from '../lib/scoring'

export const PROTOCOL_VERSION = 1
export const MAX_THUMBNAIL_BYTES = 8 * 1024
export const MAX_ROUNDS = 10
export const MIN_ROUNDS = 1
export const TIMER_DURATION_OPTIONS = [30, 60, 90] as const

export const JPEG_DATA_URL_PREFIX = 'data:image/jpeg;base64,'

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',')
  if (commaIdx === -1) {
    return dataUrl.length
  }
  const base64 = dataUrl.slice(commaIdx + 1)
  let padding = 0
  if (base64.endsWith('==')) {
    padding = 2
  } else if (base64.endsWith('=')) {
    padding = 1
  }
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding)
}

export const ThumbnailDataUrlSchema = z
  .string()
  .startsWith(JPEG_DATA_URL_PREFIX, 'Thumbnail must be a JPEG data URL.')
  .refine((value) => estimateDataUrlBytes(value) <= MAX_THUMBNAIL_BYTES, {
    message: 'Thumbnail must be 8 KB or smaller.',
  })

export const RoomPhaseSchema = z.enum(['lobby', 'round', 'results', 'ended'])
export type RoomPhase = z.output<typeof RoomPhaseSchema>

export const RoundResultEntrySchema = z.object({
  score: z.number().int().min(0).max(100),
  deltaE: z.number().finite().min(0),
  foundHex: HexSchema,
  attempts: z.number().int().min(0).max(MAX_ATTEMPTS),
  thumbnail: ThumbnailDataUrlSchema.optional(),
})
export type RoundResultEntry = z.output<typeof RoundResultEntrySchema>

export const RoomPlayerSchema = z.object({
  id: z.string().min(1),
  nickname: z.string().trim().min(1).max(20),
  isHost: z.boolean(),
  totalScore: z.number().int().min(0),
  roundScore: z.number().int().min(0).nullable(),
  submittedRound: z.number().int().min(0).nullable(),
  lastSubmission: RoundResultEntrySchema.nullable(),
})
export type RoomPlayer = z.output<typeof RoomPlayerSchema>

export const HelloPayloadSchema = z.object({
  nickname: z.string().trim().min(1).max(20),
  protocolVersion: z.number().int().min(1),
})
export type HelloPayload = z.output<typeof HelloPayloadSchema>

export const StatePayloadSchema = z.object({
  phase: RoomPhaseSchema,
  hostId: z.string().min(1),
  roundNumber: z.number().int().min(0).max(MAX_ROUNDS),
  totalRounds: z.number().int().min(MIN_ROUNDS).max(MAX_ROUNDS),
  roundDurationSeconds: z.number().int().min(10).max(300),
  seed: z.string().min(1).nullable(),
  roundEndsAt: z.number().finite().nullable(),
  players: z.array(RoomPlayerSchema),
})
export type StatePayload = z.output<typeof StatePayloadSchema>

export const StartRoundPayloadSchema = z.object({
  roundNumber: z.number().int().min(1).max(MAX_ROUNDS),
  seed: z.string().min(1),
  durationSeconds: z.number().int().min(10).max(300),
  roundEndsAt: z.number().finite(),
})
export type StartRoundPayload = z.output<typeof StartRoundPayloadSchema>

export const SubmitPayloadSchema = z.object({
  roundNumber: z.number().int().min(1).max(MAX_ROUNDS),
  score: z.number().int().min(0).max(100),
  deltaE: z.number().finite().min(0),
  foundHex: HexSchema,
  attempts: z.number().int().min(1).max(MAX_ATTEMPTS),
  thumbnail: ThumbnailDataUrlSchema.optional(),
})
export type SubmitPayload = z.output<typeof SubmitPayloadSchema>

export const EndRoundPayloadSchema = z.object({
  roundNumber: z.number().int().min(1).max(MAX_ROUNDS),
})
export type EndRoundPayload = z.output<typeof EndRoundPayloadSchema>

export const NextRoundPayloadSchema = z.object({
  roundNumber: z.number().int().min(1).max(MAX_ROUNDS),
})
export type NextRoundPayload = z.output<typeof NextRoundPayloadSchema>

export const HostLeftPayloadSchema = z.object({
  reason: z.string().max(120).optional(),
})
export type HostLeftPayload = z.output<typeof HostLeftPayloadSchema>

export const DailyKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const DailyScorePayloadSchema = z.object({
  dailyKey: DailyKeySchema,
  nickname: z.string().trim().min(1).max(20),
  score: z.number().int().min(0).max(100),
  foundHex: HexSchema,
})
export type DailyScorePayload = z.output<typeof DailyScorePayloadSchema>

export const DailySyncRequestPayloadSchema = z.object({
  dailyKey: DailyKeySchema,
})
export type DailySyncRequestPayload = z.output<typeof DailySyncRequestPayloadSchema>

export const DailyEntrySchema = z.object({
  id: z.string().min(1),
  nickname: z.string().trim().min(1).max(20),
  score: z.number().int().min(0).max(100).nullable(),
  foundHex: HexSchema.nullable(),
})
export type DailyEntry = z.output<typeof DailyEntrySchema>

export const DailySyncPayloadSchema = z.object({
  dailyKey: DailyKeySchema,
  entries: z.array(DailyEntrySchema).max(200),
})
export type DailySyncPayload = z.output<typeof DailySyncPayloadSchema>

export const MessagePayloadSchemas = {
  hello: HelloPayloadSchema,
  state: StatePayloadSchema,
  'start-round': StartRoundPayloadSchema,
  submit: SubmitPayloadSchema,
  'end-round': EndRoundPayloadSchema,
  'next-round': NextRoundPayloadSchema,
  'host-left': HostLeftPayloadSchema,
  'daily-score': DailyScorePayloadSchema,
  'daily-sync-request': DailySyncRequestPayloadSchema,
  'daily-sync': DailySyncPayloadSchema,
} as const

export type RoomMessageType = keyof typeof MessagePayloadSchemas

export type RoomMessagePayloadMap = {
  [K in RoomMessageType]: z.output<(typeof MessagePayloadSchemas)[K]>
}

export type RoomMessageOf<T extends RoomMessageType> = {
  v: typeof PROTOCOL_VERSION
  type: T
  from: string
  payload: RoomMessagePayloadMap[T]
}

export type RoomMessage = {
  [K in RoomMessageType]: RoomMessageOf<K>
}[RoomMessageType]

export function isRoomMessageType(value: string): value is RoomMessageType {
  return value in MessagePayloadSchemas
}

export function parseMessagePayload<T extends RoomMessageType>(
  type: T,
  payload: unknown,
): RoomMessagePayloadMap[T] | null {
  const schema = MessagePayloadSchemas[type]
  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    return null
  }
  return parsed.data as RoomMessagePayloadMap[T]
}
