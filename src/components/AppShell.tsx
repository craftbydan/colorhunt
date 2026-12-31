import { Library, Palette, Plus } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return [
    'inline-flex min-h-11 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900',
    isActive
      ? 'bg-neutral-900 text-white'
      : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900',
  ].join(' ')
}

export function AppShell() {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            colorhunt
          </Link>
          <nav aria-label="Primary" className="flex flex-wrap items-center gap-1">
            <NavLink to="/" end className={navLinkClassName}>
              <Palette className="h-4 w-4" aria-hidden="true" />
              <span>Browse</span>
            </NavLink>
            <NavLink to="/library" className={navLinkClassName}>
              <Library className="h-4 w-4" aria-hidden="true" />
              <span>Library</span>
            </NavLink>
            <NavLink to="/palettes/new" className={navLinkClassName}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New palette</span>
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
