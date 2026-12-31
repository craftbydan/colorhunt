import { normalizeHex, type Hex } from '../lib/hex'
import {
  DailyEntrySchema,
  DailyScorePayloadSchema,
  DailySyncPayloadSchema,
  PROTOCOL_VERSION,
  type DailyEntry,
} from './protocol'
import type { RoomTransport, TransportStatus, Unsubscribe } from './transport'

export interface DailyPlayer {
  id: string
  nickname: string
  score: number | null
  foundHex: Hex | null
}

export interface DailySessionSnapshot {
  dailyKey: string
  selfId: string
  status: TransportStatus
  players: DailyPlayer[]
}

export interface DailySessionOptions {
  transport: RoomTransport
  dailyKey: string
  nickname: string
  initialScore?: {
    score: number
    foundHex: Hex
  }
}

export function dailyRoomId(dailyKey: string): string {
  return `daily-${dailyKey}`
}

function sanitizeNickname(input: string): string {
  const trimmed = input.trim().slice(0, 20)
  return trimmed.length > 0 ? trimmed : 'Player'
}

export function sortDailyPlayers(players: DailyPlayer[]): DailyPlayer[] {
  return [...players].sort((a, b) => {
    const aHas = a.score !== null
    const bHas = b.score !== null
    if (aHas && !bHas) {
      return -1
    }
    if (!aHas && bHas) {
      return 1
    }
    if (aHas && bHas && a.score !== b.score) {
      return (b.score ?? 0) - (a.score ?? 0)
    }
    const nameCompare = a.nickname.localeCompare(b.nickname)
    if (nameCompare !== 0) {
      return nameCompare
    }
    return a.id.localeCompare(b.id)
  })
}

export class DailySession {
  private readonly transport: RoomTransport
  private readonly dailyKey: string
  private readonly listeners = new Set<(snapshot: DailySessionSnapshot) => void>()
  private readonly unsubs: Unsubscribe[] = []
  private readonly peers = new Map<string, DailyPlayer>()
  private selfNickname: string
  private selfScore: number | null = null
  private selfFoundHex: Hex | null = null
  private status: TransportStatus = 'connecting'
  private disposed = false

  constructor(options: DailySessionOptions) {
    this.transport = options.transport
    this.dailyKey = options.dailyKey
    this.selfNickname = sanitizeNickname(options.nickname)

    if (options.initialScore) {
      const normalized = normalizeHex(options.initialScore.foundHex)
      const rounded = Math.round(options.initialScore.score)
      if (normalized && Number.isInteger(rounded) && rounded >= 0 && rounded <= 100) {
        this.selfScore = rounded
        this.selfFoundHex = normalized
      }
    }

    this.attachListeners()
  }

  getSnapshot(): DailySessionSnapshot {
    const selfEntry: DailyPlayer = {
      id: this.transport.selfId,
      nickname: this.selfNickname,
      score: this.selfScore,
      foundHex: this.selfFoundHex,
    }
    return {
      dailyKey: this.dailyKey,
      selfId: this.transport.selfId,
      status: this.status,
      players: sortDailyPlayers([selfEntry, ...this.peers.values()]),
    }
  }

  subscribe(listener: (snapshot: DailySessionSnapshot) => void): Unsubscribe {
    this.listeners.add(listener)
    listener(this.getSnapshot())
    return () => {
      this.listeners.delete(listener)
    }
  }

  setNickname(nickname: string): void {
    if (this.disposed) {
      return
    }
    this.selfNickname = sanitizeNickname(nickname)
    this.sendHello()
    this.sendOwnScore()
    this.emit()
  }

  publishScore(score: number, foundHex: Hex): boolean {
    if (this.disposed) {
      return false
    }
    const normalized = normalizeHex(foundHex)
    if (!normalized || !Number.isInteger(score) || score < 0 || score > 100) {
      return false
    }
    if (this.selfScore === null || score > this.selfScore) {
      this.selfScore = score
      this.selfFoundHex = normalized
    }
    this.sendOwnScore()
    this.emit()
    return true
  }

  dispose(): void {
    if (this.disposed) {
      return
    }
    this.disposed = true
    for (const unsub of this.unsubs) {
      unsub()
    }
    this.unsubs.length = 0
    this.listeners.clear()
  }

  private emit() {
    if (this.disposed) {
      return
    }
    const snapshot = this.getSnapshot()
    for (const listener of this.listeners) {
      listener(snapshot)
    }
  }

  private sendHello(toPeerId?: string) {
    this.transport.send(
      'hello',
      {
        nickname: this.selfNickname,
        protocolVersion: PROTOCOL_VERSION,
      },
      toPeerId,
    )
  }

