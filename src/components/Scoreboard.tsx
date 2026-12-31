import NumberFlow from '@number-flow/react'
import { Crown } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { ColorSwatch } from 'react-aria-components'
import { getNumberFlowTiming, getScoreboardReorderTransition } from '../lib/motion'
import type { RoomPlayer } from '../net/protocol'

export interface ScoreboardProps {
  players: RoomPlayer[]
  selfId: string
  currentRound?: number
  showRoundScore?: boolean
  heading?: string
}

export function Scoreboard({
  players,
  selfId,
  currentRound,
  showRoundScore = false,
  heading = 'Scoreboard',
}: ScoreboardProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const reorderTransition = getScoreboardReorderTransition(prefersReducedMotion)
  const numberFlowTiming = getNumberFlowTiming(prefersReducedMotion)

  return (
    <section
      aria-label={heading}
      className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-raised p-4 sm:p-5"
      data-testid="room-scoreboard"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-text">{heading}</h2>
        <span className="font-mono text-xs font-medium text-text-muted">
          {players.length} {players.length === 1 ? 'player' : 'players'}
        </span>
      </div>

      <ol className="flex flex-col gap-2">
        {players.map((player, index) => {
          const isSelf = player.id === selfId
          const hasSubmittedCurrent =
            currentRound !== undefined && currentRound > 0 && player.submittedRound === currentRound
          const displayValue =
            showRoundScore && player.roundScore !== null ? player.roundScore : player.totalScore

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

                {player.lastSubmission?.thumbnail ? (
                  <img
                    src={player.lastSubmission.thumbnail}
                    alt={`${player.nickname} sampled thumbnail`}
                    className="h-8 w-8 shrink-0 rounded-md border border-border object-cover"
                  />
                ) : null}

                {player.lastSubmission ? (
                  <ColorSwatch
                    color={player.lastSubmission.foundHex}
                    aria-label={`${player.nickname} picked ${player.lastSubmission.foundHex}`}
                    className="h-7 w-7 shrink-0 rounded-md border border-border"
                  />
                ) : null}

                <div className="flex min-w-0 flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-text">
                      {player.nickname}
                    </span>
                    {player.isHost ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full bg-surface-sunken px-1.5 py-0.5 text-[11px] font-medium text-text-muted"
                        title="Host"
                      >
                        <Crown className="h-3 w-3" weight="fill" aria-hidden="true" />
                        Host
                      </span>
                    ) : null}
                    {isSelf ? (
                      <span className="text-xs font-medium text-text-muted">(you)</span>
                    ) : null}
                  </div>

                  {currentRound !== undefined && currentRound > 0 ? (
                    <span className="text-xs text-text-muted">
                      {hasSubmittedCurrent && player.lastSubmission
                        ? `${player.lastSubmission.foundHex} · Round ${player.roundScore ?? 0}`
                        : 'Waiting for pick'}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-xl font-bold text-text tabular-nums">
                  <NumberFlow
                    value={displayValue}
                    animated={!prefersReducedMotion}
                    transformTiming={numberFlowTiming.transformTiming}
                    spinTiming={numberFlowTiming.spinTiming}
                    opacityTiming={numberFlowTiming.opacityTiming}
                  />
                </span>
                {showRoundScore ? (
                  <span className="font-mono text-[11px] text-text-muted tabular-nums">
                    Total {player.totalScore}
                  </span>
                ) : null}
              </div>
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
