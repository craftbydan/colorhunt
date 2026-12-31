import NumberFlow from '@number-flow/react'
import {
  ArrowsClockwise,
  Camera,
  Clock,
  Flame,
  Users,
  WarningCircle,
  WifiSlash,
} from '@phosphor-icons/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ColorSwatch } from 'react-aria-components'
import { toast } from 'sonner'
import { PhotoCapture, type CapturedPhoto } from '../components/PhotoCapture'
import { ResultsPanel } from '../components/ResultsPanel'
import { ReticlePicker, type PickedColor } from '../components/ReticlePicker'
import { ShareResultButton } from '../components/ShareResultButton'
import { type RoundRecord } from '../db/db'
import { getDailyRound, listDailyKeys, saveRound } from '../db/rounds-repo'
import { getNickname } from '../db/settings-repo'
import { readableTextOn } from '../lib/color'
import type { Hex } from '../lib/hex'
import {
  getNumberFlowTiming,
  getScoreboardReorderTransition,
  getSwatchSlideTransition,
  getTargetRevealTransition,
} from '../lib/motion'
import { useOnlineStatus } from '../lib/online'
import { bestAttempt, MAX_ATTEMPTS, scoreAttempt, type Verdict } from '../lib/scoring'
import { computeStreak } from '../lib/streaks'
import { dailyTarget, msUntilNextUtcDay, utcDateKey } from '../lib/targets'
import { dailyRoomId, DailySession, type DailySessionSnapshot } from '../net/daily-session'
import { createBroadcastTransport, shouldUseBroadcastTestTransport } from '../net/memory-transport'
import type { RoomTransport, StatusHandler, Unsubscribe } from '../net/transport'
import { createTrysteroTransport } from '../net/trystero-transport'

type DailyStep = 'idle' | 'capture' | 'pick' | 'attempt-result'

interface AttemptResult {
  foundHex: Hex
  foundName: string
  deltaE: number
  score: number
  verdict: Verdict
  cropDataUrl?: string
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0')
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

function shouldForceFailTransport(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  const params = new URLSearchParams(window.location.search)
  return params.get('transport') === 'fail'
}

function createFailingTransport(): RoomTransport {
  const selfId = `offline-${crypto.randomUUID().slice(0, 8)}`
  const statusHandlers = new Set<StatusHandler>()
  return {
    selfId,
    send() {
      // No-op while disconnected.
    },
    onMessage(): Unsubscribe {
      return () => {}
    },
    onPeerJoin(): Unsubscribe {
      return () => {}
    },
    onPeerLeave(): Unsubscribe {
      return () => {}
    },
    onStatus(handler: StatusHandler): Unsubscribe {
      statusHandlers.add(handler)
      handler('failed')
      return () => {
        statusHandlers.delete(handler)
      }
    },
    leave() {
      statusHandlers.clear()
    },
  }
}

export function DailyPage() {
  const prefersReducedMotion = useReducedMotion() ?? false
  const isOnline = useOnlineStatus()
  const [now, setNow] = useState<Date>(() => new Date())
  const [step, setStep] = useState<DailyStep>('idle')
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null)
  const [attempts, setAttempts] = useState<AttemptResult[]>([])
  const [localSavedRound, setLocalSavedRound] = useState<RoundRecord | null>(null)
  const [connectionAttempt, setConnectionAttempt] = useState(0)
  const [liveSnapshot, setLiveSnapshot] = useState<DailySessionSnapshot | null>(null)

