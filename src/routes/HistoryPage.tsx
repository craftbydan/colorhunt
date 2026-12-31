import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Tabs } from '@base-ui/react/tabs'
import NumberFlow from '@number-flow/react'
import { Flame, Trash, Trophy } from '@phosphor-icons/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { ColorSwatch } from 'react-aria-components'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { ShareResultButton } from '../components/ShareResultButton'
import type { RoundMode, RoundRecord } from '../db/db'
import { deleteAllRounds, listRounds } from '../db/rounds-repo'
import { getNickname } from '../db/settings-repo'
import { getNumberFlowTiming } from '../lib/motion'
import { computeStreak } from '../lib/streaks'
import { utcDateKey } from '../lib/targets'

type ModeFilter = 'all' | RoundMode

const FILTER_TABS: { value: ModeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'solo', label: 'Solo' },
  { value: 'daily', label: 'Daily' },
  { value: 'friends', label: 'Friends' },
]

const MODE_LABELS: Record<RoundMode, string> = {
  solo: 'Solo',
  daily: 'Daily',
  friends: 'Friends',
}

function formatRoundDate(playedAt: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(playedAt))
}

function bestScoreFor(rounds: RoundRecord[], mode?: RoundMode): number | null {
  let best: number | null = null
  for (const round of rounds) {
    if (mode && round.mode !== mode) {
      continue
    }
    if (best === null || round.score > best) {
      best = round.score
    }
  }
  return best
}

