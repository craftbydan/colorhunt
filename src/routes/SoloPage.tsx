import { Camera, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PhotoCapture, type CapturedPhoto } from '../components/PhotoCapture'
import { ResultsPanel } from '../components/ResultsPanel'
import { ReticlePicker, type PickedColor } from '../components/ReticlePicker'
import { type RoundRecord } from '../db/db'
import { saveRound } from '../db/rounds-repo'
import { readableTextOn } from '../lib/color'
import type { Hex } from '../lib/hex'
import { bestAttempt, MAX_ATTEMPTS, scoreAttempt, type Verdict } from '../lib/scoring'
import { randomSeed, targetForSeed } from '../lib/targets'

type SoloStep = 'target' | 'capture' | 'pick' | 'attempt-result' | 'summary'
type TimerOption = 0 | 30 | 60
type RoundEndReason = 'time-up' | 'finished' | 'max-attempts'

interface AttemptResult {
  foundHex: Hex
  foundName: string
  deltaE: number
  score: number
  verdict: Verdict
  cropDataUrl?: string
}

const TIMER_OPTIONS: { value: TimerOption; label: string }[] = [
  { value: 0, label: 'Off' },
  { value: 30, label: '30 s' },
  { value: 60, label: '60 s' },
]

export function SoloPage() {
  const [seed, setSeed] = useState<string>(() => randomSeed())
  const [step, setStep] = useState<SoloStep>('target')
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null)
  const [attempts, setAttempts] = useState<AttemptResult[]>([])
  const [timerOption, setTimerOption] = useState<TimerOption>(0)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null)
  const [roundActive, setRoundActive] = useState(false)
  const [roundEndReason, setRoundEndReason] = useState<RoundEndReason | undefined>(undefined)

  const savedRef = useRef(false)
  const attemptsRef = useRef<AttemptResult[]>(attempts)
  const remainingRef = useRef<number>(0)
  const target = targetForSeed(seed)
  const textColor = readableTextOn(target.hex)
  const best = bestAttempt(attempts)
  const latestAttempt = attempts[attempts.length - 1]

  useEffect(() => {
    attemptsRef.current = attempts
  }, [attempts])

  const persistRound = useCallback(
    async (roundAttempts: AttemptResult[]) => {
      if (savedRef.current) {
        return
      }
      savedRef.current = true
      const winner = bestAttempt(roundAttempts)
      const record: RoundRecord = winner
        ? {
            id: `r-${crypto.randomUUID()}`,
            mode: 'solo',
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
            mode: 'solo',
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
        console.warn('Could not save round record', error)
      }
    },
    [target.hex, target.name],
  )

  useEffect(() => {
    if (!roundActive || timerOption === 0) {
      return undefined
    }
    const timerId = window.setInterval(() => {
      const next = remainingRef.current - 1
      if (next <= 0) {
        window.clearInterval(timerId)
        remainingRef.current = 0
        setRemainingSeconds(0)
        setRoundActive(false)
        setRoundEndReason('time-up')
        setStep('summary')
        void persistRound(attemptsRef.current)
        return
      }
      remainingRef.current = next
      setRemainingSeconds(next)
    }, 1000)
    return () => {
      window.clearInterval(timerId)
    }
  }, [roundActive, timerOption, persistRound])

  function handleStartRound() {
    savedRef.current = false
    attemptsRef.current = []
    remainingRef.current = timerOption
    setAttempts([])
    setPhoto(null)
    setRoundEndReason(undefined)
    setRoundActive(true)
    setRemainingSeconds(timerOption > 0 ? timerOption : null)
    setStep('capture')
  }

  function handleNewRound() {
    savedRef.current = false
    attemptsRef.current = []
    remainingRef.current = 0
    setSeed(randomSeed())
    setStep('target')
    setPhoto(null)
    setAttempts([])
    setRoundActive(false)
    setRemainingSeconds(null)
    setRoundEndReason(undefined)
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
      setRoundActive(false)
      setRoundEndReason('max-attempts')
      void persistRound(nextAttempts)
    }
    setStep('attempt-result')
  }

  function handleTryAgain() {
    if (attempts.length >= MAX_ATTEMPTS) {
      return
    }
    setStep('capture')
  }

  function handleFinishRound() {
    setRoundActive(false)
    setRoundEndReason('finished')
    setStep('summary')
    void persistRound(attempts)
  }

  function handleSeeResult() {
    setStep('summary')
  }

  const summaryAttempt: AttemptResult = best ?? {
    foundHex: '#000000',
    foundName: 'No photo',
    deltaE: 100,
    score: 0,
    verdict: 'Way off',
  }

  return (
    <section className="flex flex-col gap-6">
      <div
        className="-mx-4 flex min-h-72 flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:-mx-6 md:mx-0 md:rounded-2xl"
        style={{ backgroundColor: target.hex, color: textColor }}
        data-testid="solo-target-swatch"
      >
        <p className="text-sm font-medium uppercase tracking-widest">Solo target</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{target.name}</h1>
        <p className="font-mono text-lg font-medium">{target.hex}</p>
        {roundActive && timerOption > 0 && remainingSeconds !== null ? (
          <p className="text-sm font-semibold tabular-nums" role="timer" aria-live="off">
            Time left: {remainingSeconds} s
          </p>
        ) : null}
      </div>

      {step === 'target' ? (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <p className="text-text-muted">Find something nearby that matches this colour.</p>
            <fieldset className="flex items-center gap-2">
              <legend className="sr-only">Timer</legend>
              <span className="text-sm font-medium text-text-muted">Timer</span>
              {TIMER_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-semibold ${
                    timerOption === option.value
                      ? 'border-accent bg-accent text-accent-text'
                      : 'border-border bg-surface text-text hover:bg-surface-raised'
                  }`}
                >
                  <input
                    type="radio"
                    name="solo-timer"
                    value={option.value}
                    checked={timerOption === option.value}
                    onChange={() => setTimerOption(option.value)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <button
              type="button"
              onClick={handleStartRound}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Find it and take a photo
            </button>
            <button
              type="button"
              onClick={handleNewRound}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              New colour
            </button>
          </div>
        </div>
      ) : null}

      {step === 'capture' ? (
        <PhotoCapture
          onPhoto={handlePhotoCaptured}
          onCancel={() => {
            if (attempts.length > 0) {
              setStep('attempt-result')
            } else {
              setRoundActive(false)
              setRemainingSeconds(null)
              setStep('target')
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
          roundEndedReason={roundEndReason}
          onTryAgain={handleTryAgain}
          onFinishRound={handleFinishRound}
          onSeeResult={handleSeeResult}
          onNewRound={handleNewRound}
        />
      ) : null}

      {step === 'summary' ? (
        <ResultsPanel
          targetHex={target.hex}
          targetName={target.name}
          foundHex={summaryAttempt.foundHex}
          foundName={summaryAttempt.foundName}
          deltaE={summaryAttempt.deltaE}
          score={summaryAttempt.score}
          verdict={summaryAttempt.verdict}
          cropDataUrl={summaryAttempt.cropDataUrl}
          attemptNumber={attempts.length}
          maxAttempts={MAX_ATTEMPTS}
          bestScore={summaryAttempt.score}
          isRoundOver={true}
          roundEndedReason={roundEndReason}
          onNewRound={handleNewRound}
        />
      ) : null}
    </section>
  )
}
