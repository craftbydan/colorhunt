import { deltaE2000 } from './color'
import type { Hex } from './hex'

export const MAX_ATTEMPTS = 3

export type Verdict = 'Perfect match' | 'Very close' | 'Close' | 'Not quite' | 'Way off'

export interface ScoreResult {
  deltaE: number
  score: number
  verdict: Verdict
}

/**
 * Maps a CIEDE2000 colour difference (ΔE) to a 0–100 closeness score using:
 *   score = round(100 * exp(-deltaE / 25)), clamped to [0, 100]
 *
 * Reference points on this curve:
 * - ΔE 0  → 100 (identical)
 * - ΔE 2  → 92  (barely noticeable difference)
 * - ΔE 10 → 67
 * - ΔE 25 → 37
 * - ΔE 50 → 14
 */
export function closenessScore(deltaE: number): number {
  if (Number.isNaN(deltaE) || deltaE < 0) {
    throw new RangeError('deltaE must be a non-negative number')
  }
  const raw = Math.round(100 * Math.exp(-deltaE / 25))
  return Math.max(0, Math.min(100, raw))
}

export function verdictFor(score: number): Verdict {
  if (score >= 95) {
    return 'Perfect match'
  }
  if (score >= 85) {
    return 'Very close'
  }
  if (score >= 65) {
    return 'Close'
  }
  if (score >= 40) {
    return 'Not quite'
  }
  return 'Way off'
}

export function scoreAttempt(target: Hex, found: Hex): ScoreResult {
  const deltaE = deltaE2000(target, found)
  const score = closenessScore(deltaE)
  const verdict = verdictFor(score)
  return { deltaE, score, verdict }
}

/**
 * Returns the attempt with the highest score. Ties keep the earlier attempt.
 */
export function bestAttempt<T extends { score: number }>(attempts: readonly T[]): T | undefined {
  let best: T | undefined
  for (const attempt of attempts) {
    if (best === undefined || attempt.score > best.score) {
      best = attempt
    }
  }
  return best
}
