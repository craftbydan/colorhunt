import { Dialog } from '@base-ui/react/dialog'
import { type FormEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { MAX_NICKNAME_LENGTH, NICKNAME_ERROR_MESSAGE, setNickname } from '../db/settings-repo'

export interface NicknameDialogProps {
  open: boolean
  initialValue?: string
  onSaved: (nickname: string) => void
  onCancel?: () => void
}

export function NicknameDialog({
  open,
  initialValue = '',
  onSaved,
  onCancel,
}: NicknameDialogProps) {
  const inputId = useId()
  const errorId = useId()
  const [value, setValue] = useState(initialValue)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setValue(initialValue)
      setError(null)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) {
      return
    }
    setSaving(true)
    setError(null)
    try {
      const saved = await setNickname(value)
      toast.success(`Nickname saved: ${saved}`)
      onSaved(saved)
    } catch {
      setError(NICKNAME_ERROR_MESSAGE)
    } finally {
      setSaving(false)
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && onCancel) {
      onCancel()
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange} disablePointerDismissal={!onCancel}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/55" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-surface-raised p-6 text-text shadow-lg">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="font-display text-2xl font-bold tracking-tight text-text">
                Pick a nickname
              </Dialog.Title>
              <Dialog.Description className="text-sm text-text-muted">
                Stored only on this device. No sign-up.
              </Dialog.Description>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={inputId} className="text-sm font-medium text-text">
                Nickname
              </label>
              <input
                id={inputId}
                type="text"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                maxLength={MAX_NICKNAME_LENGTH + 5}
                autoComplete="nickname"
                aria-invalid={error ? true : undefined}
                aria-errormessage={error ? errorId : undefined}
                className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 text-base text-text"
              />
              {error ? (
                <p id={errorId} role="alert" className="text-sm font-medium text-danger">
                  {error}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-sunken"
                >
                  Cancel
                </button>
              ) : null}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
              >
                Save nickname
              </button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