  private sendSyncRequest(toPeerId?: string) {
    this.transport.send('daily-sync-request', { dailyKey: this.dailyKey }, toPeerId)
  }

  private sendOwnScore(toPeerId?: string) {
    if (this.selfScore === null || this.selfFoundHex === null) {
      return
    }
    this.transport.send(
      'daily-score',
      {
        dailyKey: this.dailyKey,
        nickname: this.selfNickname,
        score: this.selfScore,
        foundHex: this.selfFoundHex,
      },
      toPeerId,
    )
  }

  private toSyncEntries(): DailyEntry[] {
    const entries: DailyEntry[] = [
      {
        id: this.transport.selfId,
        nickname: this.selfNickname,
        score: this.selfScore,
        foundHex: this.selfFoundHex,
      },
      ...[...this.peers.values()].map((peer) => ({
        id: peer.id,
        nickname: peer.nickname,
        score: peer.score,
        foundHex: peer.foundHex,
      })),
    ]
    return entries.slice(0, 200)
  }

  private upsertPeer(entry: DailyPlayer): boolean {
    if (entry.id === this.transport.selfId) {
      return false
    }
    const existing = this.peers.get(entry.id)
    if (!existing) {
      this.peers.set(entry.id, {
        id: entry.id,
        nickname: sanitizeNickname(entry.nickname),
        score: entry.score,
        foundHex: entry.foundHex,
      })
      return true
    }

    const nextNickname = sanitizeNickname(entry.nickname)
    let nextScore = existing.score
    let nextFoundHex = existing.foundHex
    if (entry.score !== null && (existing.score === null || entry.score > existing.score)) {
      nextScore = entry.score
      nextFoundHex = entry.foundHex
    }

    if (
      existing.nickname === nextNickname &&
      existing.score === nextScore &&
      existing.foundHex === nextFoundHex
    ) {
      return false
    }

    this.peers.set(entry.id, {
      id: entry.id,
      nickname: nextNickname,
      score: nextScore,
      foundHex: nextFoundHex,
    })
    return true
  }

  private attachListeners() {
    this.unsubs.push(
      this.transport.onPeerJoin((peerId) => {
        this.sendHello(peerId)
        this.sendSyncRequest(peerId)
        this.sendOwnScore(peerId)
      }),
    )

    this.unsubs.push(
      this.transport.onPeerLeave((peerId) => {
        if (this.peers.delete(peerId)) {
          this.emit()
        }
      }),
    )

    this.unsubs.push(
      this.transport.onMessage((message) => {
        switch (message.type) {
          case 'hello': {
            const existing = this.peers.get(message.from)
            const changed = this.upsertPeer({
              id: message.from,
              nickname: message.payload.nickname,
              score: existing?.score ?? null,
              foundHex: existing?.foundHex ?? null,
            })
            if (changed) {
              this.emit()
            }
            break
          }

          case 'daily-score': {
            const parsed = DailyScorePayloadSchema.safeParse(message.payload)
            if (!parsed.success || parsed.data.dailyKey !== this.dailyKey) {
              return
            }
            const changed = this.upsertPeer({
              id: message.from,
              nickname: parsed.data.nickname,
              score: parsed.data.score,
              foundHex: parsed.data.foundHex,
            })
            if (changed) {
              this.emit()
            }
            break
          }

          case 'daily-sync-request': {
            if (message.payload.dailyKey !== this.dailyKey) {
              return
            }
            this.transport.send(
              'daily-sync',
              {
                dailyKey: this.dailyKey,
                entries: this.toSyncEntries(),
              },
              message.from,
            )
            break
          }

          case 'daily-sync': {
            const parsed = DailySyncPayloadSchema.safeParse(message.payload)
            if (!parsed.success || parsed.data.dailyKey !== this.dailyKey) {
              return
            }
            let changed = false
            for (const rawEntry of parsed.data.entries) {
              const entryResult = DailyEntrySchema.safeParse(rawEntry)
              if (!entryResult.success) {
                continue
              }
              if (
                this.upsertPeer({
                  id: entryResult.data.id,
                  nickname: entryResult.data.nickname,
                  score: entryResult.data.score,
                  foundHex: entryResult.data.foundHex,
                })
              ) {
                changed = true
              }
            }
            if (changed) {
              this.emit()
            }
            break
          }

          default:
            break
        }
      }),
    )

    // Register status listener last so synchronous 'connected' callbacks
    // receive replies to the initial hello/sync-request messages.
    this.unsubs.push(
      this.transport.onStatus((status) => {
        this.status = status
        if (status === 'connected') {
          this.sendHello()
          this.sendSyncRequest()
          this.sendOwnScore()
        }
        this.emit()
      }),
    )
  }
}
