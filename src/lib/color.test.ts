import { describe, expect, it } from 'vitest'
import { contrastRatio, deltaE2000, lightness, readableTextOn } from './color'
import type { Hex } from './hex'

describe('deltaE2000', () => {
  it('returns 0 for identical colours', () => {
    expect(deltaE2000('#336699', '#336699')).toBe(0)
  })

  it('returns a value > 90 between black and white', () => {
    expect(deltaE2000('#000000', '#FFFFFF')).toBeGreaterThan(90)
  })

  it('gives a small distance for visually close colours', () => {
    expect(deltaE2000('#336699', '#34679A')).toBeLessThan(2)
  })
})

describe('lightness', () => {
  it('returns 0 for black and 1 for white', () => {
    expect(lightness('#000000')).toBeCloseTo(0, 4)
    expect(lightness('#FFFFFF')).toBeCloseTo(1, 4)
  })

  it('orders mid-tones between black and white', () => {
    const mid = lightness('#808080')
    expect(mid).toBeGreaterThan(0.4)
    expect(mid).toBeLessThan(0.7)
  })
})

describe('contrastRatio', () => {
  it('returns 21 for black and white and 1 for identical colours', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 4)
  })
})

describe('readableTextOn', () => {
  it('picks white text on black and black text on yellow', () => {
    expect(readableTextOn('#000000')).toBe('#FFFFFF')
    expect(readableTextOn('#FFFF00')).toBe('#000000')
  })

  it('achieves at least 4.5:1 contrast across a range of sample colours', () => {
    const samples: Hex[] = [
      '#000000',
      '#FFFFFF',
      '#808080',
      '#264653',
      '#2A9D8F',
      '#E9C46A',
      '#E76F51',
      '#FF0000',
      '#00FF00',
      '#0000FF',
      '#7C3AED',
      '#F59E0B',
      '#0F766E',
      '#1F2937',
      '#E5E7EB',
    ]
    for (const color of samples) {
      const fg = readableTextOn(color)
      expect(contrastRatio(color, fg)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
