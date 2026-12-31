import { Globe, Person, UsersThree } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { COLOR_PAIRS } from '../data/color-pairs'

const DEFAULT_PAIR = {
  bg: '#82241F',
  bgName: 'Vandyke Red',
  fg: '#B5DECC',
  fgName: 'Turquoise Green',
} as const

export function HomePage() {
  const [pairIndex, setPairIndex] = useState(0)
  const pair = COLOR_PAIRS[pairIndex] ?? COLOR_PAIRS[0] ?? DEFAULT_PAIR

  function cyclePair() {
    setPairIndex((prev) => (prev + 1) % COLOR_PAIRS.length)
  }

  return (
    <section className="flex w-full flex-col items-center justify-center gap-4">
      <div
        data-testid="home-poster-card"
        style={{
          backgroundColor: pair.bg,
          borderColor: pair.fg,
          color: pair.fg,
        }}
        className="relative flex aspect-[9/16] max-h-[76dvh] w-full max-w-[390px] flex-col justify-between rounded-[18px] border-2 p-6 transition-colors duration-200"
      >
        <div className="flex justify-end">
          <span className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase">
            CRAFTBYDAN
          </span>
        </div>

        <h1 className="font-display text-left text-[clamp(2.5rem,10.5vw,3.35rem)] leading-none font-extrabold tracking-[-0.04em] uppercase">
          HEXHUNTER
        </h1>

        <div className="flex items-center gap-3">
          <Link
            to="/solo"
            aria-label="Play solo"
            title="Play solo"
            style={{
              backgroundColor: `color-mix(in srgb, ${pair.fg} 12%, transparent)`,
              color: pair.fg,
            }}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-opacity duration-150 hover:opacity-80"
          >
            <Person className="h-5 w-5" weight="bold" aria-hidden="true" />
          </Link>

          <Link
            to="/friends"
            title="Play with friends"
            style={{
              backgroundColor: `color-mix(in srgb, ${pair.fg} 12%, transparent)`,
              color: pair.fg,
            }}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold tracking-[0.08em] uppercase transition-opacity duration-150 hover:opacity-80"
          >
            <UsersThree className="h-4 w-4" weight="bold" aria-hidden="true" />
            <span>CODE</span>
            <span className="sr-only"> — Play with friends</span>
          </Link>

          <Link
            to="/daily"
            aria-label="Daily colour"
            title="Daily colour"
            style={{
              backgroundColor: `color-mix(in srgb, ${pair.fg} 12%, transparent)`,
              color: pair.fg,
            }}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-opacity duration-150 hover:opacity-80"
          >
            <Globe className="h-5 w-5" weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <button
        type="button"
        onClick={cyclePair}
        className="flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-center transition-opacity duration-150 hover:opacity-75"
      >
        <span className="sr-only">Change poster colours: </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            <span
              className="h-3.5 w-3.5 rounded-[2px] border border-border-strong"
              style={{ backgroundColor: pair.bg }}
            />
            <span
              className="h-3.5 w-3.5 rounded-[2px] border border-border-strong"
              style={{ backgroundColor: pair.fg }}
            />
          </span>
          <span className="text-[11px] font-bold tracking-[0.06em] text-text uppercase">
            {pair.bgName} / {pair.fgName}
          </span>
        </span>
        <span className="font-mono text-[11px] font-medium tracking-[0.04em] text-text-muted">
          {pair.bg} / {pair.fg}
        </span>
      </button>
    </section>
  )
}
