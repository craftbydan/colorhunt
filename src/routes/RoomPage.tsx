import { Select } from '@base-ui/react/select'
import { Switch } from '@base-ui/react/switch'
import { Toggle } from '@base-ui/react/toggle'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import NumberFlow from '@number-flow/react'
import {
  ArrowLeft,
  Camera,
  CaretDown,
  Check,
  Play,
  SignOut,
  SkipForward,
  Trophy,
  WarningCircle,
  WifiSlash,
} from '@phosphor-icons/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { PhotoCapture, type CapturedPhoto } from '../components/PhotoCapture'
import { ResultsPanel } from '../components/ResultsPanel'
import { ReticlePicker, type PickedColor } from '../components/ReticlePicker'
import { RoomShare } from '../components/RoomShare'
import { Scoreboard } from '../components/Scoreboard'
import type { RoundRecord } from '../db/db'
import { saveRound } from '../db/rounds-repo'
import { getNickname } from '../db/settings-repo'
import { readableTextOn } from '../lib/color'
import type { Hex } from '../lib/hex'
import { getTargetRevealTransition } from '../lib/motion'
import { useOnlineStatus } from '../lib/online'
import { bestAttempt, MAX_ATTEMPTS, scoreAttempt, type Verdict } from '../lib/scoring'
import { targetForSeed } from '../lib/targets'
import { createBroadcastTransport, shouldUseBroadcastTestTransport } from '../net/memory-transport'
import {
  MAX_ROUNDS,
  MAX_THUMBNAIL_BYTES,
  MIN_ROUNDS,
  TIMER_DURATION_OPTIONS,
  estimateDataUrlBytes,
} from '../net/protocol'
import { isRoomCode, normalizeRoomCode, roomUrl } from '../net/room-codes'
import { RoomSession, type RoomSessionSnapshot } from '../net/room-session'
import { createTrysteroTransport } from '../net/trystero-transport'

type RoundStep = 'ready' | 'capture' | 'pick' | 'attempt-result'

interface AttemptResult {
  foundHex: Hex
  foundName: string
  deltaE: number
  score: number
  verdict: Verdict
  cropDataUrl?: string
}

const ROUND_COUNT_OPTIONS = Array.from(
  { length: MAX_ROUNDS - MIN_ROUNDS + 1 },
  (_, index) => MIN_ROUNDS + index,
)

async function toSmallJpegThumbnail(dataUrl: string): Promise<string | undefined> {
  if (!dataUrl) {
    return undefined
  }
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      try {
        const size = 64
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(undefined)
          return
        }
        ctx.drawImage(img, 0, 0, size, size)
        const jpeg = canvas.toDataURL('image/jpeg', 0.6)
        if (estimateDataUrlBytes(jpeg) <= MAX_THUMBNAIL_BYTES) {
          resolve(jpeg)
          return
        }
        const smaller = canvas.toDataURL('image/jpeg', 0.35)
        resolve(estimateDataUrlBytes(smaller) <= MAX_THUMBNAIL_BYTES ? smaller : undefined)
      } catch {
        resolve(undefined)
      }
    }
    img.onerror = () => resolve(undefined)
    img.src = dataUrl
  })
}

