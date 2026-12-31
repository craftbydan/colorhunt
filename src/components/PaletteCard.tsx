import { Heart } from 'lucide-react'
import { useState } from 'react'
import { TAG_LABELS } from '../data/tags'
import type { Hex, Palette } from '../db/schema'
import { copyText } from '../lib/clipboard'
import { readableTextOn } from '../lib/color'
import { EXPORT_FORMAT_LABELS, type ExportFormat, exportPalette } from '../lib/export-formats'

export interface PaletteCardProps {
  palette: Palette
  isFavorite: boolean
  isFavoriteLoading?: boolean
  onToggleFavorite: (id: string) => void
}

const EXPORT_FORMATS: readonly ExportFormat[] = ['css', 'json', 'tailwind', 'text']

type CopyStatus =
  | { kind: 'copied'; hex: Hex }
  | { kind: 'copied-format'; label: string }
  | { kind: 'failed' }
  | null

export function PaletteCard({
  palette,
  isFavorite,
  isFavoriteLoading = false,
  onToggleFavorite,
}: PaletteCardProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null)

  async function handleCopy(hex: Hex) {
    const ok = await copyText(hex)
    if (ok) {
      setCopyStatus({ kind: 'copied', hex })
    } else {
      setCopyStatus({ kind: 'failed' })
    }
  }

  async function handleCopyFormat(format: ExportFormat) {
    const text = exportPalette(palette.colors, format)
    const ok = await copyText(text)
    if (ok) {
      setCopyStatus({ kind: 'copied-format', label: EXPORT_FORMAT_LABELS[format] })
    } else {
      setCopyStatus({ kind: 'failed' })
    }
  }

  return (
    <article
      aria-label={`Palette ${palette.name ?? palette.id}`}
      className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs"
    >
      <div className="flex flex-col">
        {palette.colors.map((hex, index) => {
          const textColor = readableTextOn(hex)
          return (
            <button
              key={`${palette.id}-${index}`}
              type="button"
              onClick={() => {
                void handleCopy(hex)
              }}
              aria-label={`Copy ${hex}`}
              style={{ backgroundColor: hex, color: textColor }}
              className="flex min-h-11 w-full items-center justify-between px-3 py-2 text-left font-mono text-xs font-medium tracking-wide focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current"
            >
              <span className="select-text">{hex}</span>
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
          {palette.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700"
            >
              {TAG_LABELS[tag]}
            </li>
          ))}
        </ul>

        <button
          type="button"
          aria-pressed={isFavorite}
          aria-busy={isFavoriteLoading ? true : undefined}
          aria-label="Favourite palette"
          onClick={() => onToggleFavorite(palette.id)}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          <Heart
            className={isFavorite ? 'h-5 w-5 fill-rose-600 text-rose-600' : 'h-5 w-5'}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="px-3 pb-2">
        <details className="text-xs text-neutral-700">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium select-none hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900">
            Copy as…
          </summary>
          <div className="grid grid-cols-2 gap-1.5 pt-1 pb-2">
            {EXPORT_FORMATS.map((format) => (
              <button
                key={format}
                type="button"
                onClick={() => {
                  void handleCopyFormat(format)
                }}
                className="min-h-11 rounded-md border border-neutral-200 bg-neutral-50 px-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
              >
                {EXPORT_FORMAT_LABELS[format]}
              </button>
            ))}
          </div>
        </details>
      </div>

      <p role="status" aria-live="polite" className="min-h-5 px-3 pb-2 text-xs text-neutral-700">
        {copyStatus?.kind === 'copied'
          ? `Copied ${copyStatus.hex}`
          : copyStatus?.kind === 'copied-format'
            ? `Copied as ${copyStatus.label}`
            : copyStatus?.kind === 'failed'
              ? 'Copy failed. Select the hex text and copy it manually.'
              : ''}
      </p>
    </article>
  )
}
