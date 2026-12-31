import { normalizeHex, type Hex } from '../lib/hex'
import { randomSeed } from '../lib/targets'
import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  PROTOCOL_VERSION,
  ThumbnailDataUrlSchema,
  type RoomPhase,
  type RoomPlayer,
  type RoundResultEntry,
  type StatePayload,
  type SubmitPayload,
} from './protocol'
import type { RoomTransport, TransportStatus, Unsubscribe } from './transport'

export interface RoomSessionOptions {
  transport: RoomTransport
  isHost: boolean
  nickname: string
  totalRounds?: number
  roundDurationSeconds?: number
  now?: () => number
  seedFactory?: () => string
}

export interface RoomSessionSnapshot {
  status: TransportStatus
  selfId: string
  isHost: boolean
  hostId: string | null
  hostLeft: boolean
  phase: RoomPhase
  roundNumber: number
  totalRounds: number
  roundDurationSeconds: number
  seed: string | null
  roundEndsAt: number | null
  players: RoomPlayer[]
}

export interface SubmitAttemptInput {
  score: number
  deltaE: number
  foundHex: Hex | string
  attempts: number
  thumbnail?: string
  includeThumbnail?: boolean
}

export type SnapshotListener = (snapshot: RoomSessionSnapshot) => void

function clampRounds(value: number): number {
  return Math.max(MIN_ROUNDS, Math.min(MAX_ROUNDS, Math.round(value)))
}

function sanitizeNickname(value: string): string {
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    return 'Player'
  }
  return trimmed.slice(0, 20)
}

function sortPlayersByScore(players: RoomPlayer[]): RoomPlayer[] {
  return [...players].sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore
    }
    const aRound = a.roundScore ?? -1
    const bRound = b.roundScore ?? -1
    if (bRound !== aRound) {
      return bRound - aRound
    }
    return a.nickname.localeCompare(b.nickname)
  })
}

export class RoomSession {
  private readonly transport: RoomTransport
  private readonly isHost: boolean
  private readonly nickname: string
  private readonly now: () => number
  private readonly seedFactory: () => string
  private readonly listeners = new Set<SnapshotListener>()
  private readonly unsubs: Unsubscribe[] = []

  private snapshot: RoomSessionSnapshot
  private roundTimerId: ReturnType<typeof setTimeout> | null = null
  private disposed = false

  constructor(options: RoomSessionOptions) {
    this.transport = options.transport
    this.isHost = options.isHost
    this.nickname = sanitizeNickname(options.nickname)
    this.now = options.now ?? (() => Date.now())
    this.seedFactory = options.seedFactory ?? randomSeed

    const initialTotalRounds = clampRounds(options.totalRounds ?? 3)
    const initialDuration = options.roundDurationSeconds ?? 60

    const selfPlayer: RoomPlayer = {
      id: this.transport.selfId,
      nickname: this.nickname,
      isHost: this.isHost,
      totalScore: 0,
      roundScore: null,
      submittedRound: null,
      lastSubmission: null,
    }

    this.snapshot = {
      status: 'connecting',
      selfId: this.transport.selfId,
      isHost: this.isHost,
      hostId: this.isHost ? this.transport.selfId : null,
      hostLeft: false,
      phase: 'lobby',
      roundNumber: 0,
      totalRounds: initialTotalRounds,
      roundDurationSeconds: initialDuration,
      seed: null,
      roundEndsAt: null,
      players: [selfPlayer],
    }

    this.attachListeners()

    if (!this.isHost) {
      this.sendHello()
    }
  }

  getSnapshot(): RoomSessionSnapshot {
    return this.snapshot
  }

