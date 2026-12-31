import { describe, expect, it } from 'vitest'
import { isHex, normalizeHex } from './hex'

describe('normalizeHex', () => {
  it('expands 3-digit hex without hash to uppercase #RRGGBB', () => {
    expect(normalizeHex('abc')).toBe('#AABBCC')
  })

  it('expands 3-digit hex with hash and mixed case', () => {
    expect(normalizeHex('#f0A')).toBe('#FF00AA')
  })

  it('trims whitespace and uppercases 6-digit hex', () => {
    expect(normalizeHex(' #1a2b3c ')).toBe('#1A2B3C')
    expect(normalizeHex('aabbcc')).toBe('#AABBCC')
    expect(normalizeHex('AABBCC')).toBe('#AABBCC')
  })

  it.each(['#12', '#GGGGGG', '#12345', '#AABBCCDD', '#ABCD', '', '   ', '##112233'])(
    'returns null for invalid input %j',
    (input) => {
      expect(normalizeHex(input)).toBeNull()
    },
  )
})

describe('isHex', () => {
  it('accepts strict uppercase #RRGGBB', () => {
    expect(isHex('#000000')).toBe(true)
    expect(isHex('#1A2B3C')).toBe(true)
    expect(isHex('#FFFFFF')).toBe(true)
  })

  it('rejects lowercase, shorthand, missing hash, and non-strings', () => {
    expect(isHex('#1a2b3c')).toBe(false)
    expect(isHex('#ABC')).toBe(false)
    expect(isHex('1A2B3C')).toBe(false)
    expect(isHex('#12345678')).toBe(false)
    expect(isHex(123456)).toBe(false)
    expect(isHex(null)).toBe(false)
  })
})