  const sessionRef = useRef<DailySession | null>(null)
  const savedKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => {
      window.clearInterval(id)
    }
  }, [])

  const dateKey = utcDateKey(now)
  const target = dailyTarget(now)
  const textColor = readableTextOn(target.hex)
  const countdown = formatCountdown(msUntilNextUtcDay(now))
  const revealTransition = getTargetRevealTransition(prefersReducedMotion)
  const swatchTransition = getSwatchSlideTransition(prefersReducedMotion)
  const reorderTransition = getScoreboardReorderTransition(prefersReducedMotion)
  const numberFlowTiming = getNumberFlowTiming(prefersReducedMotion)

  const storedNickname = useLiveQuery(() => getNickname(), [])
  const nickname = storedNickname ?? 'Player'
  const dbTodayRound = useLiveQuery(() => getDailyRound(dateKey), [dateKey])
  const dbDailyKeys = useLiveQuery(() => listDailyKeys(), [])

  const todayRound =
    dbTodayRound !== undefined
      ? dbTodayRound
      : localSavedRound?.dailyKey === dateKey
        ? localSavedRound
        : undefined

  const effectiveDailyKeys = (() => {
    const keys = new Set<string>(dbDailyKeys ?? [])
    if (localSavedRound?.dailyKey) {
      keys.add(localSavedRound.dailyKey)
    }
    if (todayRound?.dailyKey) {
      keys.add(todayRound.dailyKey)
    }
    return [...keys]
  })()

  const streak = computeStreak(effectiveDailyKeys, dateKey)
  const best = bestAttempt(attempts)
  const latestAttempt = attempts[attempts.length - 1]
  const hasPlayedToday = todayRound !== undefined
  const todayScore = todayRound?.score ?? null
  const todayFoundHex = todayRound?.foundHex ?? null

  // Reset in-progress play state if UTC midnight rolls over.
  const prevDateKeyRef = useRef(dateKey)
  useEffect(() => {
    if (prevDateKeyRef.current !== dateKey) {
      prevDateKeyRef.current = dateKey
      savedKeyRef.current = null
      setStep('idle')
      setPhoto(null)
      setAttempts([])
      setLocalSavedRound(null)
    }
  }, [dateKey])

  // Connect to today's live global room (never blocks daily play).
  useEffect(() => {
    if (!isOnline) {
      return undefined
    }

    const roomId = dailyRoomId(dateKey)
    let transport: RoomTransport
    try {
      if (shouldForceFailTransport()) {
        transport = createFailingTransport()
      } else if (shouldUseBroadcastTestTransport()) {
        transport = createBroadcastTransport(roomId)
      } else {
        transport = createTrysteroTransport(roomId)
      }
    } catch {
      transport = createFailingTransport()
    }

    const session = new DailySession({
      transport,
      dailyKey: dateKey,
      nickname,
      initialScore:
        todayScore !== null && todayFoundHex !== null
          ? { score: todayScore, foundHex: todayFoundHex }
          : undefined,
    })

    sessionRef.current = session
    const unsub = session.subscribe((next) => {
      setLiveSnapshot(next)
    })

    return () => {
      unsub()
      session.dispose()
      transport.leave()
      if (sessionRef.current === session) {
        sessionRef.current = null
      }
    }
    // Reconnect only when UTC day, online state, or explicit Retry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, isOnline, connectionAttempt])

  // Sync nickname updates to active live session.
  useEffect(() => {
    sessionRef.current?.setNickname(nickname)
  }, [nickname])

  // Broadcast saved score when loaded from Dexie or completed locally.
  useEffect(() => {
    if (todayScore !== null && todayFoundHex !== null) {
      sessionRef.current?.publishScore(todayScore, todayFoundHex)
    }
  }, [todayScore, todayFoundHex])

  const persistDailyRound = useCallback(
    async (roundAttempts: AttemptResult[]) => {
      if (savedKeyRef.current === dateKey || hasPlayedToday) {
        return
      }
      const winner = bestAttempt(roundAttempts)
      if (!winner) {
        return
      }
      savedKeyRef.current = dateKey
      const record: RoundRecord = {
        id: `r-${crypto.randomUUID()}`,
        mode: 'daily',
        dailyKey: dateKey,
        targetHex: target.hex,
        targetName: target.name,
        foundHex: winner.foundHex,
        foundName: winner.foundName,
        deltaE: winner.deltaE,
        score: winner.score,
        verdict: winner.verdict,
        attempts: roundAttempts.length,
        playedAt: Date.now(),
      }
      setLocalSavedRound(record)
      sessionRef.current?.publishScore(winner.score, winner.foundHex)
      try {
        await saveRound(record)
      } catch (error) {
        console.warn('Could not save daily round record', error)
        toast.error("Couldn't save today's result to this device.")
      }
    },
    [dateKey, hasPlayedToday, target.hex, target.name],
  )

  function handleStartPlay() {
    if (hasPlayedToday) {
      return
    }
    setAttempts([])
    setPhoto(null)
    setStep('capture')
  }

  function handlePhotoCaptured(captured: CapturedPhoto) {
    setPhoto(captured)
    setStep('pick')
  }

  function handleColorPicked(picked: PickedColor) {
    const scored = scoreAttempt(target.hex, picked.hex)
    const nextAttempt: AttemptResult = {
      foundHex: picked.hex,
      foundName: picked.name,
      deltaE: scored.deltaE,
      score: scored.score,
      verdict: scored.verdict,
      cropDataUrl: picked.cropDataUrl,
    }
    const nextAttempts = [...attempts, nextAttempt]
    setAttempts(nextAttempts)

    if (nextAttempts.length >= MAX_ATTEMPTS) {
      void persistDailyRound(nextAttempts)
      setStep('idle')
      return
    }
    setStep('attempt-result')
  }

  function handleTryAgain() {
    if (attempts.length >= MAX_ATTEMPTS || hasPlayedToday) {
      return
    }
    setStep('capture')
  }

  function handleFinishRound() {
    void persistDailyRound(attempts)
    setStep('idle')
  }

  function handleRetryConnection() {
    setConnectionAttempt((prev) => prev + 1)
  }

  const players = liveSnapshot?.players ?? []
  const connectionStatus = liveSnapshot?.status ?? 'connecting'
  const selfId = liveSnapshot?.selfId ?? ''

  return (
    <section className="flex flex-col gap-6">
      <div
        className="-mx-4 flex min-h-80 flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:-mx-6 md:mx-0 md:rounded-3xl"
        style={{ backgroundColor: target.hex, color: textColor }}
        data-testid="daily-target-swatch"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em]">
          Daily colour · {dateKey} UTC
        </p>
        <motion.h1
          key={dateKey}
          initial={prefersReducedMotion ? false : { y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={revealTransition}
          className="font-display text-[var(--text-target)] leading-[1.02] font-bold tracking-tight"
        >
          {target.name}
        </motion.h1>
        <p className="font-mono text-lg font-medium">{target.hex}</p>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-surface-raised p-5 sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:justify-start">
          <p
            className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-text tabular-nums"
            data-testid="daily-streak"
            aria-label={`Streak: ${streak.current} days`}
          >
            <Flame className="h-4 w-4 text-accent" weight="fill" aria-hidden="true" />
            Streak:{' '}
            <NumberFlow
              value={streak.current}
              animated={!prefersReducedMotion}
              transformTiming={numberFlowTiming.transformTiming}
              spinTiming={numberFlowTiming.spinTiming}
              opacityTiming={numberFlowTiming.opacityTiming}
            />{' '}
            days
          </p>
          <p className="font-mono text-sm font-medium text-text-muted tabular-nums">
            Longest: {streak.longest}
          </p>
        </div>

        <p className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-text tabular-nums">
          <Clock className="h-4 w-4 text-text-muted" weight="bold" aria-hidden="true" />
          Next colour in {countdown}
        </p>
      </div>

      {hasPlayedToday && todayRound ? (
        <div
          className="flex flex-col gap-5 rounded-2xl border border-border bg-surface-raised p-5 sm:p-6"
          data-testid="daily-completed-card"
        >
          <div className="flex flex-col items-center gap-1.5 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
              Today&apos;s result
            </p>
            <div className="flex items-baseline justify-center gap-2">
              <span
                className="font-mono text-[var(--text-score)] leading-none font-bold text-text tabular-nums"
                data-testid="daily-score"
              >
                <NumberFlow
                  value={todayRound.score}
                  animated={!prefersReducedMotion}
                  transformTiming={numberFlowTiming.transformTiming}
                  spinTiming={numberFlowTiming.spinTiming}
                  opacityTiming={numberFlowTiming.opacityTiming}
                />
              </span>
              <span className="text-base font-medium text-text-muted">out of 100</span>
            </div>
            <p className="font-display text-2xl font-bold text-text">{todayRound.verdict}</p>
            <p className="font-mono text-xs font-medium text-text-muted">
              ΔE {todayRound.deltaE.toFixed(1)} · {todayRound.attempts}{' '}
              {todayRound.attempts === 1 ? 'attempt' : 'attempts'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 overflow-x-clip sm:gap-4">
            <motion.div
              initial={prefersReducedMotion ? false : { x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={swatchTransition}
              className="relative min-h-32 overflow-hidden rounded-xl border border-border"
            >
              <ColorSwatch
                color={todayRound.targetHex}
                aria-label={`Target colour ${todayRound.targetName} ${todayRound.targetHex}`}
                className="absolute inset-0 block h-full w-full"
              />
              <div
                className="relative z-10 flex h-full min-h-32 flex-col justify-between p-3"
                style={{ color: readableTextOn(todayRound.targetHex) }}
              >
                <span className="text-xs font-semibold uppercase tracking-wider">Target</span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-display text-sm font-bold sm:text-base">
                    {todayRound.targetName}
                  </span>
                  <span className="font-mono text-xs">{todayRound.targetHex}</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { x: 24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={swatchTransition}
              className="relative min-h-32 overflow-hidden rounded-xl border border-border"
            >
              <ColorSwatch
                color={todayRound.foundHex}
                aria-label={`Found colour ${todayRound.foundName} ${todayRound.foundHex}`}
                className="absolute inset-0 block h-full w-full"
              />
              <div
                className="relative z-10 flex h-full min-h-32 flex-col justify-between p-3"
                style={{ color: readableTextOn(todayRound.foundHex) }}
              >
                <span className="text-xs font-semibold uppercase tracking-wider">Found</span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-display text-sm font-bold sm:text-base">
                    {todayRound.foundName}
                  </span>
                  <span className="font-mono text-xs">{todayRound.foundHex}</span>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <ShareResultButton
              data={{
                targetHex: todayRound.targetHex,
                targetName: todayRound.targetName,
                foundHex: todayRound.foundHex,
                foundName: todayRound.foundName,
                score: todayRound.score,
                verdict: todayRound.verdict,
                mode: 'daily',
                playedAt: todayRound.playedAt,
                nickname,
              }}
            />
            <p className="text-center text-sm font-medium text-text-muted">Come back tomorrow</p>
          </div>
        </div>
      ) : (
        <>
          {step === 'idle' ? (
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
              <p className="text-text-muted">
                One shared colour worldwide each UTC day. Up to {MAX_ATTEMPTS} attempts; your best
                counts.
              </p>
              <button
                type="button"
                onClick={handleStartPlay}
                className="inline-flex min-h-12 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
              >
                <Camera className="h-5 w-5" weight="bold" aria-hidden="true" />
                Play today&apos;s colour
              </button>
            </div>
          ) : null}

          {step === 'capture' ? (
            <PhotoCapture
              onPhoto={handlePhotoCaptured}
              onCancel={() => {
                if (attempts.length > 0) {
                  setStep('attempt-result')
                } else {
                  setStep('idle')
                }
              }}
            />
          ) : null}

          {step === 'pick' && photo ? (
            <ReticlePicker
              photoUrl={photo.url}
              onConfirm={handleColorPicked}
              onRetake={() => setStep('capture')}
            />
          ) : null}

          {step === 'attempt-result' && latestAttempt ? (
            <ResultsPanel
              targetHex={target.hex}
              targetName={target.name}
              foundHex={latestAttempt.foundHex}
              foundName={latestAttempt.foundName}
              deltaE={latestAttempt.deltaE}
              score={latestAttempt.score}
              verdict={latestAttempt.verdict}
              cropDataUrl={latestAttempt.cropDataUrl}
              attemptNumber={attempts.length}
              maxAttempts={MAX_ATTEMPTS}
              bestScore={best?.score ?? latestAttempt.score}
              isRoundOver={false}
              mode="daily"
              nickname={nickname}
              onTryAgain={handleTryAgain}
              onFinishRound={handleFinishRound}
            />
          ) : null}
        </>
      )}

      <section
        aria-label="Live board"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-raised p-4 sm:p-5"
        data-testid="daily-live-board"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-text">Live board</h2>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-text-muted tabular-nums">
            <Users className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
            {!isOnline || connectionStatus === 'failed'
              ? 'Offline'
              : `${players.length} ${players.length === 1 ? 'player' : 'players'} online`}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-text-muted">
          Live players only. This board shows people who are online right now and resets when they
          leave. There is no permanent global leaderboard.
        </p>

        {!isOnline ? (
          <div
            role="status"
            data-testid="daily-offline-message"
            className="flex items-start gap-2 rounded-xl border border-border bg-surface p-4 text-sm text-text"
          >
            <WifiSlash className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" weight="bold" />
            <p>You&apos;re offline. Multiplayer needs a connection.</p>
          </div>
        ) : connectionStatus === 'failed' ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
          >
            <p className="inline-flex items-start gap-2 text-sm text-text">
              <WarningCircle className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" weight="bold" />
              Couldn&apos;t join the live board. You can still play today&apos;s colour.
            </p>
            <button
              type="button"
              onClick={handleRetryConnection}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-border-strong px-4 py-2 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken"
            >
              <ArrowsClockwise className="h-4 w-4" weight="bold" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : (
          <ol className="flex flex-col gap-2">
            {players.map((player, index) => {
              const isSelf = player.id === selfId
              return (
                <motion.li
                  key={player.id}
                  layout={!prefersReducedMotion}
                  transition={reorderTransition}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                    isSelf ? 'border-accent bg-surface' : 'border-border bg-surface'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-5 shrink-0 font-mono text-sm font-semibold text-text-muted tabular-nums">
                      {index + 1}
                    </span>

                    {player.foundHex ? (
                      <ColorSwatch
                        color={player.foundHex}
                        aria-label={`${player.nickname} picked ${player.foundHex}`}
                        className="h-7 w-7 shrink-0 rounded-md border border-border"
                      />
                    ) : null}

                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-text">
                        {player.nickname}
                      </span>
                      {isSelf ? (
                        <span className="text-xs font-medium text-text-muted">(you)</span>
                      ) : null}
                    </div>
                  </div>

                  <span className="shrink-0 font-mono text-lg font-bold text-text tabular-nums">
                    {player.score !== null ? (
                      <NumberFlow
                        value={player.score}
                        animated={!prefersReducedMotion}
                        transformTiming={numberFlowTiming.transformTiming}
                        spinTiming={numberFlowTiming.spinTiming}
                        opacityTiming={numberFlowTiming.opacityTiming}
                      />
                    ) : (
                      <span className="text-xs font-medium text-text-muted">Not played</span>
                    )}
                  </span>
                </motion.li>
              )
            })}
          </ol>
        )}
      </section>
    </section>
  )
}
