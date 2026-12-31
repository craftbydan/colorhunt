import { describe, expect, it } from 'vitest'
import {
  CustomPaletteInputSchema,
  MAX_NAME_LENGTH,
  MAX_TAGS,
  RepoError,
  SeedPaletteSchema,
} from './schema'

describe('CustomPaletteInputSchema', () => {
  it('trims name, normalises hex colours, and accepts valid tags', () => {
    const parsed = CustomPaletteInputSchema.parse({
      name: '  Autumn Dusk  ',
      colors: ['abc', ' #1a2b3c ', '#F00', '00ff88'],
      tags: ['warm', 'sunset'],
    })
    expect(parsed).toEqual({
      name: 'Autumn Dusk',
      colors: ['#AABBCC', '#1A2B3C', '#FF0000', '#00FF88'],
      tags: ['warm', 'sunset'],
    })
  })

  it('rejects blank names, overly long names, wrong colour count, invalid hex, and duplicate or excess tags', () => {
    expect(
      CustomPaletteInputSchema.safeParse({
        name: '   ',
        colors: ['#111111', '#222222', '#333333', '#444444'],
        tags: [],
      }).success,
    ).toBe(false)

    expect(
      CustomPaletteInputSchema.safeParse({
        name: 'a'.repeat(MAX_NAME_LENGTH + 1),
        colors: ['#111111', '#222222', '#333333', '#444444'],
        tags: [],
      }).success,
    ).toBe(false)

    expect(
      CustomPaletteInputSchema.safeParse({
        name: 'Three colours',
        colors: ['#111111', '#222222', '#333333'],
        tags: [],
      }).success,
    ).toBe(false)

    expect(
      CustomPaletteInputSchema.safeParse({
        name: 'Bad hex',
        colors: ['#12G', '#222222', '#333333', '#444444'],
        tags: [],
      }).success,
    ).toBe(false)

    expect(
      CustomPaletteInputSchema.safeParse({
        name: 'Too many tags',
        colors: ['#111111', '#222222', '#333333', '#444444'],
        tags: ['warm', 'cool', 'dark', 'light'].slice(0, MAX_TAGS + 1),
      }).success,
    ).toBe(false)

    expect(
      CustomPaletteInputSchema.safeParse({
        name: 'Dup tags',
        colors: ['#111111', '#222222', '#333333', '#444444'],
        tags: ['warm', 'warm'],
      }).success,
    ).toBe(false)
  })
})

describe('SeedPaletteSchema', () => {
  it('requires at least 1 tag and strict uppercase hex', () => {
    expect(
      SeedPaletteSchema.safeParse({
        id: 's-001',
        colors: ['#112233', '#445566', '#778899', '#AABBCC'],
        tags: [],
      }).success,
    ).toBe(false)

    expect(
      SeedPaletteSchema.safeParse({
        id: 's-001',
        colors: ['#112233', '#445566', '#778899', '#aabbcc'],
        tags: ['ocean'],
      }).success,
    ).toBe(false)
  })
})

describe('RepoError', () => {
  it('preserves code and message', () => {
    const err = new RepoError('INVALID_INPUT', 'bad')
    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('RepoError')
    expect(err.code).toBe('INVALID_INPUT')
    expect(err.message).toBe('bad')
  })
})