export function HistoryPage() {
  const prefersReducedMotion = useReducedMotion() ?? false
  const [filter, setFilter] = useState<ModeFilter>('all')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const allRounds = useLiveQuery(() => listRounds(), [])
  const nickname = useLiveQuery(() => getNickname(), [])
  const numberFlowTiming = getNumberFlowTiming(prefersReducedMotion)

  const isLoading = allRounds === undefined
  const rounds = allRounds ?? []

  const bestAll = bestScoreFor(rounds)
  const bestSolo = bestScoreFor(rounds, 'solo')
  const bestDaily = bestScoreFor(rounds, 'daily')
  const dailyKeys = rounds
    .filter((round): round is RoundRecord & { dailyKey: string } => {
      return (
        round.mode === 'daily' && typeof round.dailyKey === 'string' && round.dailyKey.length > 0
      )
    })
    .map((round) => round.dailyKey)
  const streak = computeStreak(dailyKeys, utcDateKey(new Date()))

  const filteredRounds = filter === 'all' ? rounds : rounds.filter((round) => round.mode === filter)

  async function handleConfirmDelete() {
    if (deleting) {
      return
    }
    setDeleting(true)
    try {
      await deleteAllRounds()
      setDeleteDialogOpen(false)
      toast.success('History deleted')
    } catch {
      toast.error("Couldn't delete history.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl font-bold tracking-tight text-text">History</h1>

        {rounds.length > 0 ? (
          <AlertDialog.Root open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialog.Trigger className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-raised">
              <Trash className="h-4 w-4" weight="bold" aria-hidden="true" />
              Delete history
            </AlertDialog.Trigger>
            <AlertDialog.Portal>
              <AlertDialog.Backdrop className="fixed inset-0 z-40 bg-black/55" />
              <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-surface-raised p-6 text-text shadow-lg">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <AlertDialog.Title className="font-display text-2xl font-bold tracking-tight text-text">
                      Delete all history?
                    </AlertDialog.Title>
                    <AlertDialog.Description className="text-sm text-text-muted">
                      This removes all saved rounds, personal bests, and your daily streak from this
                      device. This can&apos;t be undone.
                    </AlertDialog.Description>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <AlertDialog.Close className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken">
                      Cancel
                    </AlertDialog.Close>
                    <button
                      type="button"
                      onClick={() => void handleConfirmDelete()}
                      disabled={deleting}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-danger px-5 py-2 text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </AlertDialog.Popup>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        ) : null}
      </div>

      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        aria-label="Summary stats"
      >
        <div
          className="flex flex-col gap-1 rounded-2xl border border-border bg-surface-raised p-4"
          data-testid="history-best-all"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <Trophy className="h-3.5 w-3.5 text-accent" weight="fill" aria-hidden="true" />
            Personal best
          </span>
          <span
            className="font-mono text-2xl font-bold text-text tabular-nums"
            aria-label={bestAll !== null ? `Personal best: ${bestAll}` : 'Personal best: none'}
          >
            {bestAll !== null ? (
              <NumberFlow
                value={bestAll}
                animated={!prefersReducedMotion}
                transformTiming={numberFlowTiming.transformTiming}
                spinTiming={numberFlowTiming.spinTiming}
                opacityTiming={numberFlowTiming.opacityTiming}
              />
            ) : (
              '—'
            )}
          </span>
        </div>

        <div
          className="flex flex-col gap-1 rounded-2xl border border-border bg-surface-raised p-4"
          data-testid="history-best-solo"
        >
          <span className="text-xs font-medium text-text-muted">Best solo</span>
          <span
            className="font-mono text-2xl font-bold text-text tabular-nums"
            aria-label={bestSolo !== null ? `Best solo: ${bestSolo}` : 'Best solo: none'}
          >
            {bestSolo !== null ? (
              <NumberFlow
                value={bestSolo}
                animated={!prefersReducedMotion}
                transformTiming={numberFlowTiming.transformTiming}
                spinTiming={numberFlowTiming.spinTiming}
                opacityTiming={numberFlowTiming.opacityTiming}
              />
            ) : (
              '—'
            )}
          </span>
        </div>

        <div
          className="flex flex-col gap-1 rounded-2xl border border-border bg-surface-raised p-4"
          data-testid="history-best-daily"
        >
          <span className="text-xs font-medium text-text-muted">Best daily</span>
          <span
            className="font-mono text-2xl font-bold text-text tabular-nums"
            aria-label={bestDaily !== null ? `Best daily: ${bestDaily}` : 'Best daily: none'}
          >
            {bestDaily !== null ? (
              <NumberFlow
                value={bestDaily}
                animated={!prefersReducedMotion}
                transformTiming={numberFlowTiming.transformTiming}
                spinTiming={numberFlowTiming.spinTiming}
                opacityTiming={numberFlowTiming.opacityTiming}
              />
            ) : (
              '—'
            )}
          </span>
        </div>

        <div
          className="flex flex-col gap-1 rounded-2xl border border-border bg-surface-raised p-4"
          data-testid="history-streak-current"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <Flame className="h-3.5 w-3.5 text-accent" weight="fill" aria-hidden="true" />
            Current streak
          </span>
          <span
            className="font-mono text-2xl font-bold text-text tabular-nums"
            aria-label={`Current streak: ${streak.current} days`}
          >
            <NumberFlow
              value={streak.current}
              animated={!prefersReducedMotion}
              transformTiming={numberFlowTiming.transformTiming}
              spinTiming={numberFlowTiming.spinTiming}
              opacityTiming={numberFlowTiming.opacityTiming}
            />
          </span>
        </div>

        <div
          className="flex flex-col gap-1 rounded-2xl border border-border bg-surface-raised p-4"
          data-testid="history-streak-longest"
        >
          <span className="text-xs font-medium text-text-muted">Longest streak</span>
          <span
            className="font-mono text-2xl font-bold text-text tabular-nums"
            aria-label={`Longest streak: ${streak.longest} days`}
          >
            <NumberFlow
              value={streak.longest}
              animated={!prefersReducedMotion}
              transformTiming={numberFlowTiming.transformTiming}
              spinTiming={numberFlowTiming.spinTiming}
              opacityTiming={numberFlowTiming.opacityTiming}
            />
          </span>
        </div>
      </div>

      <Tabs.Root
        value={filter}
        onValueChange={(nextValue) => {
          if (
            nextValue === 'all' ||
            nextValue === 'solo' ||
            nextValue === 'daily' ||
            nextValue === 'friends'
          ) {
            setFilter(nextValue)
          }
        }}
        className="flex flex-col gap-4"
      >
        <Tabs.List
          aria-label="Filter rounds by mode"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-surface-raised p-1"
        >
          {FILTER_TABS.map((tab) => (
            <Tabs.Tab
              key={tab.value}
              value={tab.value}
              className="inline-flex min-h-11 min-w-11 flex-1 cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-text-muted transition-colors duration-150 hover:text-text data-[active]:bg-accent data-[active]:text-accent-text"
            >
              {tab.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>

        <Tabs.Panel value={filter} className="outline-none">
          {isLoading ? (
            <p className="rounded-2xl border border-border bg-surface-raised p-6 text-center text-sm text-text-muted">
              Loading history…
            </p>
          ) : filteredRounds.length === 0 ? (
            <div
              className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface-raised p-8 text-center"
              data-testid="history-empty-state"
            >
              <p className="text-base text-text-muted">
                No rounds yet. Play a round to see it here.
              </p>
              <Link
                to="/solo"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
              >
                Play solo
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-3" aria-label="Played rounds">
              {filteredRounds.map((round) => (
                <li
                  key={round.id}
                  data-testid="history-round-row"
                  className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-raised p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex shrink-0 items-center gap-1.5">
                      <ColorSwatch
                        color={round.targetHex}
                        aria-label={`Target colour ${round.targetName} ${round.targetHex}`}
                        className="h-10 w-10 rounded-lg border border-border"
                      />
                      <ColorSwatch
                        color={round.foundHex}
                        aria-label={`Found colour ${round.foundName} ${round.foundHex}`}
                        className="h-10 w-10 rounded-lg border border-border"
                      />
                    </div>

                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-display text-lg font-bold text-text">
                          {round.targetName}
                        </span>
                        <span className="rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-semibold text-text-muted">
                          {MODE_LABELS[round.mode]}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-text-muted">
                        {formatRoundDate(round.playedAt)} · {round.verdict}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="font-mono text-lg font-bold text-text tabular-nums">
                      {round.score} / 100
                    </span>
                    <ShareResultButton
                      label="Share"
                      ariaLabel={`Share result for ${round.targetName}`}
                      data={{
                        targetHex: round.targetHex,
                        targetName: round.targetName,
                        foundHex: round.foundHex,
                        foundName: round.foundName,
                        score: round.score,
                        verdict: round.verdict,
                        mode: round.mode,
                        playedAt: round.playedAt,
                        nickname,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Tabs.Panel>
      </Tabs.Root>
    </section>
  )
}
