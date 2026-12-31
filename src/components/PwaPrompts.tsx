import { WifiSlash } from '@phosphor-icons/react'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useOnlineStatus } from '../lib/online'

const UPDATE_TOAST_ID = 'pwa-update-available'

export function PwaPrompts() {
  const isOnline = useOnlineStatus()
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    if (!needRefresh) {
      return
    }
    toast.info('Update available', {
      id: UPDATE_TOAST_ID,
      duration: Infinity,
      description: 'A newer version of colorhunt is ready.',
      action: {
        label: 'Reload',
        onClick: () => {
          void updateServiceWorker(true)
        },
      },
    })
  }, [needRefresh, updateServiceWorker])

  if (isOnline) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-banner"
      className="border-b border-border bg-surface-sunken px-4 py-2 text-center text-sm font-medium text-text"
    >
      <span className="inline-flex items-center justify-center gap-2">
        <WifiSlash className="h-4 w-4 shrink-0 text-text-muted" weight="bold" aria-hidden="true" />
        You&apos;re offline. Solo and Daily still work.
      </span>
    </div>
  )
}
