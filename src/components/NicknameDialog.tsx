import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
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
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const inputId = useId()
  const helperId = useId()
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

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal()
        } else {
          dialog.setAttribute('open', '')
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close()
      } else {
        dialog.removeAttribute('open')
      }
    }
  }, [open])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) {
      return
    }
    setSaving(true)
    setError(null)
    try {
      const saved = await setNickname(value)
      onSaved(saved)
    } catch {
      setError(NICKNAME_ERROR_MESSAGE)
    } finally {
      setSaving(false)
    }
  }

  function handleCancel(event: React.SyntheticEvent<HTMLDialogElement>) {
    if (!onCancel) {
      event.preventDefault()
      return
    }
    event.preventDefault()
    onCancel()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      className="m-auto w-[min(92vw,26rem)] rounded-xl border border-border bg-surface-raised p-6 text-text shadow-lg backdrop:bg-black/50"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-xl font-bold tracking-tight text-text">
            Pick a nickname
          </h2>
          <p id={helperId} className="text-sm text-text-muted">
            Stored only on this device. No sign-up.
          </p>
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
            aria-describedby={error ? `${helperId} ${errorId}` : helperId}
            className="min-h-11 rounded-md border border-border bg-surface px-3 text-base text-text"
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
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-raised"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
          >
            Save nickname
          </button>
        </div>
      </form>
    </dialog>
  )
}
