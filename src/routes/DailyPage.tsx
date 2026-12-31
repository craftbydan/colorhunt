import { Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { readableTextOn } from '../lib/color'
import { dailyTarget, msUntilNextUtcDay, utcDateKey } from '../lib/targets'

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0')
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

export function DailyPage() {
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => {
      window.clearInterval(id)
    }
  }, [])

  const dateKey = utcDateKey(now)
  const target = dailyTarget(now)
  const textColor = readableTextOn(target.hex)
  const countdown = formatCountdown(msUntilNextUtcDay(now))

  return (
    <section className="flex flex-col gap-6">
      <div
        className="-mx-4 flex min-h-72 flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:-mx-6 md:mx-0 md:rounded-2xl"
        style={{ backgroundColor: target.hex, color: textColor }}
        data-testid="daily-target-swatch"
      >
        <p className="text-sm font-medium uppercase tracking-widest">
          Daily colour · {dateKey} UTC
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{target.name}</h1>
        <p className="font-mono text-lg font-medium">{target.hex}</p>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-surface-raised p-4 sm:flex-row">
        <p className="text-sm text-text-muted">One shared colour worldwide each UTC day.</p>
        <p className="inline-flex items-center gap-2 font-mono text-sm font-medium text-text">
          <Clock className="h-4 w-4 text-text-muted" aria-hidden="true" />
          Next colour in {countdown}
        </p>
      </div>
    </section>
  )
}
