import { AlertCircle } from 'lucide-react'
import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { TAG_LABELS, TAGS, type Tag } from '../data/tags'
import { createCustomPalette, getCustomPalette, updateCustomPalette } from '../db/palettes-repo'
import { CustomPaletteInputSchema, MAX_TAGS } from '../db/schema'
import { readableTextOn } from '../lib/color'
import { generateHarmony, HARMONY_MODES, type HarmonyMode } from '../lib/color-ops'
import { normalizeHex } from '../lib/hex'

const DEFAULT_COLORS: [string, string, string, string] = [
  '#264653',
  '#2A9D8F',
  '#E9C46A',
  '#E76F51',
]

const HARMONY_MODE_LABELS: Record<HarmonyMode, string> = {
  analogous: 'Analogous',
  complementary: 'Complementary',
  triadic: 'Triadic',
  tetradic: 'Tetradic',
  monochrome: 'Monochrome',
}

function pickerValue(raw: string): string {
  return normalizeHex(raw)?.toLowerCase() ?? '#000000'
}

export function EditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditMode = id !== undefined

  const [loadedResult, setLoadedResult] = useState<{ id: string; found: boolean } | null>(null)
  const [name, setName] = useState('')
  const [colors, setColors] = useState<[string, string, string, string]>([...DEFAULT_COLORS])
  const [tags, setTags] = useState<Tag[]>([])
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>('analogous')
  const [errors, setErrors] = useState<string[]>([])
  const [isSaving, setIsSaving] = useState(false)

  const loadState: 'loading' | 'ready' | 'not-found' =
    id === undefined
      ? 'ready'
      : loadedResult?.id !== id
        ? 'loading'
        : loadedResult.found
          ? 'ready'
          : 'not-found'

  useEffect(() => {
    if (id === undefined) {
      return
    }
    let cancelled = false
    void getCustomPalette(id).then((existing) => {
      if (cancelled) {
        return
      }
      if (!existing) {
        setLoadedResult({ id, found: false })
        return
      }
      setName(existing.name)
      setColors([...existing.colors])
      setTags([...existing.tags])
      setErrors([])
      setLoadedResult({ id, found: true })
    })
    return () => {
      cancelled = true
    }
  }, [id])

  function setColorAt(index: number, value: string) {
    setColors((prev) => {
      const next: [string, string, string, string] = [...prev]
      next[index] = value
      return next
    })
  }

  function handleHexBlur(index: number) {
    const normalized = normalizeHex(colors[index] ?? '')
    if (normalized !== null) {
      setColorAt(index, normalized)
    }
  }

  function handleGenerateHarmony() {
    const normalized = normalizeHex(colors[0])
    if (normalized === null) {
      setErrors(['Fix colour 1 before generating.'])
      return
    }
    const generated = generateHarmony(normalized, harmonyMode)
    setColors([normalized, generated[1], generated[2], generated[3]])
    setErrors([])
  }

  function toggleTag(tag: Tag) {
    setTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag)
      }
      if (prev.length >= MAX_TAGS) {
        return prev
      }
      return [...prev, tag]
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const normalizedColors: [string, string, string, string] = [
      normalizeHex(colors[0]) ?? colors[0],
      normalizeHex(colors[1]) ?? colors[1],
      normalizeHex(colors[2]) ?? colors[2],
      normalizeHex(colors[3]) ?? colors[3],
    ]
    setColors(normalizedColors)

    const parsed = CustomPaletteInputSchema.safeParse({
      name,
      colors: normalizedColors,
      tags,
    })

    if (!parsed.success) {
      const nextErrors: string[] = []
      const seen = new Set<string>()
      for (const issue of parsed.error.issues) {
        let message: string | null = null
        if (issue.path[0] === 'name') {
          message = 'Enter a name (1–40 characters).'
        } else if (issue.path[0] === 'colors' && typeof issue.path[1] === 'number') {
          message = `Colour ${issue.path[1] + 1} must be a hex like #1A2B3C.`
        } else {
          message = issue.message
        }
        if (message !== null && !seen.has(message)) {
          seen.add(message)
          nextErrors.push(message)
        }
      }
      setErrors(nextErrors)
      return
    }

    setErrors([])
    setIsSaving(true)
    try {
      if (isEditMode) {
        await updateCustomPalette(id, parsed.data)
      } else {
        await createCustomPalette(parsed.data)
      }
      void navigate('/library?tab=mine')
    } catch {
      setErrors(["Couldn't save. Browser storage may be full or blocked."])
    } finally {
      setIsSaving(false)
    }
  }

  if (loadState === 'loading') {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-text">Edit palette</h1>
        <p role="status" className="text-sm text-text-muted">
          Loading palette…
        </p>
      </section>
    )
  }

  if (loadState === 'not-found') {
    return (
      <section className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface-raised p-10 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-text">Palette not found.</h1>
        <Link
          to="/library"
          className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90"
        >
          Back to library
        </Link>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-text">
          {isEditMode ? 'Edit palette' : 'New palette'}
        </h1>
        <p className="text-sm text-text-muted">
          Pick four colours, generate a harmony from colour 1, and tag your palette.
        </p>
      </div>

      <div
        aria-label="Live palette preview"
        className="grid grid-cols-4 overflow-hidden rounded-xl border border-border bg-surface-raised"
      >
        {colors.map((hex, index) => {
          const valid = normalizeHex(hex)
          const bg = valid ?? '#E5E7EB'
          const fg = readableTextOn(bg)
          return (
            <div
              key={index}
              style={{ backgroundColor: bg, color: fg }}
              className="flex min-h-28 items-end justify-center px-1 pb-2.5 font-mono text-xs font-medium tracking-tight md:min-h-36"
            >
              <span>{valid ?? 'Invalid'}</span>
            </div>
          )
        })}
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-6 rounded-xl border border-border bg-surface-raised p-4 sm:p-6"
      >
        {errors.length > 0 ? (
          <div
            role="alert"
            className="space-y-1.5 rounded-md border border-danger-border bg-danger-bg p-3 text-sm font-medium text-danger"
          >
            {errors.map((error) => (
              <p key={error} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ))}
          </div>
        ) : null}

        <div className="space-y-2">
          <label htmlFor="palette-name" className="block text-sm font-medium text-text">
            Name
          </label>
          <input
            id="palette-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="min-h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-text"
          />
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-text">Colours</legend>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {colors.map((hex, index) => {
              const slot = index + 1
              return (
                <div
                  key={slot}
                  className="flex items-center gap-2 rounded-lg border border-border bg-surface p-2"
                >
                  <input
                    type="color"
                    aria-label={`Colour ${slot} picker`}
                    value={pickerValue(hex)}
                    onChange={(event) => setColorAt(index, event.target.value.toUpperCase())}
                    className="h-11 w-11 shrink-0 cursor-pointer rounded border border-border bg-surface-raised p-0.5"
                  />
                  <input
                    type="text"
                    aria-label={`Colour ${slot} hex`}
                    value={hex}
                    onChange={(event) => setColorAt(index, event.target.value)}
                    onBlur={() => handleHexBlur(index)}
                    className="min-h-11 w-full rounded-md border border-border bg-surface-raised px-3 font-mono text-sm text-text"
                  />
                </div>
              )
            })}
          </div>
          <div className="flex flex-wrap items-end gap-2 pt-1">
            <label className="flex flex-col gap-1 text-sm font-medium text-text">
              <span>Harmony rule</span>
              <select
                aria-label="Harmony rule"
                value={harmonyMode}
                onChange={(event) => setHarmonyMode(event.target.value as HarmonyMode)}
                className="min-h-11 rounded-md border border-border bg-surface px-3 text-sm text-text"
              >
                {HARMONY_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {HARMONY_MODE_LABELS[mode]}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleGenerateHarmony}
              className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-raised"
            >
              Generate from colour 1
            </button>
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-text">{`Tags (up to ${MAX_TAGS})`}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TAGS.map((tag) => {
              const checked = tags.includes(tag)
              const disabled = !checked && tags.length >= MAX_TAGS
              return (
                <label
                  key={tag}
                  className={[
                    'flex min-h-11 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm text-text transition-colors duration-150',
                    disabled
                      ? 'cursor-not-allowed opacity-50'
                      : 'cursor-pointer hover:bg-surface-raised',
                  ].join(' ')}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleTag(tag)}
                    className="h-4 w-4 accent-accent"
                  />
                  <span>{TAG_LABELS[tag]}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={isSaving}
          className="min-h-11 rounded-md bg-accent px-5 text-sm font-medium text-accent-text transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Save palette
        </button>
      </form>
    </section>
  )
}
