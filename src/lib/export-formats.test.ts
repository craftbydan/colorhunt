import { describe, expect, it } from 'vitest'
import type { PaletteColors } from '../db/schema'
import { EXPORT_FORMAT_LABELS, exportPalette } from './export-formats'

const SAMPLE_COLORS: PaletteColors = ['#112233', '#445566', '#778899', '#AABBCC']

describe('exportPalette', () => {
  it('exports exact CSS variables format', () => {
    expect(exportPalette(SAMPLE_COLORS, 'css')).toBe(
      `:root {\n  --color-1: #112233;\n  --color-2: #445566;\n  --color-3: #778899;\n  --color-4: #AABBCC;\n}`,
    )
  })

  it('exports exact Tailwind theme format', () => {
    expect(exportPalette(SAMPLE_COLORS, 'tailwind')).toBe(
      `@theme {\n  --color-palette-1: #112233;\n  --color-palette-2: #445566;\n  --color-palette-3: #778899;\n  --color-palette-4: #AABBCC;\n}`,
    )
  })

  it('exports JSON with 2-space indentation', () => {
    expect(exportPalette(SAMPLE_COLORS, 'json')).toBe(JSON.stringify(SAMPLE_COLORS, null, 2))
  })

  it('exports plain text list without trailing newline', () => {
    const result = exportPalette(SAMPLE_COLORS, 'text')
    expect(result).toBe('#112233\n#445566\n#778899\n#AABBCC')
    expect(result.endsWith('\n')).toBe(false)
  })

  it('exposes the expected format labels', () => {
    expect(EXPORT_FORMAT_LABELS).toEqual({
      css: 'CSS variables',
      json: 'JSON',
      tailwind: 'Tailwind theme',
      text: 'Plain list',
    })
  })
})
