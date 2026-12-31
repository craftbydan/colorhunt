import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface-raised p-10 text-center">
      <h1 className="font-display text-3xl font-bold tracking-tight text-text">Page not found</h1>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90"
      >
        Back to home
      </Link>
    </section>
  )
}
