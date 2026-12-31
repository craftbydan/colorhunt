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

export const E2E_HUB_STORAGE_KEY = 'colorhunt:e2e-hub'

interface MemoryPeerEntry {
  transport: MemoryTransportImpl
  roomId: string
  emitRaw: (raw: unknown) => void
  emitJoin: (peerId: string) => void
  emitLeave: (peerId: string) => void
  emitStatus: (status: TransportStatus) => void
}

export interface MemoryHubOptions {
  delayMs?: number
  dropPredicate?: (raw: unknown, fromPeerId: string, toPeerId: string) => boolean
}

/**
 * Test-only in-memory hub connecting multiple RoomTransport instances in one process.
 */
export class MemoryHub {
  private readonly peers = new Map<string, MemoryPeerEntry>()
  private delayMs: number
  private dropPredicate?: (raw: unknown, fromPeerId: string, toPeerId: string) => boolean

  constructor(options: MemoryHubOptions = {}) {
    this.delayMs = options.delayMs ?? 0
    this.dropPredicate = options.dropPredicate
  }

  setDelay(ms: number) {
    this.delayMs = ms
  }

  setDropPredicate(predicate?: (raw: unknown, fromPeerId: string, toPeerId: string) => boolean) {
    this.dropPredicate = predicate
  }

  createTransport(code: string, peerId?: string): RoomTransport {
    const id = peerId ?? `peer-${crypto.randomUUID().slice(0, 8)}`
    const roomId = `room-${normalizeRoomCode(code)}`
    const transport = new MemoryTransportImpl(this, id, roomId)
    return transport
  }

  /** @internal */
  register(entry: MemoryPeerEntry) {
    this.peers.set(entry.transport.selfId, entry)
    for (const other of this.peers.values()) {
      if (other.transport.selfId !== entry.transport.selfId && other.roomId === entry.roomId) {
        other.emitJoin(entry.transport.selfId)
        entry.emitJoin(other.transport.selfId)
      }
    }
  }

  /** @internal */
  unregister(peerId: string) {
    const leaving = this.peers.get(peerId)
    if (!leaving) {
      return
    }
    this.peers.delete(peerId)
    for (const other of this.peers.values()) {
      if (other.roomId === leaving.roomId) {
        other.emitLeave(peerId)
      }
    }
  }

  /** @internal */
  deliver(fromPeerId: string, roomId: string, raw: unknown, toPeerId?: string) {
    const targets = [...this.peers.values()].filter((entry) => {
      if (entry.transport.selfId === fromPeerId || entry.roomId !== roomId) {
        return false
      }
      if (toPeerId && entry.transport.selfId !== toPeerId) {
        return false
      }
      return true
    })

    for (const target of targets) {
      if (this.dropPredicate?.(raw, fromPeerId, target.transport.selfId)) {
        continue
      }
      const cloned: unknown = structuredClone(raw)
      if (this.delayMs > 0) {
        setTimeout(() => {
          if (this.peers.has(target.transport.selfId)) {
            target.emitRaw(cloned)
          }
        }, this.delayMs)
      } else {
        target.emitRaw(cloned)
      }
    }
  }

  simulateFailure(peerId: string) {
    const entry = this.peers.get(peerId)
    entry?.emitStatus('failed')
  }

  getPeerIds(code: string): string[] {
    const roomId = `room-${normalizeRoomCode(code)}`
    return [...this.peers.values()]
      .filter((entry) => entry.roomId === roomId)
      .map((entry) => entry.transport.selfId)
  }
}

class MemoryTransportImpl implements RoomTransport {
  readonly selfId: string
  private readonly hub: MemoryHub
  private readonly roomId: string
  private readonly messageHandlers = new Set<MessageHandler>()
  private readonly joinHandlers = new Set<PeerHandler>()
  private readonly leaveHandlers = new Set<PeerHandler>()
  private readonly statusHandlers = new Set<StatusHandler>()
  private status: TransportStatus = 'connected'
  private closed = false

  constructor(hub: MemoryHub, selfId: string, roomId: string) {
    this.hub = hub
    this.selfId = selfId
    this.roomId = roomId

    this.hub.register({
      transport: this,
      roomId: this.roomId,
      emitRaw: (raw) => {
        if (this.closed) {
          return
        }
        const parsed = parseEnvelope(raw)
        if (!parsed) {
          return
        }
        for (const handler of this.messageHandlers) {
          handler(parsed)
        }
      },
      emitJoin: (peerId) => {
        if (this.closed) {
          return
        }
        for (const handler of this.joinHandlers) {
          handler(peerId)
        }
      },
      emitLeave: (peerId) => {
        if (this.closed) {
          return
        }
        for (const handler of this.leaveHandlers) {
          handler(peerId)
        }
      },
      emitStatus: (next) => {
        if (this.closed || this.status === next) {
          return
        }
        this.status = next
        for (const handler of this.statusHandlers) {
          handler(next)
        }
      },
    })
  }

  send<T extends RoomMessageType>(
    type: T,
    payload: RoomMessagePayloadMap[T],
    toPeerId?: string,
  ): void {
    if (this.closed) {
      return
    }
    const envelope = createEnvelope(this.selfId, type, payload)
    this.hub.deliver(this.selfId, this.roomId, envelope, toPeerId)
  }

  onMessage(handler: MessageHandler): Unsubscribe {
    this.messageHandlers.add(handler)
    return () => {
      this.messageHandlers.delete(handler)
    }
  }

  onPeerJoin(handler: PeerHandler): Unsubscribe {
    this.joinHandlers.add(handler)
    return () => {
      this.joinHandlers.delete(handler)
    }
  }