  subscribe(listener: SnapshotListener): Unsubscribe {
    this.listeners.add(listener)
    listener(this.snapshot)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setSettings(settings: { totalRounds?: number; roundDurationSeconds?: number }) {
    if (!this.isHost || this.snapshot.phase !== 'lobby') {
      return
    }
    const nextTotalRounds =
      settings.totalRounds !== undefined
        ? clampRounds(settings.totalRounds)
        : this.snapshot.totalRounds
    const nextDuration =
      settings.roundDurationSeconds !== undefined
        ? settings.roundDurationSeconds
        : this.snapshot.roundDurationSeconds

    this.snapshot = {
      ...this.snapshot,
      totalRounds: nextTotalRounds,
      roundDurationSeconds: nextDuration,
    }
    this.broadcastState()
    this.emit()
  }

  startRound(customSeed?: string) {
    if (!this.isHost) {
      return
    }
    if (this.snapshot.phase === 'ended') {
      return
    }
    const nextRoundNumber = this.snapshot.roundNumber + 1
    if (nextRoundNumber > this.snapshot.totalRounds) {
      this.finishGame()
      return
    }

    const seed = customSeed ?? this.seedFactory()
    const durationSeconds = this.snapshot.roundDurationSeconds
    const roundEndsAt = this.now() + durationSeconds * 1000

    const resetPlayers = this.snapshot.players.map((player) => ({
      ...player,
      roundScore: null,
      submittedRound: null,
      lastSubmission: null,
    }))

    this.snapshot = {
      ...this.snapshot,
      phase: 'round',
      roundNumber: nextRoundNumber,
      seed,
      roundEndsAt,
      players: resetPlayers,
    }

    this.scheduleRoundEnd(durationSeconds * 1000)
    this.transport.send('start-round', {
      roundNumber: nextRoundNumber,
      seed,
      durationSeconds,
      roundEndsAt,
    })
    this.broadcastState()
    this.emit()
  }

  endRound() {
    if (!this.isHost || this.snapshot.phase !== 'round') {
      return
    }
    this.clearRoundTimer()
    const isFinalRound = this.snapshot.roundNumber >= this.snapshot.totalRounds
    const nextPhase: RoomPhase = isFinalRound ? 'ended' : 'results'

    this.snapshot = {
      ...this.snapshot,
      phase: nextPhase,
      roundEndsAt: null,
    }

    this.transport.send('end-round', { roundNumber: this.snapshot.roundNumber })
    this.broadcastState()
    this.emit()
  }

  nextRound(customSeed?: string) {
    if (!this.isHost) {
      return
    }
    if (this.snapshot.roundNumber >= this.snapshot.totalRounds) {
      this.finishGame()
      return
    }
    this.transport.send('next-round', { roundNumber: this.snapshot.roundNumber + 1 })
    this.startRound(customSeed)
  }

  submit(input: SubmitAttemptInput): boolean {
    if (this.snapshot.phase !== 'round' || this.snapshot.roundNumber < 1) {
      return false
    }

    let safeThumbnail: string | undefined
    if (input.includeThumbnail === true && typeof input.thumbnail === 'string') {
      const parsed = ThumbnailDataUrlSchema.safeParse(input.thumbnail)
      if (parsed.success) {
        safeThumbnail = parsed.data
      }
    }

    const normalizedHex = normalizeHex(input.foundHex)
    if (!normalizedHex) {
      return false
    }

    const payload: SubmitPayload = {
      roundNumber: this.snapshot.roundNumber,
      score: Math.max(0, Math.min(100, Math.round(input.score))),
      deltaE: Math.max(0, input.deltaE),
      foundHex: normalizedHex,
      attempts: Math.max(1, Math.min(3, Math.round(input.attempts))),
      ...(safeThumbnail !== undefined ? { thumbnail: safeThumbnail } : {}),
    }

    if (this.isHost) {
      this.applySubmission(this.transport.selfId, payload)
      return true
    }

    this.transport.send('submit', payload, this.snapshot.hostId ?? undefined)
    return true
  }

  leave() {
    if (this.disposed) {
      return
    }
    this.clearRoundTimer()
    if (this.isHost) {
      this.transport.send('host-left', { reason: 'Host left the room.' })
    }
    this.dispose()
    this.transport.leave()
  }

  dispose() {
    if (this.disposed) {
      return
    }
    this.disposed = true
    this.clearRoundTimer()
    for (const unsub of this.unsubs) {
      unsub()
    }
    this.unsubs.length = 0
    this.listeners.clear()
  }

  private finishGame() {
    this.clearRoundTimer()
    this.snapshot = {
      ...this.snapshot,
      phase: 'ended',
      roundEndsAt: null,
    }
    this.broadcastState()
    this.emit()
  }

  private scheduleRoundEnd(delayMs: number) {
    this.clearRoundTimer()
    if (delayMs <= 0) {
      return
    }
    this.roundTimerId = setTimeout(() => {
      if (!this.disposed && this.isHost && this.snapshot.phase === 'round') {
        this.endRound()
      }
    }, delayMs)
  }

  private clearRoundTimer() {
    if (this.roundTimerId !== null) {
      clearTimeout(this.roundTimerId)
      this.roundTimerId = null
    }
  }

  private sendHello(toPeerId?: string) {
    this.transport.send(
      'hello',
      {
        nickname: this.nickname,
        protocolVersion: PROTOCOL_VERSION,
      },
      toPeerId,
    )
  }

  private toStatePayload(): StatePayload {
    return {
      phase: this.snapshot.phase,
      hostId: this.snapshot.hostId ?? this.transport.selfId,
      roundNumber: this.snapshot.roundNumber,
      totalRounds: this.snapshot.totalRounds,
      roundDurationSeconds: this.snapshot.roundDurationSeconds,
      seed: this.snapshot.seed,
      roundEndsAt: this.snapshot.roundEndsAt,
      players: this.snapshot.players,
    }
  }

  private broadcastState(toPeerId?: string) {
    this.transport.send('state', this.toStatePayload(), toPeerId)
  }

  private applySubmission(playerId: string, payload: SubmitPayload) {
    if (!this.isHost) {
      return
    }
    // Reject submissions for old or future rounds, or when no round is active.
    if (this.snapshot.phase !== 'round' || payload.roundNumber !== this.snapshot.roundNumber) {
      return
    }

    const existing = this.snapshot.players.find((player) => player.id === playerId)
    if (!existing) {
      return
    }

    const previousRoundScore =
      existing.submittedRound === payload.roundNumber && existing.roundScore !== null
        ? existing.roundScore
        : 0
    const nextRoundScore = Math.max(previousRoundScore, payload.score)
    const shouldReplaceSubmission =
      existing.submittedRound !== payload.roundNumber ||
      existing.roundScore === null ||
      payload.score >= existing.roundScore

    const nextSubmission: RoundResultEntry = shouldReplaceSubmission
      ? {
          score: payload.score,
          deltaE: payload.deltaE,
          foundHex: payload.foundHex,
          attempts: payload.attempts,
          ...(payload.thumbnail !== undefined ? { thumbnail: payload.thumbnail } : {}),
        }
      : (existing.lastSubmission ?? {
          score: payload.score,
          deltaE: payload.deltaE,
          foundHex: payload.foundHex,
          attempts: payload.attempts,
        })

    const nextPlayers = sortPlayersByScore(
      this.snapshot.players.map((player) => {
        if (player.id !== playerId) {
          return player
        }
        return {
          ...player,
          totalScore: player.totalScore - previousRoundScore + nextRoundScore,
          roundScore: nextRoundScore,
          submittedRound: payload.roundNumber,
          lastSubmission: nextSubmission,
        }
      }),
    )

    this.snapshot = {
      ...this.snapshot,
      players: nextPlayers,
    }
    this.broadcastState()
    this.emit()
  }

  private attachListeners() {
    this.unsubs.push(
      this.transport.onStatus((status) => {
        this.snapshot = {
          ...this.snapshot,
          status,
        }
        if (status === 'connected' && !this.isHost) {
          this.sendHello()
        }
        this.emit()
      }),
    )

    this.unsubs.push(
      this.transport.onPeerJoin((peerId) => {
        if (this.isHost) {
          // Send current state so late joiners immediately sync.
          this.broadcastState(peerId)
        } else {
          this.sendHello(peerId)
        }
      }),
    )

    this.unsubs.push(
      this.transport.onPeerLeave((peerId) => {
        if (this.isHost) {
          const remaining = this.snapshot.players.filter((player) => player.id !== peerId)
          if (remaining.length !== this.snapshot.players.length) {
            this.snapshot = {
              ...this.snapshot,
              players: remaining,
            }
            this.broadcastState()
            this.emit()
          }
          return
        }

        if (this.snapshot.hostId === peerId) {
          this.snapshot = {
            ...this.snapshot,
            hostLeft: true,
            phase: 'ended',
            roundEndsAt: null,
          }
          this.emit()
        } else {
          const remaining = this.snapshot.players.filter((player) => player.id !== peerId)
          if (remaining.length !== this.snapshot.players.length) {
            this.snapshot = {
              ...this.snapshot,
              players: remaining,
            }
            this.emit()
          }
        }
      }),
    )

    this.unsubs.push(
      this.transport.onMessage((message) => {
        switch (message.type) {
          case 'hello': {
            if (!this.isHost) {
              return
            }
            const nickname = sanitizeNickname(message.payload.nickname)
            const exists = this.snapshot.players.some((player) => player.id === message.from)
            const nextPlayers = exists
              ? this.snapshot.players.map((player) =>
                  player.id === message.from ? { ...player, nickname } : player,
                )
              : [
                  ...this.snapshot.players,
                  {
                    id: message.from,
                    nickname,
                    isHost: false,
                    totalScore: 0,
                    roundScore: null,
                    submittedRound: null,
                    lastSubmission: null,
                  },
                ]
            this.snapshot = {
              ...this.snapshot,
              players: sortPlayersByScore(nextPlayers),
            }
            this.broadcastState()
            this.emit()
            break
          }

          case 'state': {
            if (this.isHost) {
              return
            }
            this.snapshot = {
              ...this.snapshot,
              hostId: message.payload.hostId,
              phase: message.payload.phase,
              roundNumber: message.payload.roundNumber,
              totalRounds: message.payload.totalRounds,
              roundDurationSeconds: message.payload.roundDurationSeconds,
              seed: message.payload.seed,
              roundEndsAt: message.payload.roundEndsAt,
              players: sortPlayersByScore(message.payload.players),
            }
            this.emit()
            break
          }

          case 'start-round': {
            if (this.isHost) {
              return
            }
            this.snapshot = {
              ...this.snapshot,
              hostId: message.from,
              phase: 'round',
              roundNumber: message.payload.roundNumber,
              roundDurationSeconds: message.payload.durationSeconds,
              seed: message.payload.seed,
              roundEndsAt: message.payload.roundEndsAt,
            }
            this.emit()
            break
          }

          case 'submit': {
            if (!this.isHost) {
              return
            }
            this.applySubmission(message.from, message.payload)
            break
          }

          case 'end-round': {
            if (this.isHost) {
              return
            }
            if (message.payload.roundNumber !== this.snapshot.roundNumber) {
              return
            }
            const isFinal = this.snapshot.roundNumber >= this.snapshot.totalRounds
            this.snapshot = {
              ...this.snapshot,
              phase: isFinal ? 'ended' : 'results',
              roundEndsAt: null,
            }
            this.emit()
            break
          }

          case 'next-round': {
            // Host will immediately follow with start-round and state.
            break
          }

          case 'host-left': {
            if (this.isHost) {
              return
            }
            this.snapshot = {
              ...this.snapshot,
              hostLeft: true,
              phase: 'ended',
              roundEndsAt: null,
            }
            this.emit()
            break
          }
        }
      }),
    )
  }

  private emit() {
    for (const listener of this.listeners) {
      listener(this.snapshot)
    }
  }
}
