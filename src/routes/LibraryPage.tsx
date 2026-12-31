import { useLiveQuery } from 'dexie-react-hooks'
import { AlertCircle, Check } from 'lucide-react'
import { type ChangeEvent, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PaletteCard } from '../components/PaletteCard'
import { SEED_PALETTES } from '../data/seed'
import { listFavorites, toggleFavorite } from '../db/favorites-repo'
import { deleteCustomPalette, listCustomPalettes } from '../db/palettes-repo'
import {
  backupFilename,
  createBackup,
  importBackup,
  MAX_BACKUP_BYTES,
  serializeBackup,
} from '../lib/backup'
import { customToPalette, resolveFavorites } from '../lib/palette-filter'

type LibraryTab = 'favourites' | 'mine' | 'backup'

type BackupMessage = { kind: 'success'; text: string } | { kind: 'error'; text: string } | null

function parseTab(params: URLSearchParams): LibraryTab {
  const tab = params.get('tab')
  if (tab === 'mine') {
    return 'mine'
  }
  if (tab === 'backup') {
    return 'backup'
  }
  return 'favourites'
}

function tabLinkClassName(isActive: boolean): string {
  return [
    'inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150 sm:px-4',
    isActive ? 'bg-accent text-accent-text' : 'text-text-muted hover:bg-surface hover:text-text',
  ].join(' ')
}

export function LibraryPage() {
  const [searchParams] = useSearchParams()
  const activeTab = parseTab(searchParams)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [backupMessage, setBackupMessage] = useState<BackupMessage>(null)

  const favorites = useLiveQuery(() => listFavorites(), [])
  const customs = useLiveQuery(() => listCustomPalettes(), [])

  const favoriteIds = useMemo(() => {
    return new Set(favorites?.map((favorite) => favorite.paletteId) ?? [])
  }, [favorites])

  const favoritePalettes = useMemo(() => {
    if (favorites === undefined || customs === undefined) {
      return []
    }
    return resolveFavorites(favorites, SEED_PALETTES, customs)
  }, [favorites, customs])

  const isLoading = favorites === undefined || customs === undefined

  async function handleConfirmDelete(id: string) {
    await deleteCustomPalette(id)
    setConfirmDeleteId(null)
  }

  async function handleExportBackup() {
    const backup = await createBackup()
    const json = serializeBackup(backup)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = backupFilename(new Date())
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      return
    }
    if (file.size > MAX_BACKUP_BYTES) {
      setBackupMessage({
        kind: 'error',
        text: "That file isn't a valid colorhunt backup: File is larger than the 2 MB maximum.",
      })
      return
    }
    try {
      const text = await file.text()
      const result = await importBackup(text)
      const skippedText =
        result.favoritesSkipped > 0
          ? ` Skipped ${result.favoritesSkipped} favourites whose palette no longer exists.`
          : ''
      setBackupMessage({
        kind: 'success',
        text: `Imported ${result.palettesImported} palettes and ${result.favoritesImported} favourites.${skippedText}`,
      })
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unable to import backup.'
      setBackupMessage({
        kind: 'error',
        text: `That file isn't a valid colorhunt backup: ${reason}`,
      })
    }
  }

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-text">Library</h1>
        <p className="text-sm text-text-muted">
          Manage your saved favourites, custom palettes, and local JSON backups.
        </p>
      </div>

      <nav
        aria-label="Library sections"
        className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-surface-raised p-1 sm:inline-grid"
      >
        <Link
          to="/library?tab=favourites"
          aria-current={activeTab === 'favourites' ? 'page' : undefined}
          className={tabLinkClassName(activeTab === 'favourites')}
        >
          Favourites
        </Link>
        <Link
          to="/library?tab=mine"
          aria-current={activeTab === 'mine' ? 'page' : undefined}
          className={tabLinkClassName(activeTab === 'mine')}
        >
          My palettes
        </Link>
        <Link
          to="/library?tab=backup"
          aria-current={activeTab === 'backup' ? 'page' : undefined}
          className={tabLinkClassName(activeTab === 'backup')}
        >
          Backup
        </Link>
      </nav>

      {activeTab === 'backup' ? (
        <div className="max-w-lg space-y-6 rounded-xl border border-border bg-surface-raised p-6">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold tracking-tight text-text">Export backup</h2>
            <p className="text-sm text-text-muted">
              Download your custom palettes and favourites as a JSON file.
            </p>
            <button
              type="button"
              onClick={() => {
                void handleExportBackup()
              }}
              className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
            >
              Export backup
            </button>
          </div>

          <div className="space-y-2 border-t border-border pt-6">
            <h2 className="text-lg font-semibold tracking-tight text-text">Import backup</h2>
            <p className="text-sm text-text-muted">
              Restore custom palettes and favourites from a previously exported JSON file (up to 2
              MB).
            </p>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
              <span>Choose backup file</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={(event) => {
                  void handleImportFile(event)
                }}
                className="min-h-11 max-w-full text-sm text-text-muted file:mr-3 file:min-h-11 file:rounded-md file:border file:border-border file:bg-surface file:px-4 file:text-sm file:font-medium file:text-text hover:file:bg-surface-raised"
              />
            </label>
          </div>

          {backupMessage?.kind === 'success' ? (
            <p
              role="status"
              className="flex items-start gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-success"
            >
              <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{backupMessage.text}</span>
            </p>
          ) : backupMessage?.kind === 'error' ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm font-medium text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{backupMessage.text}</span>
            </p>
          ) : null}
        </div>
      ) : isLoading ? (
        <p role="status" className="text-sm text-text-muted">
          Loading library…
        </p>
      ) : activeTab === 'favourites' ? (
        favoritePalettes.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-raised p-10 text-center">
            <p className="text-sm text-text-muted">
              No favourites yet. Browse palettes and tap the heart.
            </p>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
            >
              Browse palettes
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {favoritePalettes.map((palette) => (
              <PaletteCard
                key={palette.id}
                palette={palette}
                isFavorite={favoriteIds.has(palette.id)}
                onToggleFavorite={(id) => {
                  void toggleFavorite(id)
                }}
              />
            ))}
          </div>
        )
      ) : customs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-raised p-10 text-center">
          <p className="text-sm text-text-muted">You haven&apos;t made any palettes yet.</p>
          <Link
            to="/palettes/new"
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
          >
            Create one
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {customs.map((custom) => {
            const palette = customToPalette(custom)
            const isConfirming = confirmDeleteId === custom.id
            return (
              <div key={custom.id} className="space-y-2.5">
                <h2 className="text-lg font-semibold tracking-tight text-text">{custom.name}</h2>
                <PaletteCard
                  palette={palette}
                  isFavorite={favoriteIds.has(custom.id)}
                  onToggleFavorite={(id) => {
                    void toggleFavorite(id)
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/palettes/${custom.id}/edit`}
                    className="inline-flex min-h-11 items-center rounded-md border border-border bg-surface-raised px-3 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface"
                  >
                    {`Edit ${custom.name}`}
                  </Link>

                  {isConfirming ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-text">
                        {`Delete ${custom.name}?`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void handleConfirmDelete(custom.id)
                        }}
                        className="min-h-11 rounded-md bg-danger px-3 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-11 rounded-md border border-border bg-surface-raised px-3 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(custom.id)}
                      className="min-h-11 rounded-md border border-danger-border bg-surface-raised px-3 text-sm font-medium text-danger transition-colors duration-150 hover:bg-danger-bg"
                    >
                      {`Delete ${custom.name}`}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
