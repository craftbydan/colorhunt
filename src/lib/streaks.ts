const UTC_DATE_KEY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

export interface StreakResult {
  current: number
  longest: number
}

/**
 * Parses a strict YYYY-MM-DD UTC date key into an integer UTC epoch day.
 * Returns null for malformed strings or impossible calendar dates (e.g. 2026-02-30).
 */
export function parseUtcDateKey(key: string): number | null {
  const match = UTC_DATE_KEY_REGEX.exec(key)
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null
  }
  const timestamp = Date.UTC(year, month - 1, day, 0, 0, 0, 0)
  const check = new Date(timestamp)
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return Math.floor(timestamp / MS_PER_DAY)
}

/**
 * Computes current and longest UTC daily streaks.
 * - Duplicate keys count once.
 * - Malformed keys are ignored.
 * - Playing today or yesterday keeps the current streak alive.
 */
export function computeStreak(dailyKeys: string[], todayKey: string): StreakResult {
  const daySet = new Set<number>()
  for (const key of dailyKeys) {
    const day = parseUtcDateKey(key)
    if (day !== null) {
      daySet.add(day)
    }
  }

  if (daySet.size === 0) {
    return { current: 0, longest: 0 }
  }

  const sortedDays = [...daySet].sort((a, b) => a - b)
  let longest = 1
  let run = 1
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = sortedDays[i - 1]!
    const curr = sortedDays[i]!
    if (curr === prev + 1) {
      run += 1
      if (run > longest) {
        longest = run
      }
    } else {
      run = 1
    }
  }

  const todayDay = parseUtcDateKey(todayKey)
  if (todayDay === null) {
    return { current: 0, longest }
  }

  let cursor: number | null = null
  if (daySet.has(todayDay)) {
    cursor = todayDay
  } else if (daySet.has(todayDay - 1)) {
    cursor = todayDay - 1
  }

  let current = 0
  while (cursor !== null && daySet.has(cursor)) {
    current += 1
    cursor -= 1
  }

  return { current, longest }
}
