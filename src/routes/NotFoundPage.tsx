import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface-raised p-10 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-text">Page not found</h1>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-md bg-accent px-5 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
      >
        Browse palettes
      </Link>
    </section>
  )
}
