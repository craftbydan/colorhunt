export type Hex = `#${string}`

const STRICT_HEX_RE = /^#[0-9A-F]{6}$/
const INPUT_HEX_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export function normalizeHex(input: string): Hex | null {
  const trimmed = input.trim()
  const match = INPUT_HEX_RE.exec(trimmed)
  if (!match) {
    return null
  }
  const digits = match[1]
  if (!digits) {
    return null
  }
  const expanded =
    digits.length === 3
      ? digits
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : digits
  return `#${expanded.toUpperCase()}` as Hex
}

export function isHex(value: unknown): value is Hex {
  return typeof value === 'string' && STRICT_HEX_RE.test(value)
}
