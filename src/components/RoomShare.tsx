import { Copy } from '@phosphor-icons/react'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'sonner'
import { copyText } from '../lib/clipboard'

export interface RoomShareProps {
  code: string
  shareUrl: string
}

export function RoomShare({ code, shareUrl }: RoomShareProps) {
  async function handleCopyLink() {
    const ok = await copyText(shareUrl)
    if (ok) {
      toast.success('Link copied')
    } else {
      toast.error("Couldn't copy the link. Copy it from the address bar instead.")
    }
  }

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface-raised p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 flex-col gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
            Room code
          </p>
          <p
            className="font-mono text-4xl font-bold tracking-[0.16em] text-text"
            data-testid="room-code"
          >
            {code}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-text-muted">Share this link with friends</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="max-w-full truncate rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs text-text">
              {shareUrl}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-text transition-colors duration-150 hover:bg-surface-sunken"
            >
              <Copy className="h-4 w-4" weight="bold" aria-hidden="true" />
              Copy link
            </button>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-center gap-2 rounded-xl border border-border bg-white p-3">
        <QRCodeSVG
          value={shareUrl}
          size={132}
          level="M"
          role="img"
          aria-label={`QR code to join room ${code}`}
        />
        <span className="font-mono text-[11px] font-medium text-neutral-700">Scan to join</span>
      </div>
    </div>
  )
}
