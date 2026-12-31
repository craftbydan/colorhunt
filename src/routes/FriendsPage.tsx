import { ArrowRight, Plus, WifiSlash } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useOnlineStatus } from '../lib/online'
import { createRoomCode, isRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from '../net/room-codes'

const INVALID_CODE_MESSAGE = 'Enter a 5-character room code.'
const OFFLINE_MESSAGE = "You're offline. Multiplayer needs a connection."

export function FriendsPage() {
  const isOnline = useOnlineStatus()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [codeInput, setCodeInput] = useState('')
  const [error, setError] = useState<string | null>(null)

  const transportParam = searchParams.get('transport')

  function buildRoomPath(code: string, isHost: boolean): string {
    const params = new URLSearchParams()
    if (isHost) {
      params.set('host', '1')
    }
    if (transportParam === 'memory') {
      params.set('transport', 'memory')
    }
    const query = params.toString()
    return query ? `/r/${code}?${query}` : `/r/${code}`
  }

  function handleCreateRoom() {
    const code = createRoomCode()
    void navigate(buildRoomPath(code, true))
  }

  function handleJoinSubmit(event: FormEvent) {
    event.preventDefault()
    const normalized = normalizeRoomCode(codeInput)
    if (!isRoomCode(normalized)) {
      setError(INVALID_CODE_MESSAGE)
      return
    }
    setError(null)
    void navigate(buildRoomPath(normalized, false))
  }

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-8 py-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-bold tracking-tight text-text">
          Play with friends
        </h1>
        <p className="text-text-muted">
          Create a room and share the code, link, or QR code. Everyone hunts the same colour at the
          same time.
        </p>
      </div>

      {!isOnline ? (
        <div
          role="alert"
          data-testid="friends-offline-message"
          className="flex items-start gap-3 rounded-2xl border border-border-strong bg-surface-raised p-5 text-sm font-medium text-text"
        >
          <WifiSlash className="mt-0.5 h-5 w-5 shrink-0 text-text-muted" weight="bold" />
          <p>{OFFLINE_MESSAGE}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-raised p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-text">Start a new room</h2>
        <p className="text-sm text-text-muted">
          You control the number of rounds, timer length, and when each round starts.
        </p>
        <div>
          <button
            type="button"
            onClick={handleCreateRoom}
            disabled={!isOnline}
            className="inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-base font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-5 w-5" weight="bold" aria-hidden="true" />
            Create room
          </button>
        </div>
      </div>

      <form
        onSubmit={handleJoinSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-raised p-5 sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold text-text">Join room</h2>
          <p className="text-sm text-text-muted">Enter the 5-character code from your host.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="flex flex-1 flex-col gap-1.5">
            <label htmlFor="room-code-input" className="text-sm font-medium text-text">
              Room code
            </label>
            <input
              id="room-code-input"
              name="roomCode"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={ROOM_CODE_LENGTH + 2}
              value={codeInput}
              onChange={(event) => {
                setCodeInput(event.target.value)
                if (error) {
                  setError(null)
                }
              }}
              placeholder="ABCDE"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'room-code-error' : undefined}
              className="min-h-12 w-full rounded-xl border border-border-strong bg-surface px-4 py-2 font-mono text-lg font-semibold uppercase tracking-[0.14em] text-text placeholder:text-text-muted/60"
            />
            {error ? (
              <p id="room-code-error" role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={!isOnline}
            className="inline-flex min-h-12 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-6 py-3 text-base font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-50 sm:mt-[1.85rem]"
          >
            Join
            <ArrowRight className="h-5 w-5" weight="bold" aria-hidden="true" />
          </button>
        </div>
      </form>

      <p className="text-xs text-text-muted">
        Rooms connect peer-to-peer with no server or account. Only your score and sampled colour are
        shared unless you opt in to sharing a small thumbnail.
      </p>
    </section>
  )
}
