import type { Hex } from '../lib/hex'

export interface TargetColor {
  name: string
  hex: Hex
}

/**
 * Curated everyday target colours copied verbatim from `color-name-list/bestof`
 * (uppercase `#RRGGBB`). Fairness rules enforced by `target-colors.test.ts`:
 * - OKLCH lightness between 0.30 and 0.90 (no near-black or near-white)
 * - OKLCH chroma <= 0.30 (no extreme neon)
 * - Spread across 9 hue families (reds, oranges, yellows, greens, blues,
 *   purples, pinks, browns, greys) with at least 5 entries per family
 * - Minimum pairwise ΔE2000 >= 8
 */
export const TARGET_COLORS: readonly TargetColor[] = [
  // Reds
  { name: 'Brick Red', hex: '#8F1402' },
  { name: 'Tomato', hex: '#EF4026' },
  { name: 'Ruby', hex: '#CA0147' },
  { name: 'Rosewood', hex: '#65000B' },
  { name: 'Berry', hex: '#990F4B' },
  { name: 'Paprika', hex: '#7C2D37' },

  // Oranges
  { name: 'Pumpkin', hex: '#FF7518' },
  { name: 'Apricot', hex: '#FFB16D' },
  { name: 'Copper', hex: '#B87333' },
  { name: 'Rust', hex: '#A83C09' },
  { name: 'Persimmon', hex: '#E59B34' },
  { name: 'Salmon', hex: '#FF796C' },

  // Yellows
  { name: 'Mustard', hex: '#CEB301' },
  { name: 'Gold', hex: '#FFD700' },
  { name: 'Honey', hex: '#AE8934' },
  { name: 'Pear', hex: '#D1E231' },
  { name: 'Cantaloupe', hex: '#FFD479' },

  // Greens
  { name: 'Sage', hex: '#87AE73' },
  { name: 'Olive', hex: '#808010' },
  { name: 'Pine', hex: '#2B5D34' },
  { name: 'Mint', hex: '#3EB489' },
  { name: 'Emerald', hex: '#028F1E' },
  { name: 'Teal', hex: '#008080' },
  { name: 'Avocado', hex: '#568203' },
  { name: 'Kelp', hex: '#4D503C' },
  { name: 'Turquoise', hex: '#06C2AC' },
  { name: 'Celadon', hex: '#ACE1AF' },
  { name: 'Shamrock', hex: '#009E60' },
  { name: 'Basil', hex: '#879F84' },

  // Blues
  { name: 'Baby Blue', hex: '#A2CFFE' },
  { name: 'Cobalt', hex: '#030AA7' },
  { name: 'Royal Blue', hex: '#4169E1' },
  { name: 'Denim', hex: '#2243B6' },
  { name: 'Cerulean', hex: '#55AAEE' },
  { name: 'Azure', hex: '#007FFF' },
  { name: 'Indigo', hex: '#4B0082' },
  { name: 'Aqua', hex: '#0FF0FE' },
  { name: 'Sky', hex: '#76D6FF' },

  // Purples
  { name: 'Lavender', hex: '#B56EDC' },
  { name: 'Lilac', hex: '#CEA2FD' },
  { name: 'Plum', hex: '#66386A' },
  { name: 'Violet', hex: '#9A0EEA' },
  { name: 'Orchid', hex: '#7A81FF' },
  { name: 'Purple', hex: '#800080' },

  // Pinks
  { name: 'Bubblegum', hex: '#FF85FF' },
  { name: 'Hot Pink', hex: '#FF028D' },
  { name: 'Fuchsia', hex: '#ED0DD9' },
  { name: 'Baby Pink', hex: '#FFB7CE' },
  { name: 'Strawberry', hex: '#FB2943' },
  { name: 'Hibiscus', hex: '#B6316C' },

  // Browns
  { name: 'Coffee', hex: '#6F4E37' },
  { name: 'Espresso', hex: '#4E312D' },
  { name: 'Beige', hex: '#E6DAA6' },
  { name: 'Khaki', hex: '#C3B091' },
  { name: 'Hazelnut', hex: '#A8715A' },
  { name: 'Brown', hex: '#653700' },

  // Greys
  { name: 'Charcoal', hex: '#343837' },
  { name: 'Pebble', hex: '#9D9880' },
  { name: 'Silver', hex: '#C0C0C0' },
  { name: 'Iron', hex: '#5E5E5E' },
  { name: 'Grey', hex: '#808080' },
  { name: 'Granite', hex: '#746A5E' },
  { name: 'Obsidian', hex: '#445055' },
]
