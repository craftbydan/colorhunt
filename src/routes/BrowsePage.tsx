import { useLiveQuery } from 'dexie-react-hooks'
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Browse palettes</h1>

        <div className="flex flex-wrap items-center gap-3">
          {activeColor !== null ? (
            <span className="text-sm font-medium text-neutral-700">Sorted by closest colour</span>
          ) : null}
          <label className="flex items-center gap-2 text-sm font-medium text-neutral-700">
            <span>Sort</span>
            <select
              aria-label="Sort palettes"
              value={sort}
              disabled={activeColor !== null}
              onChange={(event) => updateParams(tag, event.target.value as Sort)}
              className="min-h-11 rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="featured">Featured</option>
              <option value="lightest">Lightest first</option>
              <option value="darkest">Darkest first</option>
            </select>
          </label>
        </div>
      </div>

      <form onSubmit={handleColorSubmit} className="flex flex-wrap items-end gap-2" noValidate>
        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
          <span>Find by colour</span>
          <input
            type="text"
            placeholder="#1A2B3C"
            value={colorInput}
            onChange={(event) => setColorInput(event.target.value)}
            className="min-h-11 w-40 rounded-md border border-neutral-300 bg-white px-3 font-mono text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          />
        </label>
        <button
          type="submit"
          className="min-h-11 rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Find
        </button>
        <button
          type="button"
          onClick={handleClearColor}
          className="min-h-11 rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Clear
        </button>
      </form>

      {colorError !== null ? (
        <p role="alert" className="text-sm font-medium text-rose-700">
          {colorError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tag">
        <button
          type="button"
          aria-pressed={tag === null}
          onClick={() => updateParams(null, sort)}
          className={[
            'min-h-11 rounded-full border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900',
            tag === null
              ? 'border-neutral-900 bg-neutral-900 text-white'
              : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100',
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
                'min-h-11 rounded-full border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900',
                isPressed
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100',
              ].join(' ')}
            >
              {TAG_LABELS[entry]}
            </button>
          )
        })}
      </div>

      <p role="status" className="text-sm text-neutral-600">
        {`Showing ${visible.length} of ${filtered.length} palettes`}
      </p>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-white p-6 text-sm text-neutral-700">
          No palettes match this filter.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() =>
              setPagination({
                key: filterKey,
                count: visibleCount + PAGE_SIZE,
              })
            }
            className="min-h-11 rounded-md border border-neutral-300 bg-white px-5 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            Load more
          </button>
        </div>
      ) : null}
    </section>
  )
}
