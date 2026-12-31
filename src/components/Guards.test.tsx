import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkStorage, type ColorHuntDB, createDb } from '../db/db'
import { ErrorBoundary, StorageGate } from './Guards'

function ThrowingChild(): never {
  throw new Error('Boom')
}

function makeRejectedDb(reason: string): ColorHuntDB {
  return {
    open: vi.fn().mockRejectedValue(new Error(reason)),
  } as unknown as ColorHuntDB
}

describe('Guards', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('ErrorBoundary renders fallback when a child throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    )

    expect(screen.getByRole('heading', { name: 'Something went wrong.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })

  it('checkStorage returns { ok: false, reason } when open rejects', async () => {
    const result = await checkStorage(makeRejectedDb('IndexedDB blocked'))
    expect(result).toEqual({ ok: false, reason: 'IndexedDB blocked' })
  })

  it('checkStorage returns { ok: true } when open resolves', async () => {
    const database = createDb('test-check-storage')
    const result = await checkStorage(database)
    expect(result).toEqual({ ok: true })
  })

  it('StorageGate renders children when database opens', async () => {
    const database = createDb('test-storage-gate-ok')

    render(
      <StorageGate database={database}>
        <p>App ready</p>
      </StorageGate>,
    )

    expect(await screen.findByText('App ready')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Storage unavailable' })).not.toBeInTheDocument()
  })

  it('StorageGate shows Storage unavailable and reason when open rejects', async () => {
    render(
      <StorageGate database={makeRejectedDb('Database access denied')}>
        <p>App ready</p>
      </StorageGate>,
    )

    expect(await screen.findByRole('heading', { name: 'Storage unavailable' })).toBeInTheDocument()
    expect(screen.getByText('Database access denied')).toBeInTheDocument()
    expect(
      screen.getByText(/colorhunt needs browser storage \(IndexedDB\) to save your library/i),
    ).toBeInTheDocument()
    expect(screen.queryByText('App ready')).not.toBeInTheDocument()
  })
})
