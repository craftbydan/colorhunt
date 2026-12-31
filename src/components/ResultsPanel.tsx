import { Camera, CheckCircle2, RefreshCw } from 'lucide-react'
import { readableTextOn } from '../lib/color'
import type { Hex } from '../lib/hex'
import type { Verdict } from '../lib/scoring'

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
  onTryAgain,
  onFinishRound,
  onSeeResult,
  onNewRound,
}: ResultsPanelProps) {
  const targetText = readableTextOn(targetHex)
  const foundText = readableTextOn(foundHex)
  const hasAttemptsLeft = !isRoundOver && attemptNumber < maxAttempts
  const isFinalAttemptPreview = !isRoundOver && attemptNumber >= maxAttempts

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
          <span className="text-5xl font-bold tabular-nums tracking-tight sm:text-6xl">
            {score}
          </span>
          <span className="text-base font-medium text-text-muted">out of 100</span>
        </div>
        <p className="text-xl font-semibold text-text">{verdict}</p>
        <p className="text-xs font-medium text-text-muted">ΔE {deltaE.toFixed(1)}</p>
        <p className="text-sm font-medium text-text">
          {isRoundOver ? `Best score: ${bestScore}` : `Best so far: ${bestScore}`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div
          className="flex min-h-32 flex-col justify-between rounded-xl border border-border p-3 sm:p-4"
          style={{ backgroundColor: targetHex, color: targetText }}
          data-testid="results-target-swatch"
        >
          <span className="text-xs font-semibold uppercase tracking-wider">Target</span>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold sm:text-base">{targetName}</span>
            <span className="font-mono text-xs sm:text-sm">{targetHex}</span>
          </div>
        </div>

        <div
          className="flex min-h-32 flex-col justify-between rounded-xl border border-border p-3 sm:p-4"
          style={{ backgroundColor: foundHex, color: foundText }}
          data-testid="results-found-swatch"
        >
          <span className="text-xs font-semibold uppercase tracking-wider">Found</span>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold sm:text-base">{foundName}</span>
            <span className="font-mono text-xs sm:text-sm">{foundHex}</span>
          </div>
        </div>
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
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <button
              type="button"
              onClick={onFinishRound}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Finish round
            </button>
          </>
        ) : null}

        {isFinalAttemptPreview ? (
          <>
            <button
              type="button"
              onClick={onSeeResult}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              See result
            </button>
            <button
              type="button"
              onClick={onNewRound}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              New round
            </button>
          </>
        ) : null}

        {isRoundOver ? (
          <button
            type="button"
            onClick={onNewRound}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            New round
          </button>
        ) : null}
      </div>
    </div>
  )
}
