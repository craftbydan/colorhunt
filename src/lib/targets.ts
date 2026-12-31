import { colornames } from 'color-name-list/bestof'
import { TARGET_COLORS, type TargetColor } from '../data/target-colors'
import { deltaE2000 } from './color'
import { isHex, type Hex } from './hex'
import { hashSeed, mulberry32, pickIndex } from './rng'

const DAILY_SEED_PREFIX = 'colorhunt-daily-'

function assertValidDate(date: Date): void {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError('Expected a valid Date')
  }
}

export function targetForSeed(seed: string): TargetColor {
  const rand = mulberry32(hashSeed(seed))
  const index = pickIndex(rand, TARGET_COLORS.length)
  return TARGET_COLORS[index]!
}

export function randomSeed(): string {
  const bytes = new Uint32Array(2)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (value) => value.toString(16).padStart(8, '0')).join('')
}

export function utcDateKey(date: Date): string {
  assertValidDate(date)
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function dailyTarget(date: Date): TargetColor {
  return targetForSeed(`${DAILY_SEED_PREFIX}${utcDateKey(date)}`)
}

export function msUntilNextUtcDay(date: Date): number {
  assertValidDate(date)
  const nextUtcMidnight = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  )
  return Math.max(0, nextUtcMidnight - date.getTime())
}

export function nearestColorName(hex: Hex): string {
  if (!isHex(hex)) {
    throw new RangeError(`Expected strict uppercase #RRGGBB hex, received: ${String(hex)}`)
  }
  let bestName = colornames[0]?.name ?? 'Unknown'
  let bestDistance = Number.POSITIVE_INFINITY
  for (const entry of colornames) {
    const entryHex = entry.hex.toUpperCase() as Hex
    const distance = deltaE2000(hex, entryHex)
    if (distance < bestDistance) {
      bestDistance = distance
      bestName = entry.name
    }
  }
  return bestName
}
