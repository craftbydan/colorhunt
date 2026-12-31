import { AlertCircle, Check, Heart } from 'lucide-react'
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
  | { kind: 'copied'; hex: Hex; index: number }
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

  async function handleCopy(hex: Hex, index: number) {
    const ok = await copyText(hex)
    if (ok) {
      setCopyStatus({ kind: 'copied', hex, index })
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
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface-raised"
    >
      <div className="grid grid-cols-4">
        {palette.colors.map((hex, index) => {
          const textColor = readableTextOn(hex)
          const isCopied = copyStatus?.kind === 'copied' && copyStatus.index === index
          return (
            <button
              key={`${palette.id}-${index}`}
              type="button"
              onClick={() => {
                void handleCopy(hex, index)
              }}
              aria-label={`Copy ${hex}`}
              style={{ backgroundColor: hex, color: textColor }}
              className={[
                'group relative flex min-h-32 w-full flex-col items-center justify-end gap-1 px-1 py-2.5 text-center font-mono text-xs font-medium tracking-tight transition-[opacity,box-shadow] duration-150 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current xl:min-h-40',
                isCopied ? 'ring-2 ring-inset ring-current' : 'hover:opacity-95',
              ].join(' ')}
            >
              {isCopied ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
              <span className="select-text leading-none">{hex}</span>
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1">
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
          {palette.tags.map((tag) => (
            <li
              key={tag}
              className="rounded border border-border bg-surface px-2 py-0.5 text-xs font-medium text-text-muted"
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
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-150 hover:bg-surface hover:text-text"
        >
          <Heart
            className={isFavorite ? 'h-5 w-5 fill-current text-danger' : 'h-5 w-5'}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="px-3 pb-1">
        <details className="text-xs text-text-muted">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium select-none hover:text-text">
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
                className="min-h-11 rounded-md border border-border bg-surface px-2 text-xs font-medium text-text transition-colors duration-150 hover:bg-surface-raised"
              >
                {EXPORT_FORMAT_LABELS[format]}
              </button>
            ))}
          </div>
        </details>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="flex min-h-6 items-center gap-1.5 px-3 pb-2.5 text-xs text-text-muted"
      >
        {copyStatus?.kind === 'copied' ? (
          <>
            <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
            <span>{`Copied ${copyStatus.hex}`}</span>
          </>
        ) : copyStatus?.kind === 'copied-format' ? (
          <>
            <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
            <span>{`Copied as ${copyStatus.label}`}</span>
          </>
        ) : copyStatus?.kind === 'failed' ? (
          <>
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-danger" aria-hidden="true" />
            <span className="text-danger">
              Copy failed. Select the hex text and copy it manually.
            </span>
          </>
        ) : null}
      </p>
    </article>
  )
}
