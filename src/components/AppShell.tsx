import { CalendarDays, History, Home, Palette, Users } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { ThemeToggle } from './ThemeToggle'

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return [
    'inline-flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1.5 text-xs font-medium transition-colors duration-150 md:flex-row md:gap-2 md:px-3 md:py-2 md:text-sm',
    isActive ? 'bg-accent text-accent-text' : 'text-text-muted hover:bg-surface hover:text-text',
  ].join(' ')
}

export function AppShell() {
  return (
    <div className="min-h-screen bg-surface text-text">
      <header className="border-b border-border bg-surface-raised">
        <div className="mx-auto flex max-w-screen-xl items-center justify-between gap-4 px-4 py-2.5 md:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold tracking-tight text-text"
          >
            <span
              aria-hidden="true"
              className="grid h-5 w-5 grid-cols-2 grid-rows-2 overflow-hidden rounded-sm border border-border"
            >
              <span style={{ backgroundColor: '#264653' }} />
              <span style={{ backgroundColor: '#2A9D8F' }} />
              <span style={{ backgroundColor: '#E9C46A' }} />
              <span style={{ backgroundColor: '#E76F51' }} />
            </span>
            <span>colorhunt</span>
          </Link>

          <nav
            aria-label="Primary"
            className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 gap-1 border-t border-border bg-surface-raised p-1 md:static md:inset-auto md:z-auto md:flex md:items-center md:border-t-0 md:bg-transparent md:p-0"
          >
            <NavLink to="/" end className={navLinkClassName}>
              <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Home</span>
            </NavLink>
            <NavLink to="/solo" className={navLinkClassName}>
              <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Solo</span>
            </NavLink>
            <NavLink to="/daily" className={navLinkClassName}>
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Daily</span>
            </NavLink>
            <NavLink to="/friends" className={navLinkClassName}>
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Friends</span>
            </NavLink>
            <NavLink to="/history" className={navLinkClassName}>
              <History className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>History</span>
            </NavLink>
          </nav>

          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-screen-xl px-4 py-6 pb-24 md:px-6 md:pb-10 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}
