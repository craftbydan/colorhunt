import { Desktop, Moon, Sun } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { applyTheme, getStoredTheme, setStoredTheme, type ThemePreference } from '../lib/theme'

const OPTIONS: ReadonlyArray<{
  value: ThemePreference
  label: string
  Icon: typeof Desktop
}> = [
  { value: 'system', label: 'System', Icon: Desktop },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

export function ThemeToggle() {
  const [preference, setPreference] = useState<ThemePreference>(() => getStoredTheme())

  useEffect(() => {
    applyTheme(preference)
  }, [preference])

  function handleSelect(next: ThemePreference) {
    setPreference(next)
    setStoredTheme(next)
    applyTheme(next)
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex items-center rounded-lg border border-border bg-surface p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const checked = preference === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={label}
            onClick={() => handleSelect(value)}
            className={[
              'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors duration-150',
              checked
                ? 'bg-accent text-accent-text'
                : 'text-text-muted hover:bg-surface-raised hover:text-text',
            ].join(' ')}
          >
            <Icon className="h-4 w-4 shrink-0" weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
