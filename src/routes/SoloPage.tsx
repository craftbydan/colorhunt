import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { readableTextOn } from '../lib/color'
import { randomSeed, targetForSeed } from '../lib/targets'

export function SoloPage() {
  const [seed, setSeed] = useState<string>(() => randomSeed())
  const target = targetForSeed(seed)
  const textColor = readableTextOn(target.hex)

  return (
    <section className="flex flex-col gap-6">
      <div
        className="-mx-4 flex min-h-72 flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:-mx-6 md:rounded-2xl md:mx-0"
        style={{ backgroundColor: target.hex, color: textColor }}
        data-testid="solo-target-swatch"
      >
        <p className="text-sm font-medium uppercase tracking-widest">Solo target</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{target.name}</h1>
        <p className="font-mono text-lg font-medium">{target.hex}</p>
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <p className="text-text-muted">Find something nearby that matches this colour.</p>
        <button
          type="button"
          onClick={() => setSeed(randomSeed())}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity hover:opacity-90"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          New colour
        </button>
      </div>
    </section>
  )
}
