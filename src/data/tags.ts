export const TAGS = [
  'pastel',
  'vivid',
  'muted',
  'warm',
  'cool',
  'earthy',
  'dark',
  'light',
  'retro',
  'nature',
  'sunset',
  'ocean',
] as const

export type Tag = (typeof TAGS)[number]

export const TAG_LABELS: Record<Tag, string> = {
  pastel: 'Pastel',
  vivid: 'Vivid',
  muted: 'Muted',
  warm: 'Warm',
  cool: 'Cool',
  earthy: 'Earthy',
  dark: 'Dark',
  light: 'Light',
  retro: 'Retro',
  nature: 'Nature',
  sunset: 'Sunset',
  ocean: 'Ocean',
}

const TAG_SET: ReadonlySet<string> = new Set(TAGS)

export function isTag(value: unknown): value is Tag {
  return typeof value === 'string' && TAG_SET.has(value)
}
