import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDots, ClockCounterClockwise, Palette, Users } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { NicknameDialog } from '../components/NicknameDialog'
import { getNickname } from '../db/settings-repo'

export function HomePage() {
  const nickname = useLiveQuery(async () => (await getNickname()) ?? null, [])
  const [editing, setEditing] = useState(false)

  const needsInitialNickname = nickname === null
  const dialogOpen = needsInitialNickname || editing

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-8 py-4 md:py-10">
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-5xl font-bold tracking-tight text-text md:text-6xl">
          colorhunt
        </h1>
        <p className="max-w-xl text-base text-text-muted md:text-lg">
          Find something nearby that matches the colour. Photograph it. See how close you got.
        </p>
      </div>

      <div className="grid gap-3">
        <Link
          to="/solo"
          className="flex min-h-24 items-center gap-4 rounded-2xl border border-border-strong bg-surface-raised p-5 text-text transition-colors duration-150 hover:border-accent"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-text">
            <Palette className="h-6 w-6" weight="bold" aria-hidden="true" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="font-display text-xl font-bold tracking-tight">Play solo</span>
            <span className="text-sm text-text-muted">Hunt random colours at your own pace.</span>
          </span>
        </Link>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            to="/daily"
            className="flex min-h-20 items-center gap-4 rounded-2xl border border-border bg-surface-raised p-5 text-text transition-colors duration-150 hover:border-accent"
          >
            <CalendarDots className="h-6 w-6 shrink-0 text-text" weight="bold" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <span className="font-display text-lg font-bold tracking-tight">Daily colour</span>
              <span className="text-sm text-text-muted">One shared colour worldwide.</span>
            </span>
          </Link>

          <Link
            to="/friends"
            className="flex min-h-20 items-center gap-4 rounded-2xl border border-border bg-surface-raised p-5 text-text transition-colors duration-150 hover:border-accent"
          >
            <Users className="h-6 w-6 shrink-0 text-text" weight="bold" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <span className="font-display text-lg font-bold tracking-tight">
                Play with friends
              </span>
              <span className="text-sm text-text-muted">Share a room code and race.</span>
            </span>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
        <Link
          to="/history"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-text-muted transition-colors duration-150 hover:text-text"
        >
          <ClockCounterClockwise className="h-4 w-4" weight="bold" aria-hidden="true" />
          <span>History</span>
        </Link>

        {typeof nickname === 'string' ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-text-muted">
              Playing as <strong className="font-semibold text-text">{nickname}</strong>
            </p>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-raised px-3.5 text-sm font-medium text-text transition-colors duration-150 hover:border-accent"
            >
              Change nickname
            </button>
          </div>
        ) : null}
      </div>

      <NicknameDialog
        open={dialogOpen}
        initialValue={typeof nickname === 'string' ? nickname : ''}
        onSaved={() => setEditing(false)}
        onCancel={typeof nickname === 'string' ? () => setEditing(false) : undefined}
      />
    </section>
  )
}
