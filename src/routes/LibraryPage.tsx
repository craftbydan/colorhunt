import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PaletteCard } from '../components/PaletteCard'
import { SEED_PALETTES } from '../data/seed'
import { listFavorites, toggleFavorite } from '../db/favorites-repo'
import { deleteCustomPalette, listCustomPalettes } from '../db/palettes-repo'
import { customToPalette, resolveFavorites } from '../lib/palette-filter'

type LibraryTab = 'favourites' | 'mine'

function parseTab(params: URLSearchParams): LibraryTab {
  return params.get('tab') === 'mine' ? 'mine' : 'favourites'
}

function tabLinkClassName(isActive: boolean): string {
  return [
    'inline-flex min-h-11 items-center rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900',
    isActive
      ? 'bg-neutral-900 text-white'
      : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900',
  ].join(' ')
}

export function LibraryPage() {
  const [searchParams] = useSearchParams()
  const activeTab = parseTab(searchParams)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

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

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Library</h1>

      <nav aria-label="Library sections" className="flex flex-wrap gap-2">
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
      </nav>

      {isLoading ? (
        <p role="status" className="text-sm text-neutral-600">
          Loading library…
        </p>
      ) : activeTab === 'favourites' ? (
        favoritePalettes.length === 0 ? (
          <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-6">
            <p className="text-sm text-neutral-700">
              No favourites yet. Browse palettes and tap the heart.
            </p>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              Browse palettes
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <div className="space-y-3 rounded-lg border border-neutral-200 bg-white p-6">
          <p className="text-sm text-neutral-700">You haven&apos;t made any palettes yet.</p>
          <Link
            to="/palettes/new"
            className="inline-flex min-h-11 items-center rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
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
              <div key={custom.id} className="space-y-2">
                <h2 className="text-lg font-semibold tracking-tight">{custom.name}</h2>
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
                    className="inline-flex min-h-11 items-center rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                  >
                    {`Edit ${custom.name}`}
                  </Link>

                  {isConfirming ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-neutral-900">
                        {`Delete ${custom.name}?`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void handleConfirmDelete(custom.id)
                        }}
                        className="min-h-11 rounded-md bg-rose-700 px-3 text-sm font-medium text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-11 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(custom.id)}
                      className="min-h-11 rounded-md border border-rose-300 bg-white px-3 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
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
