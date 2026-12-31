import { describe, expect, it } from 'vitest'
import {
  getNumberFlowTiming,
  getScoreboardReorderTransition,
  getSwatchSlideTransition,
  getTargetRevealTransition,
  INSTANT_TRANSITION,
  SCORE_REVEAL_DURATION_MS,
  SCOREBOARD_REORDER_DURATION_S,
  SWATCH_SLIDE_DURATION_S,
  TARGET_REVEAL_DURATION_S,
} from './motion'

describe('motion constants and helpers', () => {
  it('keeps signature transitions within Prompt 13 time budgets', () => {
    expect(TARGET_REVEAL_DURATION_S).toBeLessThanOrEqual(0.3)
    expect(SWATCH_SLIDE_DURATION_S).toBeLessThanOrEqual(0.3)
    expect(SCOREBOARD_REORDER_DURATION_S).toBeLessThanOrEqual(0.3)
    expect(SCORE_REVEAL_DURATION_MS).toBeLessThanOrEqual(800)
  })

  it('returns instant transitions when reduced motion is enabled', () => {
    expect(getTargetRevealTransition(true)).toBe(INSTANT_TRANSITION)
    expect(getSwatchSlideTransition(true)).toBe(INSTANT_TRANSITION)
    expect(getScoreboardReorderTransition(true)).toBe(INSTANT_TRANSITION)

    const timing = getNumberFlowTiming(true)
    expect(timing.transformTiming.duration).toBe(0)
    expect(timing.spinTiming.duration).toBe(0)
    expect(timing.opacityTiming.duration).toBe(0)
  })

  it('returns animated transitions when reduced motion is off', () => {
    expect(getTargetRevealTransition(false)).not.toBe(INSTANT_TRANSITION)
    expect(getSwatchSlideTransition(false)).not.toBe(INSTANT_TRANSITION)
    expect(getScoreboardReorderTransition(false)).not.toBe(INSTANT_TRANSITION)

    const timing = getNumberFlowTiming(false)
    expect(timing.transformTiming.duration).toBe(SCORE_REVEAL_DURATION_MS)
  })
})