  onPeerLeave(handler: PeerHandler): Unsubscribe {
    this.leaveHandlers.add(handler)
    return () => {
      this.leaveHandlers.delete(handler)
    }
  }

  onStatus(handler: StatusHandler): Unsubscribe {
    this.statusHandlers.add(handler)
    handler(this.status)
    return () => {
      this.statusHandlers.delete(handler)
    }
  }

  leave(): void {
    if (this.closed) {
      return
    }
    this.closed = true
    this.hub.unregister(this.selfId)
    this.messageHandlers.clear()
    this.joinHandlers.clear()
    this.leaveHandlers.clear()
    this.statusHandlers.clear()
  }
}

type BroadcastFrame =
  | { kind: 'join'; from: string }
  | { kind: 'join-ack'; from: string; to: string }
  | { kind: 'leave'; from: string }
  | { kind: 'msg'; from: string; to?: string; envelope: unknown }

/**
 * TEST-ONLY helper: returns true only when running in test mode or with
 * `?transport=memory` AND `localStorage['colorhunt:e2e-hub']` is set.
 * Never activates in normal user sessions.
 */
export function shouldUseBroadcastTestTransport(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  const hasHubFlag = (() => {
    try {
      return Boolean(window.localStorage.getItem(E2E_HUB_STORAGE_KEY))
    } catch {
      return false
    }
  })()
  if (!hasHubFlag) {
    return false
  }
  if (import.meta.env.MODE === 'test') {
    return true
  }
  const params = new URLSearchParams(window.location.search)
  return params.get('transport') === 'memory'
}

/**
 * TEST-ONLY BroadcastChannel transport allowing two browser contexts on the
 * same origin (e.g. Playwright e2e tests) to communicate without WebRTC.
 */
export function createBroadcastTransport(code: string): RoomTransport {
  const selfId = `bc-${crypto.randomUUID().slice(0, 8)}`
  const normalizedCode = normalizeRoomCode(code)
  let hubName = 'default'
  try {
    hubName = window.localStorage.getItem(E2E_HUB_STORAGE_KEY) || 'default'
  } catch {
    hubName = 'default'
  }

  const channelName = `colorhunt-e2e-${hubName}-room-${normalizedCode}`
  const messageHandlers = new Set<MessageHandler>()
  const joinHandlers = new Set<PeerHandler>()
  const leaveHandlers = new Set<PeerHandler>()
  const statusHandlers = new Set<StatusHandler>()
  const knownPeers = new Set<string>()
  let channel: BroadcastChannel
  try {
    channel = new BroadcastChannel(channelName)
  } catch {
    return {
      selfId,
      send() {
        // Connection failed; ignore outgoing messages.
      },
      onMessage() {
        return () => {}
      },
      onPeerJoin() {
        return () => {}
      },
      onPeerLeave() {
        return () => {}
      },
      onStatus(handler: StatusHandler): Unsubscribe {
        handler('failed')
        return () => {}
      },
      leave() {
        // Already failed.
      },
    }
  }
  let status: TransportStatus = 'connected'
  let closed = false

  function emitJoin(peerId: string) {
    if (knownPeers.has(peerId)) {
      return
    }
    knownPeers.add(peerId)
    for (const handler of joinHandlers) {
      handler(peerId)
    }
  }

  function emitLeave(peerId: string) {
    if (!knownPeers.delete(peerId)) {
      return
    }
    for (const handler of leaveHandlers) {
      handler(peerId)
    }
  }

  channel.onmessage = (event: MessageEvent<BroadcastFrame>) => {
    if (closed) {
      return
    }
    const frame = event.data
    if (!frame || typeof frame !== 'object' || frame.from === selfId) {
      return
    }
    if (frame.kind === 'join') {
      emitJoin(frame.from)
      channel.postMessage({
        kind: 'join-ack',
        from: selfId,
        to: frame.from,
      } satisfies BroadcastFrame)
      return
    }
    if (frame.kind === 'join-ack') {
      if (frame.to === selfId) {
        emitJoin(frame.from)
      }
      return
    }
    if (frame.kind === 'leave') {
      emitLeave(frame.from)
      return
    }
    if (frame.kind === 'msg') {
      if (frame.to && frame.to !== selfId) {
        return
      }
      emitJoin(frame.from)
      const parsed = parseEnvelope(frame.envelope)
      if (!parsed) {
        return
      }
      for (const handler of messageHandlers) {
        handler(parsed)
      }
    }
  }

  // Announce presence asynchronously so callers have time to attach listeners.
  queueMicrotask(() => {
    if (!closed) {
      channel.postMessage({ kind: 'join', from: selfId } satisfies BroadcastFrame)
    }
  })

  const handleBeforeUnload = () => {
    if (!closed) {
      channel.postMessage({ kind: 'leave', from: selfId } satisfies BroadcastFrame)
    }
  }
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('pagehide', handleBeforeUnload)

  return {
    selfId,
    send<T extends RoomMessageType>(
      type: T,
      payload: RoomMessagePayloadMap[T],
      toPeerId?: string,
    ): void {
      if (closed) {
        return
      }
      const envelope = createEnvelope(selfId, type, payload)
      channel.postMessage({
        kind: 'msg',
        from: selfId,
        to: toPeerId,
        envelope,
      } satisfies BroadcastFrame)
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
      status = 'failed'
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('pagehide', handleBeforeUnload)
      try {
        channel.postMessage({ kind: 'leave', from: selfId } satisfies BroadcastFrame)
      } catch {
        // Channel might already be closing.
      }
      channel.close()
      messageHandlers.clear()
      joinHandlers.clear()
      leaveHandlers.clear()
      statusHandlers.clear()
      knownPeers.clear()
    },
  }
}
