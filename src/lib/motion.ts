import type { Transition } from 'motion/react'

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const TARGET_REVEAL_DURATION_S = 0.28
export const SWATCH_SLIDE_DURATION_S = 0.28
export const SCORE_REVEAL_DURATION_MS = 800
export const SCOREBOARD_REORDER_DURATION_S = 0.26

export const INSTANT_TRANSITION: Transition = {
  duration: 0,
}

export const TARGET_REVEAL_TRANSITION: Transition = {
  duration: TARGET_REVEAL_DURATION_S,
  ease: EASE_OUT,
}

export const SWATCH_SLIDE_TRANSITION: Transition = {
  duration: SWATCH_SLIDE_DURATION_S,
  ease: EASE_OUT,
}

export const SCOREBOARD_REORDER_TRANSITION: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 36,
  mass: 0.8,
}

export function getTargetRevealTransition(reduced: boolean): Transition {
  return reduced ? INSTANT_TRANSITION : TARGET_REVEAL_TRANSITION
}

export function getSwatchSlideTransition(reduced: boolean): Transition {
  return reduced ? INSTANT_TRANSITION : SWATCH_SLIDE_TRANSITION
}

export function getScoreboardReorderTransition(reduced: boolean): Transition {
  return reduced ? INSTANT_TRANSITION : SCOREBOARD_REORDER_TRANSITION
}

export function getNumberFlowTiming(reduced: boolean) {
  const duration = reduced ? 0 : SCORE_REVEAL_DURATION_MS
  return {
    transformTiming: { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    spinTiming: { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    opacityTiming: { duration: reduced ? 0 : 250, easing: 'ease-out' },
  }
}
