import { Clock } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { readableTextOn } from '../lib/color'
import { getTargetRevealTransition } from '../lib/motion'
import { dailyTarget, msUntilNextUtcDay, utcDateKey } from '../lib/targets'

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0')
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

export function DailyPage() {
  const prefersReducedMotion = useReducedMotion() ?? false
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
  const revealTransition = getTargetRevealTransition(prefersReducedMotion)

  return (
    <section className="flex flex-col gap-6">
      <div
        className="-mx-4 flex min-h-80 flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:-mx-6 md:mx-0 md:rounded-3xl"
        style={{ backgroundColor: target.hex, color: textColor }}
        data-testid="daily-target-swatch"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em]">
          Daily colour · {dateKey} UTC
        </p>
        <motion.h1
          key={dateKey}
          initial={prefersReducedMotion ? false : { y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={revealTransition}
          className="font-display text-[var(--text-target)] leading-[1.02] font-bold tracking-tight"
        >
          {target.name}
        </motion.h1>
        <p className="font-mono text-lg font-medium">{target.hex}</p>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-surface-raised p-5 sm:flex-row">
        <p className="text-sm text-text-muted">One shared colour worldwide each UTC day.</p>
        <p className="inline-flex items-center gap-2 font-mono text-sm font-semibold tabular-nums text-text">
          <Clock className="h-4 w-4 text-text-muted" weight="bold" aria-hidden="true" />
          Next colour in {countdown}
        </p>
      </div>
    </section>
  )
}