export function RoomPage() {
  const prefersReducedMotion = useReducedMotion() ?? false
  const isOnline = useOnlineStatus()
  const navigate = useNavigate()
  const { code: rawCode } = useParams()
  const [searchParams] = useSearchParams()

  const normalizedCode = rawCode ? normalizeRoomCode(rawCode) : ''
  const validCode = isRoomCode(normalizedCode)
  const isHost = searchParams.get('host') === '1'
  const transportParam = searchParams.get('transport')

  const nicknameResult = useLiveQuery(async () => (await getNickname()) ?? null, [])
  const nicknameLoaded = nicknameResult !== undefined
  const resolvedNickname = nicknameResult ?? 'Player'

  const [connectionAttempt, setConnectionAttempt] = useState(0)
  const [snapshot, setSnapshot] = useState<RoomSessionSnapshot | null>(null)
  const sessionRef = useRef<RoomSession | null>(null)

  const [roundStep, setRoundStep] = useState<RoundStep>('ready')
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null)
  const [attempts, setAttempts] = useState<AttemptResult[]>([])
  const [shareThumbnail, setShareThumbnail] = useState(false)
  const [tickNow, setTickNow] = useState<number>(() => Date.now())

  const lastSeenRoundRef = useRef<number>(0)
  const savedRoundsRef = useRef<Set<number>>(new Set())
  const attemptsRef = useRef<AttemptResult[]>([])

  useEffect(() => {
    attemptsRef.current = attempts
  }, [attempts])

  useEffect(() => {
    if (!validCode || !nicknameLoaded || !isOnline) {
      return undefined
    }

    const transport = shouldUseBroadcastTestTransport()
      ? createBroadcastTransport(normalizedCode)
      : createTrysteroTransport(normalizedCode)

    const session = new RoomSession({
      transport,
      isHost,
      nickname: resolvedNickname,
    })

    sessionRef.current = session
    const unsub = session.subscribe((next) => {
      setSnapshot(next)
    })

    return () => {
      unsub()
      session.dispose()
      transport.leave()
      if (sessionRef.current === session) {
        sessionRef.current = null
      }
    }
    // Reconnect only when room identity, role, nickname load, online state, or explicit retry changes.
  }, [
    validCode,
    normalizedCode,
    isHost,
    nicknameLoaded,
    resolvedNickname,
    isOnline,
    connectionAttempt,
  ])

  // Reset per-round local state whenever a new round starts.
  useEffect(() => {
    const roundNumber = snapshot?.roundNumber ?? 0
    if (
      snapshot?.phase === 'round' &&
      roundNumber > 0 &&
      roundNumber !== lastSeenRoundRef.current
    ) {
      lastSeenRoundRef.current = roundNumber
      setRoundStep('ready')
      setPhoto(null)
      setAttempts([])
      attemptsRef.current = []
    }
  }, [snapshot?.phase, snapshot?.roundNumber])

  // Countdown timer synced to host's roundEndsAt timestamp.
  useEffect(() => {
    const endsAt = snapshot?.roundEndsAt
    if (snapshot?.phase !== 'round' || !endsAt) {
      return undefined
    }

    const id = window.setInterval(() => {
      setTickNow(Date.now())
    }, 250)
    return () => {
      window.clearInterval(id)
    }
  }, [snapshot?.phase, snapshot?.roundEndsAt])

  const remainingSeconds =
    snapshot?.phase === 'round' && snapshot.roundEndsAt
      ? Math.max(0, Math.ceil((snapshot.roundEndsAt - tickNow) / 1000))
      : null

  const persistFriendsRound = useCallback(
    async (roundNumber: number, seed: string, roundAttempts: AttemptResult[]) => {
      if (roundNumber < 1 || savedRoundsRef.current.has(roundNumber)) {
        return
      }
      savedRoundsRef.current.add(roundNumber)
      const target = targetForSeed(seed)
      const winner = bestAttempt(roundAttempts)
      const record: RoundRecord = winner
        ? {
            id: `r-${crypto.randomUUID()}`,
            mode: 'friends',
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
        : {
            id: `r-${crypto.randomUUID()}`,
            mode: 'friends',
            targetHex: target.hex,
            targetName: target.name,
            foundHex: '#000000',
            foundName: 'No photo',
            deltaE: 100,
            score: 0,
            verdict: 'Way off',
            attempts: 0,
            playedAt: Date.now(),
          }
      try {
        await saveRound(record)
      } catch (error) {
        console.warn('Could not save friends round record', error)
      }
    },
    [],
  )

  // Save one RoundRecord when a friends round ends for this player.
  useEffect(() => {
    if (
      !snapshot ||
      snapshot.hostLeft ||
      (snapshot.phase !== 'results' && snapshot.phase !== 'ended') ||
      snapshot.roundNumber < 1 ||
      !snapshot.seed
    ) {
      return
    }
    void persistFriendsRound(snapshot.roundNumber, snapshot.seed, attemptsRef.current)
  }, [snapshot, persistFriendsRound])

  const shareUrl = useMemo(() => {
    if (!validCode) {
      return ''
    }
    const base = roomUrl(normalizedCode)
    return transportParam === 'memory' ? `${base}?transport=memory` : base
  }, [validCode, normalizedCode, transportParam])

  const currentSeed = snapshot?.seed ?? null
  const currentTarget = useMemo(() => {
    if (!currentSeed) {
      return null
    }
    return targetForSeed(currentSeed)
  }, [currentSeed])

  const revealTransition = getTargetRevealTransition(prefersReducedMotion)

  function handleRetry() {
    setSnapshot(null)
    setConnectionAttempt((prev) => prev + 1)
  }

  function handleLeaveRoom() {
    sessionRef.current?.leave()
    const path = transportParam === 'memory' ? '/friends?transport=memory' : '/friends'
    void navigate(path)
  }

  function handlePhotoCaptured(captured: CapturedPhoto) {
    setPhoto(captured)
    setRoundStep('pick')
  }

  async function handleColorPicked(picked: PickedColor) {
    if (!currentTarget || !sessionRef.current) {
      return
    }
    const scored = scoreAttempt(currentTarget.hex, picked.hex)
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
    setRoundStep('attempt-result')

    const best = bestAttempt(nextAttempts) ?? nextAttempt
    let thumbnail: string | undefined
    if (shareThumbnail && best.cropDataUrl) {
      thumbnail = await toSmallJpegThumbnail(best.cropDataUrl)
    }

    const submitted = sessionRef.current.submit({
      score: best.score,
      deltaE: best.deltaE,
      foundHex: best.foundHex,
      attempts: nextAttempts.length,
      thumbnail,
      includeThumbnail: shareThumbnail,
    })

    if (submitted) {
      toast.success('Score shared')
    }
  }

  if (!validCode) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-start gap-4 py-10">
        <h1 className="font-display text-3xl font-bold text-text">Invalid room code</h1>
        <p className="text-text-muted">Enter a 5-character room code to join a game.</p>
        <Link
          to="/friends"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text"
        >
          <ArrowLeft className="h-4 w-4" weight="bold" aria-hidden="true" />
          Back to friends
        </Link>
      </section>
    )
  }

  if (!isOnline) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-start gap-4 py-10">
        <div className="flex items-center gap-2 text-text-muted">
          <WifiSlash className="h-6 w-6" weight="bold" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-text">Room {normalizedCode}</h1>
        </div>
        <p role="alert" className="text-text-muted">
          You&apos;re offline. Multiplayer needs a connection.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/solo"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text"
          >
            Play solo
          </Link>
          <Link
            to="/friends"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface-raised"
          >
            <ArrowLeft className="h-4 w-4" weight="bold" aria-hidden="true" />
            Back to friends
          </Link>
        </div>
      </section>
    )
  }

  if (snapshot?.hostLeft) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-start gap-4 py-10">
        <h1 className="font-display text-3xl font-bold text-text">The host left the room.</h1>
        <p className="text-text-muted">You can head home or start a new room with your friends.</p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text"
          >
            Go home
          </Link>
          <Link
            to="/friends"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface-raised"
          >
            Play with friends
          </Link>
        </div>
      </section>
    )
  }

  if (!snapshot || snapshot.status === 'connecting') {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-4 py-14 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-text-muted">
          Room {normalizedCode}
        </p>
        <h1 className="font-display text-3xl font-bold text-text">Connecting to room…</h1>
        <p className="text-sm text-text-muted">
          Finding your friends peer-to-peer. This usually takes a few seconds.
        </p>
        <button
          type="button"
          onClick={handleLeaveRoom}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface-raised"
        >
          Cancel
        </button>
      </section>
    )
  }

  if (snapshot.status === 'failed') {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-start gap-4 py-10">
        <div className="flex items-center gap-2 text-danger">
          <WarningCircle className="h-6 w-6" weight="bold" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-text">Connection failed</h1>
        </div>
        <p className="text-text-muted">
          Couldn&apos;t connect to the room. Check your connection and try again.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={handleLeaveRoom}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface-raised"
          >
            Leave room
          </button>
        </div>
      </section>
    )
  }

  const best = bestAttempt(attempts)
  const latestAttempt = attempts[attempts.length - 1]
  const winner = snapshot.players[0]
  const roundWinner = [...snapshot.players].sort(
    (a, b) => (b.roundScore ?? -1) - (a.roundScore ?? -1),
  )[0]

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight text-text">
            Room <span className="font-mono tracking-[0.1em]">{normalizedCode}</span>
          </h1>
          {snapshot.roundNumber > 0 ? (
            <span className="rounded-full border border-border bg-surface-raised px-3 py-1 font-mono text-xs font-medium text-text-muted">
              Round {snapshot.roundNumber} / {snapshot.totalRounds}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={handleLeaveRoom}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong px-4 py-2 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-raised"
        >
          <SignOut className="h-4 w-4" weight="bold" aria-hidden="true" />
          Leave room
        </button>
      </div>

      {snapshot.phase === 'lobby' ? (
        <div className="flex flex-col gap-6">
          <RoomShare code={normalizedCode} shareUrl={shareUrl} />

          <Scoreboard
            players={snapshot.players}
            selfId={snapshot.selfId}
            heading="Players in room"
          />

          {snapshot.isHost ? (
            <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface-raised p-4 sm:p-6">
              <h2 className="font-display text-lg font-bold text-text">Game settings</h2>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-text" id="rounds-select-label">
                    Rounds
                  </span>
                  <Select.Root
                    value={String(snapshot.totalRounds)}
                    onValueChange={(value) => {
                      if (!value) {
                        return
                      }
                      const parsed = Number.parseInt(value, 10)
                      if (!Number.isNaN(parsed)) {
                        sessionRef.current?.setSettings({ totalRounds: parsed })
                      }
                    }}
                  >
                    <Select.Trigger
                      aria-labelledby="rounds-select-label"
                      className="inline-flex min-h-11 w-full items-center justify-between rounded-lg border border-border-strong bg-surface px-3 py-2 font-mono text-sm font-semibold text-text"
                    >
                      <Select.Value />
                      <Select.Icon>
                        <CaretDown className="h-4 w-4" weight="bold" aria-hidden="true" />
                      </Select.Icon>
                    </Select.Trigger>
                    <Select.Portal>
                      <Select.Positioner sideOffset={6} className="z-50">
                        <Select.Popup className="max-h-60 min-w-[var(--anchor-width)] overflow-auto rounded-xl border border-border bg-surface-raised p-1 shadow-lg">
                          {ROUND_COUNT_OPTIONS.map((count) => (
                            <Select.Item
                              key={count}
                              value={String(count)}
                              className="flex min-h-10 cursor-pointer items-center justify-between rounded-lg px-3 py-2 font-mono text-sm font-medium text-text outline-none data-[highlighted]:bg-surface-sunken"
                            >
                              <Select.ItemText>{count}</Select.ItemText>
                              <Select.ItemIndicator>
                                <Check className="h-4 w-4" weight="bold" aria-hidden="true" />
                              </Select.ItemIndicator>
                            </Select.Item>
                          ))}
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-text" id="timer-group-label">
                    Round timer
                  </span>
                  <ToggleGroup
                    aria-labelledby="timer-group-label"
                    value={[String(snapshot.roundDurationSeconds)]}
                    onValueChange={(values) => {
                      const picked = values[0]
                      if (!picked) {
                        return
                      }
                      const parsed = Number.parseInt(picked, 10)
                      if (!Number.isNaN(parsed)) {
                        sessionRef.current?.setSettings({ roundDurationSeconds: parsed })
                      }
                    }}
                    className="inline-flex gap-2"
                  >
                    {TIMER_DURATION_OPTIONS.map((seconds) => (
                      <Toggle
                        key={seconds}
                        value={String(seconds)}
                        aria-label={`${seconds} seconds`}
                        className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 font-mono text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken data-[pressed]:border-accent data-[pressed]:bg-accent data-[pressed]:text-accent-text"
                      >
                        {seconds} s
                      </Toggle>
                    ))}
                  </ToggleGroup>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => sessionRef.current?.startRound()}
                  className="inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
                >
                  <Play className="h-5 w-5" weight="fill" aria-hidden="true" />
                  Start game
                </button>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-border bg-surface-raised px-4 py-3 text-sm text-text-muted">
              Waiting for the host to start the game…
            </p>
          )}
        </div>
      ) : null}

      {snapshot.phase === 'round' && currentTarget ? (
        <div className="flex flex-col gap-6">
          <div
            className="-mx-4 flex min-h-64 flex-col items-center justify-center gap-3 px-6 py-10 text-center sm:-mx-6 md:mx-0 md:rounded-3xl"
            style={{ backgroundColor: currentTarget.hex, color: readableTextOn(currentTarget.hex) }}
            data-testid="room-target-swatch"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em]">
              Round {snapshot.roundNumber} target
            </p>
            <motion.h2
              key={`${snapshot.roundNumber}-${snapshot.seed}`}
              initial={prefersReducedMotion ? false : { y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={revealTransition}
              className="font-display text-[var(--text-target)] leading-[1.02] font-bold tracking-tight"
              data-testid="room-target-name"
            >
              {currentTarget.name}
            </motion.h2>
            <p className="font-mono text-lg font-medium">{currentTarget.hex}</p>
            {remainingSeconds !== null ? (
              <p
                className="font-mono text-base font-semibold tabular-nums"
                role="timer"
                aria-live="off"
              >
                <NumberFlow value={remainingSeconds} animated={!prefersReducedMotion} /> s left
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-raised p-4">
            <p className="text-xs text-text-muted">
              Only your score and the colour you picked are shared. Photos stay on your device.
            </p>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="share-thumbnail-switch" className="text-sm font-medium text-text">
                Share a small photo thumbnail
              </label>
              <Switch.Root
                id="share-thumbnail-switch"
                checked={shareThumbnail}
                onCheckedChange={setShareThumbnail}
                className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-border-strong bg-surface-sunken p-0.5 transition-colors data-[checked]:border-accent data-[checked]:bg-accent"
              >
                <Switch.Thumb className="block h-5 w-5 rounded-full bg-white shadow transition-transform data-[checked]:translate-x-5" />
              </Switch.Root>
            </div>
          </div>

          {roundStep === 'ready' ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setRoundStep('capture')}
                className="inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
              >
                <Camera className="h-5 w-5" weight="bold" aria-hidden="true" />
                Take a photo
              </button>
              {snapshot.isHost ? (
                <button
                  type="button"
                  onClick={() => sessionRef.current?.endRound()}
                  className="inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl border border-border-strong px-5 py-3 text-base font-semibold text-text hover:bg-surface-raised"
                >
                  End round
                </button>
              ) : null}
            </div>
          ) : null}

          {roundStep === 'capture' ? (
            <PhotoCapture
              onPhoto={handlePhotoCaptured}
              onCancel={() => {
                setRoundStep(attempts.length > 0 ? 'attempt-result' : 'ready')
              }}
            />
          ) : null}

          {roundStep === 'pick' && photo ? (
            <ReticlePicker
              photoUrl={photo.url}
              onConfirm={(picked) => void handleColorPicked(picked)}
              onRetake={() => setRoundStep('capture')}
            />
          ) : null}

          {roundStep === 'attempt-result' && latestAttempt ? (
            <ResultsPanel
              targetHex={currentTarget.hex}
              targetName={currentTarget.name}
              foundHex={latestAttempt.foundHex}
              foundName={latestAttempt.foundName}
              deltaE={latestAttempt.deltaE}
              score={latestAttempt.score}
              verdict={latestAttempt.verdict}
              cropDataUrl={latestAttempt.cropDataUrl}
              attemptNumber={attempts.length}
              maxAttempts={MAX_ATTEMPTS}
              bestScore={best?.score ?? latestAttempt.score}
              isRoundOver={attempts.length >= MAX_ATTEMPTS}
              mode="friends"
              nickname={resolvedNickname}
              onTryAgain={
                attempts.length < MAX_ATTEMPTS ? () => setRoundStep('capture') : undefined
              }
              onFinishRound={() => {
                if (snapshot.isHost) {
                  sessionRef.current?.endRound()
                } else {
                  toast.success('Waiting for the round to end')
                }
              }}
              onNewRound={
                snapshot.isHost && attempts.length >= MAX_ATTEMPTS
                  ? () => sessionRef.current?.endRound()
                  : undefined
              }
            />
          ) : null}

          <Scoreboard
            players={snapshot.players}
            selfId={snapshot.selfId}
            currentRound={snapshot.roundNumber}
            heading="Live scoreboard"
          />
        </div>
      ) : null}

      {snapshot.phase === 'results' ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface-raised p-6 text-center">
            <Trophy className="h-9 w-9 text-accent" weight="fill" aria-hidden="true" />
            <h2 className="font-display text-3xl font-bold text-text">
              Round {snapshot.roundNumber} complete
            </h2>
            {roundWinner && (roundWinner.roundScore ?? 0) > 0 ? (
              <p className="text-text-muted">
                Winner: <strong className="text-text">{roundWinner.nickname}</strong> with{' '}
                <span className="font-mono font-semibold text-text">{roundWinner.roundScore}</span>{' '}
                points
              </p>
            ) : (
              <p className="text-text-muted">No scores submitted this round.</p>
            )}
          </div>

          <Scoreboard
            players={snapshot.players}
            selfId={snapshot.selfId}
            currentRound={snapshot.roundNumber}
            showRoundScore={true}
            heading="Round results"
          />

          {snapshot.isHost ? (
            <div>
              <button
                type="button"
                onClick={() => sessionRef.current?.nextRound()}
                className="inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
              >
                <SkipForward className="h-5 w-5" weight="bold" aria-hidden="true" />
                {snapshot.roundNumber >= snapshot.totalRounds ? 'See final results' : 'Next round'}
              </button>
            </div>
          ) : (
            <p className="text-sm text-text-muted">Waiting for the host to start the next round…</p>
          )}
        </div>
      ) : null}

      {snapshot.phase === 'ended' ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface-raised p-6 text-center">
            <Trophy className="h-10 w-10 text-accent" weight="fill" aria-hidden="true" />
            <h2 className="font-display text-3xl font-bold text-text">Game over</h2>
            {winner ? (
              <p className="text-lg text-text-muted">
                Winner: <strong className="text-text">{winner.nickname}</strong> with{' '}
                <span className="font-mono font-bold text-text">{winner.totalScore}</span> points
              </p>
            ) : null}
          </div>

          <Scoreboard
            players={snapshot.players}
            selfId={snapshot.selfId}
            heading="Final scoreboard"
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-text"
            >
              Back to friends
            </button>
            <Link
              to="/history"
              className="inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl border border-border-strong px-5 py-3 text-base font-semibold text-text hover:bg-surface-raised"
            >
              View history
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  )
}
