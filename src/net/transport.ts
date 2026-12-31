import { z } from 'zod'
import {
  isRoomMessageType,
  parseMessagePayload,
  PROTOCOL_VERSION,
  type RoomMessage,
  type RoomMessageOf,
  type RoomMessagePayloadMap,
  type RoomMessageType,
} from './protocol'

export type TransportStatus = 'connecting' | 'connected' | 'failed'

export const RawEnvelopeSchema = z.object({
  v: z.number().int(),
  type: z.string(),
  from: z.string().min(1),
  payload: z.unknown(),
})

export type RawEnvelope = z.output<typeof RawEnvelopeSchema>

export type Unsubscribe = () => void
export type MessageHandler = (message: RoomMessage) => void
export type PeerHandler = (peerId: string) => void
export type StatusHandler = (status: TransportStatus) => void

export interface RoomTransport {
  readonly selfId: string
  send<T extends RoomMessageType>(
    type: T,
    payload: RoomMessagePayloadMap[T],
    toPeerId?: string,
  ): void
  onMessage(handler: MessageHandler): Unsubscribe
  onPeerJoin(handler: PeerHandler): Unsubscribe
  onPeerLeave(handler: PeerHandler): Unsubscribe
  onStatus(handler: StatusHandler): Unsubscribe
  leave(): void
}

export function createEnvelope<T extends RoomMessageType>(
  from: string,
  type: T,
  payload: RoomMessagePayloadMap[T],
): RoomMessageOf<T> {
  return {
    v: PROTOCOL_VERSION,
    type,
    from,
    payload,
  }
}

export function parseEnvelope(raw: unknown): RoomMessage | null {
  const envelopeResult = RawEnvelopeSchema.safeParse(raw)
  if (!envelopeResult.success) {
    if (import.meta.env.DEV) {
      console.warn('Ignored malformed transport envelope', envelopeResult.error)
    }
    return null
  }

  const { v, type, from, payload } = envelopeResult.data
  if (v !== PROTOCOL_VERSION) {
    if (import.meta.env.DEV) {
      console.warn(`Ignored transport message with unsupported version: ${v}`)
    }
    return null
  }

  if (!isRoomMessageType(type)) {
    if (import.meta.env.DEV) {
      console.warn(`Ignored transport message with unknown type: ${type}`)
    }
    return null
  }

  const validatedPayload = parseMessagePayload(type, payload)
  if (validatedPayload === null) {
    if (import.meta.env.DEV) {
      console.warn(`Ignored transport message with invalid payload for type: ${type}`)
    }
    return null
  }

  return {
    v: PROTOCOL_VERSION,
    type,
    from,
    payload: validatedPayload,
  } as RoomMessage
}
