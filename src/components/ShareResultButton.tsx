import { ShareNetwork } from '@phosphor-icons/react'
import { useState } from 'react'
import { toast } from 'sonner'
import { resultCardBlob, type ResultCardData } from '../lib/result-card'
import { shareResultCard } from '../lib/share-result'

export interface ShareResultButtonProps {
  data: ResultCardData
  label?: string
  variant?: 'primary' | 'secondary'
  ariaLabel?: string
}

function buildFilename(data: ResultCardData): string {
  const datePart = new Date(data.playedAt).toISOString().slice(0, 10)
  return `colorhunt-${data.mode}-${datePart}-${data.score}.png`
}

export function ShareResultButton({
  data,
  label = 'Share result',
  variant = 'secondary',
  ariaLabel,
}: ShareResultButtonProps) {
  const [busy, setBusy] = useState(false)

  async function handleShare() {
    if (busy) {
      return
    }
    setBusy(true)
    try {
      const blob = await resultCardBlob(data)
      const outcome = await shareResultCard(blob, buildFilename(data))
      if (outcome === 'shared') {
        toast.success('Result shared')
      } else if (outcome === 'downloaded') {
        toast.success('Image downloaded')
      }
    } catch {
      toast.error("Couldn't create the image.")
    } finally {
      setBusy(false)
    }
  }

  const baseClass =
    variant === 'primary'
      ? 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90 disabled:opacity-60'
      : 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken disabled:opacity-60'

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      disabled={busy}
      aria-label={ariaLabel}
      className={baseClass}
    >
      <ShareNetwork className="h-4 w-4" weight="bold" aria-hidden="true" />
      {label}
    </button>
  )
}
