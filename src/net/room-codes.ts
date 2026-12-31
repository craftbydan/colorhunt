export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const ROOM_CODE_LENGTH = 5

const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`)

export function createRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH)
  crypto.getRandomValues(bytes)
  let code = ''
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const byte = bytes[i] ?? 0
    code += ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length]
  }
  return code
}

export function normalizeRoomCode(input: string): string {
  return input.trim().toUpperCase()
}

export function isRoomCode(input: string): boolean {
  const normalized = normalizeRoomCode(input)
  return ROOM_CODE_PATTERN.test(normalized)
}

export function roomUrl(code: string): string {
  const normalized = normalizeRoomCode(code)
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://craftbydan.github.io'
  const base = import.meta.env.BASE_URL || '/colorhunt/'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  return `${origin}${normalizedBase}r/${normalized}`
}
