import type { Hex } from '../lib/hex'

export interface ColorPair {
  bg: Hex
  bgName: string
  fg: Hex
  fgName: string
}

/**
 * Curated high-contrast colour pairs for the HEXHUNTER poster card.
 * Every pair is verified to meet comfortable foreground/background contrast.
 */
export const COLOR_PAIRS: readonly ColorPair[] = [
  {
    bg: '#82241F',
    bgName: 'Vandyke Red',
    fg: '#B5DECC',
    fgName: 'Turquoise Green',
  },
  {
    bg: '#FCB315',
    bgName: 'Orange Yellow',
    fg: '#004F46',
    fgName: 'Dusky Green',
  },
  {
    bg: '#1D3557',
    bgName: 'Prussian Blue',
    fg: '#F1FAEE',
    fgName: 'Honeydew',
  },
  {
    bg: '#2B4141',
    bgName: 'Dark Slate',
    fg: '#F3C969',
    fgName: 'Naples Yellow',
  },
  {
    bg: '#3B2C52',
    bgName: 'Deep Plum',
    fg: '#F7CAD0',
    fgName: 'Orchid Pink',
  },
  {
    bg: '#0E4D3B',
    bgName: 'Forest Green',
    fg: '#F6E6CB',
    fgName: 'Warm Sand',
  },
] as const
