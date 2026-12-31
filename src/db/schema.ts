import { z } from 'zod'
import { isHex, normalizeHex, type Hex } from '../lib/hex'

export type { Hex }

export const MAX_NAME_LENGTH = 40
export const MAX_TAGS = 3

// Legacy v1 tag list retained for Dexie version(1) customPalettes type compatibility.
const LEGACY_TAGS = [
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

export const HexSchema = z.string().refine(isHex, {
  message: 'Must be an uppercase #RRGGBB hex colour',
})

export const HexInputSchema = z.string().transform((value, ctx) => {
  const normalized = normalizeHex(value)
  if (normalized === null) {
    ctx.addIssue({
      code: 'custom',
      message: 'Invalid hex colour',
    })
    return z.NEVER
  }
  return normalized
})

export const TagSchema = z.enum(LEGACY_TAGS)

export const PaletteColorsSchema = z.tuple([HexSchema, HexSchema, HexSchema, HexSchema])

export const PaletteColorsInputSchema = z.tuple([
  HexInputSchema,
  HexInputSchema,
  HexInputSchema,
  HexInputSchema,
])

export type PaletteColors = [Hex, Hex, Hex, Hex]

const UniqueTagsSchema = z
  .array(TagSchema)
  .max(MAX_TAGS)
  .refine((tags) => new Set(tags).size === tags.length, {
    message: 'Tags must be unique',
  })

export const CustomPaletteInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(MAX_NAME_LENGTH, `Name must be at most ${MAX_NAME_LENGTH} characters`),
  colors: PaletteColorsInputSchema,
  tags: UniqueTagsSchema,
})

export type CustomPaletteInput = z.input<typeof CustomPaletteInputSchema>

export const CustomPaletteSchema = z.object({
  id: z.string().regex(/^c-[0-9a-f-]{36}$/),
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  colors: PaletteColorsSchema,
  tags: UniqueTagsSchema,
  createdAt: z.number().finite(),
  updatedAt: z.number().finite(),
})

export type CustomPalette = z.output<typeof CustomPaletteSchema>

export const SeedPaletteSchema = z.object({
  id: z.string().regex(/^s-\d{3}$/),
  colors: PaletteColorsSchema,
  tags: z
    .array(TagSchema)
    .min(1)
    .max(MAX_TAGS)
    .refine((tags) => new Set(tags).size === tags.length, {
      message: 'Tags must be unique',
    }),
})

export type SeedPalette = z.output<typeof SeedPaletteSchema>

export const FavoriteSchema = z.object({
  paletteId: z.string().min(1),
  savedAt: z.number().finite(),
})

export type Favorite = z.output<typeof FavoriteSchema>

export const SettingSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
})

export type Setting = z.output<typeof SettingSchema>

export type RepoErrorCode = 'INVALID_INPUT' | 'NOT_FOUND'

export class RepoError extends Error {
  readonly code: RepoErrorCode

  constructor(code: RepoErrorCode, message: string) {
    super(message)
    this.name = 'RepoError'
    this.code = code
  }
}
