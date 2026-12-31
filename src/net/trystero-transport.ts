import { joinRoom, type Room } from 'trystero'
import { normalizeRoomCode } from './room-codes'
import type { RoomMessagePayloadMap, RoomMessageType } from './protocol'
import {
  createEnvelope,
  parseEnvelope,
  type MessageHandler,
  type PeerHandler,
  type RoomTransport,
  type StatusHandler,
  type TransportStatus,
  type Unsubscribe,
} from './transport'

export const TRYSTERO_APP_ID = 'colorhunt-craftbydan-v2'
export const DEFAULT_CONNECT_TIMEOUT_MS = 20_000
const ACTION_NAME = 'colorhunt-v1'

export interface TrysteroTransportOptions {
  timeoutMs?: number
}

export function createTrysteroTransport(
  code: string,
  options: TrysteroTransportOptions = {},
): RoomTransport {
  const normalizedCode = normalizeRoomCode(code)
  const roomId = `room-${normalizedCode}`
  const timeoutMs = options.timeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS

  const messageHandlers = new Set<MessageHandler>()
  const joinHandlers = new Set<PeerHandler>()
  const leaveHandlers = new Set<PeerHandler>()
  const statusHandlers = new Set<StatusHandler>()

  let status: TransportStatus = 'connecting'
  let selfId = `pending-${crypto.randomUUID().slice(0, 8)}`
  let closed = false
  let hasConnectedSignal = false

  function emitStatus(next: TransportStatus) {
    if (status === next) {
      return
    }
    status = next
    for (const handler of statusHandlers) {
      handler(next)
    }
  }

  const room: Room = joinRoom(
    {
      appId: TRYSTERO_APP_ID,
      identity: 'none',
    },
    roomId,
  )

  const action = room.makeAction(ACTION_NAME)

  const timeoutId = window.setTimeout(() => {
    if (!closed && !hasConnectedSignal && Object.keys(room.getPeers()).length === 0) {
      emitStatus('failed')
    }
  }, timeoutMs)

  function markConnected() {
    if (closed) {
      return
    }
    hasConnectedSignal = true
    window.clearTimeout(timeoutId)
    emitStatus('connected')
  }

  void room.ready
    .then(() => {
      if (!closed) {
        markConnected()
      }
    })
    .catch(() => {
      if (!closed) {
        window.clearTimeout(timeoutId)
        emitStatus('failed')
      }
    })

  void room
    .getSelf()
    .then((self) => {
      if (!closed && self.peerId) {
        selfId = self.peerId
      }
    })
    .catch(() => {
      // Keep generated fallback id if self lookup fails.
    })

  const unsubError = room.onError((error) => {
    if (closed) {
      return
    }
    if (error.code === 'relay-failed') {
      window.clearTimeout(timeoutId)
      emitStatus('failed')
    } else if (import.meta.env.DEV) {
      console.warn('Trystero room error', error)
    }
  })

  const unsubJoin = room.onPeerJoin(({ peerId }) => {
    if (closed) {
      return
    }
    markConnected()
    for (const handler of joinHandlers) {
      handler(peerId)
    }
  })

  const unsubLeave = room.onPeerLeave(({ peerId }) => {
    if (closed) {
      return
    }
    for (const handler of leaveHandlers) {
      handler(peerId)
    }
  })

  const unsubMessage = action.onMessage((data) => {
    if (closed) {
      return
    }
    const parsed = parseEnvelope(data)
    if (!parsed) {
      return
    }
    for (const handler of messageHandlers) {
      handler(parsed)
    }
  })

  return {
    get selfId() {
      return selfId
    },
    send<T extends RoomMessageType>(
      type: T,
      payload: RoomMessagePayloadMap[T],
      toPeerId?: string,
    ): void {
      if (closed) {
        return
      }
      const envelope = createEnvelope(selfId, type, payload)
      const sendData = envelope as unknown as Parameters<typeof action.send>[0]
      void action.send(sendData, toPeerId ? { target: toPeerId } : undefined).catch((error) => {
        if (import.meta.env.DEV) {
          console.warn('Failed to send room message', error)
        }
      })
    },
    onMessage(handler: MessageHandler): Unsubscribe {
      messageHandlers.add(handler)
      return () => {
        messageHandlers.delete(handler)
      }
    },
    onPeerJoin(handler: PeerHandler): Unsubscribe {
      joinHandlers.add(handler)
      return () => {
        joinHandlers.delete(handler)
      }
    },
    onPeerLeave(handler: PeerHandler): Unsubscribe {
      leaveHandlers.add(handler)
      return () => {
        leaveHandlers.delete(handler)
      }
    },
    onStatus(handler: StatusHandler): Unsubscribe {
      statusHandlers.add(handler)
      handler(status)
      return () => {
        statusHandlers.delete(handler)
      }
    },
    leave(): void {
      if (closed) {
        return
      }
      closed = true
      window.clearTimeout(timeoutId)
      unsubError()
      unsubJoin()
      unsubLeave()
      unsubMessage()
      messageHandlers.clear()
      joinHandlers.clear()
      leaveHandlers.clear()
      statusHandlers.clear()
      void room.leave().catch(() => {
        // Ignore leave errors during teardown.
      })
    },
  }
}
