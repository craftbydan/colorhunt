import { Dialog } from '@base-ui/react/dialog'
import { Tooltip } from '@base-ui/react/tooltip'
import {
  CalendarDots,
  ClockCounterClockwise,
  House,
  List,
  Palette,
  UserCircle,
  UsersThree,
  X,
} from '@phosphor-icons/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Toaster } from 'sonner'
import { getNickname } from '../db/settings-repo'
import { NicknameDialog } from './NicknameDialog'
import { PwaPrompts } from './PwaPrompts'
import { ThemeToggle } from './ThemeToggle'

function navItemClassName({ isActive }: { isActive: boolean }): string {
  return [
    'inline-flex min-h-12 w-full items-center gap-3 rounded-xl px-3.5 text-base font-medium transition-colors duration-150',
    isActive ? 'bg-accent text-accent-text' : 'text-text hover:bg-surface-sunken',
  ].join(' ')
}

export function AppShell() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const [menuOpen, setMenuOpen] = useState(false)
  const [nicknameOpen, setNicknameOpen] = useState(false)
  const nickname = useLiveQuery(async () => (await getNickname()) ?? null, [])

  return (
    <Tooltip.Provider delay={300}>
      <div className="flex min-h-dvh flex-col bg-surface text-text">
        <header className="relative z-10 flex items-center justify-between px-4 pt-3 pb-1 md:px-8 md:pt-5">
          {isHome ? (
            <span aria-hidden="true" className="h-11 w-11" />
          ) : (
            <Link
              to="/"
              className="font-display inline-flex min-h-11 items-center gap-2 text-lg font-extrabold tracking-tight text-text uppercase"
            >
              <span>HEXHUNTER</span>
            </Link>
          )}

          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text transition-colors duration-150 hover:bg-surface-sunken"
          >
            <List className="h-6 w-6" weight="bold" aria-hidden="true" />
          </button>
        </header>

        <PwaPrompts />

        <main
          className={
            isHome
              ? 'flex flex-1 flex-col items-center justify-center px-5 pb-6'
              : 'mx-auto w-full max-w-screen-xl flex-1 px-4 py-6 pb-12 md:px-6 lg:px-8'
          }
        >
          <Outlet />
        </main>

        <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-40 bg-[var(--overlay)]" />
            <Dialog.Popup className="fixed inset-y-0 right-0 z-50 flex w-[min(320px,88vw)] flex-col gap-6 border-l border-border bg-surface-raised p-6 text-text">
              <div className="flex items-center justify-between">
                <Dialog.Title className="font-display text-lg font-extrabold tracking-tight uppercase">
                  HEXHUNTER
                </Dialog.Title>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text hover:bg-surface-sunken"
                >
                  <X className="h-5 w-5" weight="bold" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Primary" className="flex flex-col gap-1.5">
                <NavLink to="/" end onClick={() => setMenuOpen(false)} className={navItemClassName}>
                  <House className="h-5 w-5 shrink-0" weight="bold" aria-hidden="true" />
                  <span>Home</span>
                </NavLink>
                <NavLink to="/solo" onClick={() => setMenuOpen(false)} className={navItemClassName}>
                  <Palette className="h-5 w-5 shrink-0" weight="bold" aria-hidden="true" />
                  <span>Solo</span>
                </NavLink>
                <NavLink
                  to="/daily"
                  onClick={() => setMenuOpen(false)}
                  className={navItemClassName}
                >
                  <CalendarDots className="h-5 w-5 shrink-0" weight="bold" aria-hidden="true" />
                  <span>Daily</span>
                </NavLink>
                <NavLink
                  to="/friends"
                  onClick={() => setMenuOpen(false)}
                  className={navItemClassName}
                >
                  <UsersThree className="h-5 w-5 shrink-0" weight="bold" aria-hidden="true" />
                  <span>Friends</span>
                </NavLink>
                <NavLink
                  to="/history"
                  onClick={() => setMenuOpen(false)}
                  className={navItemClassName}
                >
                  <ClockCounterClockwise
                    className="h-5 w-5 shrink-0"
                    weight="bold"
                    aria-hidden="true"
                  />
                  <span>History</span>
                </NavLink>
              </nav>

              <div className="mt-auto flex flex-col gap-4 border-t border-border pt-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm text-text-muted">
                    <UserCircle className="h-5 w-5 shrink-0" weight="bold" aria-hidden="true" />
                    <span className="truncate font-medium text-text">
                      {typeof nickname === 'string' ? nickname : 'Player'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      setNicknameOpen(true)
                    }}
                    className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold text-text hover:bg-surface-sunken"
                  >
                    Change nickname
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-text-muted">
                    Theme
                  </span>
                  <ThemeToggle />
                </div>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>

        <NicknameDialog
          open={nicknameOpen}
          initialValue={typeof nickname === 'string' ? nickname : ''}
          onSaved={() => setNicknameOpen(false)}
          onCancel={() => setNicknameOpen(false)}
        />

        <Toaster
          position="bottom-center"
          toastOptions={{
            className: 'font-sans',
          }}
        />
      </div>
    </Tooltip.Provider>
  )
}
