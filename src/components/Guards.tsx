import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react'
import { checkStorage, type ColorHuntDB, db, type StorageCheckResult } from '../db/db'

export function ErrorFallback() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-text">Something went wrong.</h1>
      <button
        type="button"
        onClick={() => {
          window.location.reload()
        }}
        className="min-h-11 rounded-md bg-accent px-5 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
      >
        Reload
      </button>
    </main>
  )
}

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled render error:', error, info)
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback />
    }
    return this.props.children
  }
}

interface StorageGateProps {
  children: ReactNode
  database?: ColorHuntDB
}

export function StorageGate({ children, database = db }: StorageGateProps) {
  const [status, setStatus] = useState<StorageCheckResult | null>(null)

  useEffect(() => {
    let active = true
    void checkStorage(database).then((result) => {
      if (active) {
        setStatus(result)
      }
    })
    return () => {
      active = false
    }
  }, [database])

  if (status === null) {
    return null
  }

  if (!status.ok) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-3 px-4 py-12 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-text">Storage unavailable</h1>
        <p className="font-mono text-sm text-danger">{status.reason}</p>
        <p className="text-sm text-text-muted">
          colorhunt needs browser storage (IndexedDB) to save your library. Check that it isn&apos;t
          blocked or in a private window.
        </p>
      </main>
    )
  }

  return children
}
