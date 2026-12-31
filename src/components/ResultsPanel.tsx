import NumberFlow from '@number-flow/react'
import { ArrowsClockwise, Camera, CheckCircle } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { ColorSwatch } from 'react-aria-components'
import type { RoundMode } from '../db/db'
import { readableTextOn } from '../lib/color'
import type { Hex } from '../lib/hex'
import { getNumberFlowTiming, getSwatchSlideTransition } from '../lib/motion'
import type { Verdict } from '../lib/scoring'
import { ShareResultButton } from './ShareResultButton'

export interface ResultsPanelProps {
  targetHex: Hex
  targetName: string
  foundHex: Hex
  foundName: string
  deltaE: number
  score: number
  verdict: Verdict
  cropDataUrl?: string
  attemptNumber: number
  maxAttempts: number
  bestScore: number
  isRoundOver: boolean
  roundEndedReason?: 'time-up' | 'finished' | 'max-attempts'
  mode?: RoundMode
  nickname?: string
  playedAt?: number
  onTryAgain?: () => void
  onFinishRound?: () => void
  onSeeResult?: () => void
  onNewRound?: () => void
}

export function ResultsPanel({
  targetHex,
  targetName,
  foundHex,
  foundName,
  deltaE,
  score,
  verdict,
  cropDataUrl,
  attemptNumber,
  maxAttempts,
  bestScore,
  isRoundOver,
  roundEndedReason,
  mode = 'solo',
  nickname,
  playedAt,
  onTryAgain,
  onFinishRound,
  onSeeResult,
  onNewRound,
}: ResultsPanelProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const [animatedScore, setAnimatedScore] = useState(0)
  const [defaultPlayedAt] = useState(() => Date.now())

  useEffect(() => {
    if (prefersReducedMotion) {
      return
    }
    const raf = window.requestAnimationFrame(() => {
      setAnimatedScore(score)
    })
    return () => {
      window.cancelAnimationFrame(raf)
    }
  }, [prefersReducedMotion, score])

  const displayScore = prefersReducedMotion ? score : animatedScore

  const targetText = readableTextOn(targetHex)
  const foundText = readableTextOn(foundHex)
  const hasAttemptsLeft = !isRoundOver && attemptNumber < maxAttempts
  const isFinalAttemptPreview = !isRoundOver && attemptNumber >= maxAttempts
  const swatchTransition = getSwatchSlideTransition(prefersReducedMotion)
  const numberFlowTiming = getNumberFlowTiming(prefersReducedMotion)

  return (
    <div
      className="flex flex-col gap-6 rounded-2xl border border-border bg-surface-raised p-4 sm:p-6"
      data-testid="results-panel"
    >
      <div className="flex flex-col items-center gap-2 text-center">
        {roundEndedReason === 'time-up' ? (
          <p className="text-sm font-semibold text-text">Time&apos;s up!</p>
        ) : null}
        <p className="text-sm font-medium text-text-muted">
          {attemptNumber === 0 ? 'No attempts made' : `Attempt ${attemptNumber} of ${maxAttempts}`}
        </p>
        <div className="flex items-baseline justify-center gap-2">
          <span
            className="font-mono text-[var(--text-score)] leading-none font-bold tabular-nums tracking-tight"
            data-testid="results-score"
          >
            <NumberFlow
              value={displayScore}
              animated={!prefersReducedMotion}
              transformTiming={numberFlowTiming.transformTiming}
              spinTiming={numberFlowTiming.spinTiming}
              opacityTiming={numberFlowTiming.opacityTiming}
            />
          </span>
          <span className="text-base font-medium text-text-muted">out of 100</span>
        </div>
        <p className="font-display text-2xl font-bold text-text">{verdict}</p>
        <p className="font-mono text-xs font-medium text-text-muted">ΔE {deltaE.toFixed(1)}</p>
        <p className="font-mono text-sm font-medium text-text">
          {isRoundOver ? `Best score: ${bestScore}` : `Best so far: ${bestScore}`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 overflow-x-clip sm:gap-4">
        <motion.div
          initial={prefersReducedMotion ? false : { x: -24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={swatchTransition}
          className="relative min-h-36 overflow-hidden rounded-xl border border-border"
          data-testid="results-target-swatch"
        >
          <ColorSwatch
            color={targetHex}
            aria-label={`Target colour ${targetName} ${targetHex}`}
            className="absolute inset-0 block h-full w-full"
          />
          <div
            className="relative z-10 flex h-full min-h-36 flex-col justify-between p-3 sm:p-4"
            style={{ color: targetText }}
          >
            <span className="text-xs font-semibold uppercase tracking-wider">Target</span>
            <div className="flex flex-col gap-0.5">
              <span className="font-display text-base font-bold sm:text-lg">{targetName}</span>
              <span className="font-mono text-xs sm:text-sm">{targetHex}</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={prefersReducedMotion ? false : { x: 24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={swatchTransition}
          className="relative min-h-36 overflow-hidden rounded-xl border border-border"
          data-testid="results-found-swatch"
        >
          <ColorSwatch
            color={foundHex}
            aria-label={`Found colour ${foundName} ${foundHex}`}
            className="absolute inset-0 block h-full w-full"
          />
          <div
            className="relative z-10 flex h-full min-h-36 flex-col justify-between p-3 sm:p-4"
            style={{ color: foundText }}
          >
            <span className="text-xs font-semibold uppercase tracking-wider">Found</span>
            <div className="flex flex-col gap-0.5">
              <span className="font-display text-base font-bold sm:text-lg">{foundName}</span>
              <span className="font-mono text-xs sm:text-sm">{foundHex}</span>
            </div>
          </div>
        </motion.div>
      </div>

      {cropDataUrl ? (
        <div className="flex items-center gap-3">
          <img
            src={cropDataUrl}
            alt={`Sampled area for ${foundName}`}
            className="h-20 w-20 shrink-0 rounded-xl border border-border object-cover"
          />
          <p className="text-sm text-text-muted">Sampled area from your photo.</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {hasAttemptsLeft ? (
          <>
            <button
              type="button"
              onClick={onTryAgain}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
            >
              <Camera className="h-4 w-4" weight="bold" aria-hidden="true" />
              Try again
            </button>
            <button
              type="button"
              onClick={onFinishRound}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong px-5 py-2.5 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken"
            >
              <CheckCircle className="h-4 w-4" weight="bold" aria-hidden="true" />
              Finish round
            </button>
          </>
        ) : null}

        {isFinalAttemptPreview ? (
          <>
            <button
              type="button"
              onClick={onSeeResult}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
            >
              <CheckCircle className="h-4 w-4" weight="bold" aria-hidden="true" />
              See result
            </button>
            <button
              type="button"
              onClick={onNewRound}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong px-5 py-2.5 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken"
            >
              <ArrowsClockwise className="h-4 w-4" weight="bold" aria-hidden="true" />
              New round
            </button>
          </>
        ) : null}

        {isRoundOver ? (
          <>
            <ShareResultButton
              data={{
                targetHex,
                targetName,
                foundHex,
                foundName,
                score,
                verdict,
                mode,
                playedAt: playedAt ?? defaultPlayedAt,
                nickname,
              }}
            />
            {onNewRound ? (
              <button
                type="button"
                onClick={onNewRound}
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
              >
                <ArrowsClockwise className="h-4 w-4" weight="bold" aria-hidden="true" />
                New round
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  )
}
