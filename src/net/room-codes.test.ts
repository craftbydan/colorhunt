import { describe, expect, it } from 'vitest'
import {
  createRoomCode,
  isRoomCode,
  normalizeRoomCode,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  roomUrl,
} from './room-codes'

describe('room-codes', () => {
  it('generates 5-character codes using only the unambiguous alphabet', () => {
    for (let i = 0; i < 50; i++) {
      const code = createRoomCode()
      expect(code).toHaveLength(ROOM_CODE_LENGTH)
      expect(isRoomCode(code)).toBe(true)
      for (const ch of code) {
        expect(ROOM_CODE_ALPHABET).toContain(ch)
      }
    }
  })

  it('normalizes whitespace and casing', () => {
    expect(normalizeRoomCode('  ab3cd ')).toBe('AB3CD')
    expect(isRoomCode('  ab3cd ')).toBe(true)
  })

  it('rejects invalid room codes', () => {
    expect(isRoomCode('12')).toBe(false)
    expect(isRoomCode('ABCDEF')).toBe(false)
    expect(isRoomCode('ABC0O')).toBe(false)
    expect(isRoomCode('ABC1I')).toBe(false)
    expect(isRoomCode('AB-CD')).toBe(false)
    expect(isRoomCode('')).toBe(false)
  })

  it('builds an absolute room URL with base path and normalized code', () => {
    const url = roomUrl('ab3cd')
    const base = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`
    expect(url).toBe(`${window.location.origin}${base}r/AB3CD`)
  })
})
