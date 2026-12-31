import { useLiveQuery } from 'dexie-react-hooks'
import { AlertCircle } from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PaletteCard } from '../components/PaletteCard'
import { SEED_PALETTES } from '../data/seed'
import { TAG_LABELS, TAGS, type Tag } from '../data/tags'
import { listFavorites, toggleFavorite } from '../db/favorites-repo'
import { rankByColorSimilarity } from '../lib/color-ops'
import { normalizeHex } from '../lib/hex'
import { filterPalettes, parseBrowseParams, seedToPalette, type Sort } from '../lib/palette-filter'

const PAGE_SIZE = 24
const ALL_SEED_PALETTES = SEED_PALETTES.map(seedToPalette)

function parseColorParam(params: URLSearchParams) {
  const raw = params.get('color')
  if (raw === null) {
    return null
  }
  return normalizeHex(raw)
}

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { tag, sort } = parseBrowseParams(searchParams)
  const activeColor = parseColorParam(searchParams)
  const [colorInput, setColorInput] = useState(activeColor ?? '')
  const [colorError, setColorError] = useState<string | null>(null)
  const filterKey = `${tag ?? 'all'}:${sort}:${activeColor ?? 'none'}`
  const [pagination, setPagination] = useState<{ key: string; count: number }>({
    key: filterKey,
    count: PAGE_SIZE,
  })
  const visibleCount = pagination.key === filterKey ? pagination.count : PAGE_SIZE

  const favorites = useLiveQuery(() => listFavorites(), [])
  const favoriteIds = useMemo(() => {
    return new Set(favorites?.map((favorite) => favorite.paletteId) ?? [])
  }, [favorites])

  const filtered = useMemo(() => {
    if (activeColor !== null) {
      const tagged = filterPalettes(ALL_SEED_PALETTES, { tag, sort: 'featured' })
      return rankByColorSimilarity(tagged, activeColor)
    }
    return filterPalettes(ALL_SEED_PALETTES, { tag, sort })
  }, [tag, sort, activeColor])
  const visible = filtered.slice(0, visibleCount)
  const hasMore = visible.length < filtered.length

  function updateParams(
    nextTag: Tag | null,
    nextSort: Sort,
    nextColor: string | null = activeColor,
  ) {
    const next = new URLSearchParams()
    if (nextTag !== null) {
      next.set('tag', nextTag)
    }
    if (nextSort !== 'featured') {
      next.set('sort', nextSort)
    }
    if (nextColor !== null) {
      next.set('color', nextColor.replace(/^#/, ''))
    }
    setSearchParams(next)
  }

  function handleColorSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = normalizeHex(colorInput)
    if (normalized === null) {
      setColorError('Enter a hex like #1A2B3C.')
      return
    }
    setColorError(null)
    setColorInput(normalized)
    updateParams(tag, sort, normalized)
  }

  function handleClearColor() {
    setColorInput('')
    setColorError(null)
    updateParams(tag, sort, null)
  }

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-text">Browse palettes</h1>
        <p className="text-sm text-text-muted">
          Click any stripe to copy its hex, filter by tag, or search for the closest colour match.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface-raised p-4 md:flex-row md:items-end md:justify-between">
        <form onSubmit={handleColorSubmit} className="flex flex-wrap items-end gap-2" noValidate>
          <label className="flex flex-col gap-1 text-sm font-medium text-text">
            <span>Find by colour</span>
            <input
              type="text"
              placeholder="#1A2B3C"
              value={colorInput}
              onChange={(event) => setColorInput(event.target.value)}
              className="min-h-11 w-36 rounded-md border border-border bg-surface px-3 font-mono text-sm text-text placeholder:text-text-muted"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
          >
            Find
          </button>
          <button
            type="button"
            onClick={handleClearColor}
            className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-raised"
          >
            Clear
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 md:justify-end">
          {activeColor !== null ? (
            <span className="text-sm font-medium text-text-muted">Sorted by closest colour</span>
          ) : null}
          <label className="flex items-center gap-2 text-sm font-medium text-text">
            <span>Sort</span>
            <select
              aria-label="Sort palettes"
              value={sort}
              disabled={activeColor !== null}
              onChange={(event) => updateParams(tag, event.target.value as Sort)}
              className="min-h-11 rounded-md border border-border bg-surface px-3 text-sm text-text disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="featured">Featured</option>
              <option value="lightest">Lightest first</option>
              <option value="darkest">Darkest first</option>
            </select>
          </label>
        </div>
      </div>

      {colorError !== null ? (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm font-medium text-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{colorError}</span>
        </p>
      ) : null}

      <div
        className="-mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0"
        role="group"
        aria-label="Filter by tag"
      >
        <button
          type="button"
          aria-pressed={tag === null}
          onClick={() => updateParams(null, sort)}
          className={[
            'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150',
            tag === null
              ? 'border-accent bg-accent text-accent-text'
              : 'border-border bg-surface-raised text-text-muted hover:text-text',
          ].join(' ')}
        >
          All
        </button>
        {TAGS.map((entry) => {
          const isPressed = tag === entry
          return (
            <button
              key={entry}
              type="button"
              aria-pressed={isPressed}
              onClick={() => updateParams(entry, sort)}
              className={[
                'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                isPressed
                  ? 'border-accent bg-accent text-accent-text'
                  : 'border-border bg-surface-raised text-text-muted hover:text-text',
              ].join(' ')}
            >
              {TAG_LABELS[entry]}
            </button>
          )
        })}
      </div>

      <p role="status" className="text-sm text-text-muted">
        {`Showing ${visible.length} of ${filtered.length} palettes`}
      </p>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-raised p-10 text-center">
          <p className="text-sm text-text-muted">No palettes match this filter.</p>
          <button
            type="button"
            onClick={() => updateParams(null, 'featured', null)}
            className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((palette) => (
            <PaletteCard
              key={palette.id}
              palette={palette}
              isFavorite={favoriteIds.has(palette.id)}
              isFavoriteLoading={favorites === undefined}
              onToggleFavorite={(id) => {
                void toggleFavorite(id)
              }}
            />
          ))}
        </div>
      )}

      {hasMore ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() =>
              setPagination({
                key: filterKey,
                count: visibleCount + PAGE_SIZE,
              })
            }
            className="min-h-11 rounded-md border border-border bg-surface-raised px-5 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface"
          >
            Load more
          </button>
        </div>
      ) : null}
    </section>
  )
}
