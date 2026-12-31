import type { PaletteColors } from '../db/schema'

export type ExportFormat = 'css' | 'json' | 'tailwind' | 'text'

export const EXPORT_FORMAT_LABELS: Record<ExportFormat, string> = {
  css: 'CSS variables',
  json: 'JSON',
  tailwind: 'Tailwind theme',
  text: 'Plain list',
}

export function exportPalette(colors: PaletteColors, format: ExportFormat): string {
  switch (format) {
    case 'css':
      return [
        ':root {',
        ...colors.map((hex, index) => `  --color-${index + 1}: ${hex};`),
        '}',
      ].join('\n')
    case 'tailwind':
      return [
        '@theme {',
        ...colors.map((hex, index) => `  --color-palette-${index + 1}: ${hex};`),
        '}',
      ].join('\n')
    case 'json':
      return JSON.stringify(colors, null, 2)
    case 'text':
      return colors.join('\n')
  }
}
