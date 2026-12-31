import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { TAG_LABELS, TAGS, type Tag } from '../data/tags'
import { createCustomPalette, getCustomPalette, updateCustomPalette } from '../db/palettes-repo'
import { CustomPaletteInputSchema, MAX_TAGS } from '../db/schema'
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
    if (isEditMode) {
      await updateCustomPalette(id, parsed.data)
    } else {
      await createCustomPalette(parsed.data)
    }
    void navigate('/library?tab=mine')
  }

  if (loadState === 'loading') {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Edit palette</h1>
        <p role="status" className="text-sm text-neutral-600">
          Loading palette…
        </p>
      </section>
    )
  }

  if (loadState === 'not-found') {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Palette not found.</h1>
        <Link
          to="/library"
          className="inline-flex min-h-11 items-center rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Back to library
        </Link>
      </section>
    )
  }

  return (
    <section className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">
        {isEditMode ? 'Edit palette' : 'New palette'}
      </h1>

      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-6">
        {errors.length > 0 ? (
          <div
            role="alert"
            className="space-y-1 rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800"
          >
            {errors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        ) : null}

        <div className="space-y-2">
          <label htmlFor="palette-name" className="block text-sm font-medium text-neutral-900">
            Name
          </label>
          <input
            id="palette-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="min-h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          />
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-neutral-900">Colours</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {colors.map((hex, index) => {
              const slot = index + 1
              return (
                <div
                  key={slot}
                  className="flex items-center gap-2 rounded-md border border-neutral-200 bg-white p-2"
                >
                  <input
                    type="color"
                    aria-label={`Colour ${slot} picker`}
                    value={pickerValue(hex)}
                    onChange={(event) => setColorAt(index, event.target.value.toUpperCase())}
                    className="h-11 w-11 shrink-0 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
                  />
                  <input
                    type="text"
                    aria-label={`Colour ${slot} hex`}
                    value={hex}
                    onChange={(event) => setColorAt(index, event.target.value)}
                    onBlur={() => handleHexBlur(index)}
                    className="min-h-11 w-full rounded-md border border-neutral-300 bg-white px-3 font-mono text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
                  />
                </div>
              )
            })}
          </div>
          <div className="flex flex-wrap items-end gap-2 pt-1">
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
              <span>Harmony rule</span>
              <select
                aria-label="Harmony rule"
                value={harmonyMode}
                onChange={(event) => setHarmonyMode(event.target.value as HarmonyMode)}
                className="min-h-11 rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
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
              className="min-h-11 rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              Generate from colour 1
            </button>
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-neutral-900">
            {`Tags (up to ${MAX_TAGS})`}
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TAGS.map((tag) => {
              const checked = tags.includes(tag)
              const disabled = !checked && tags.length >= MAX_TAGS
              return (
                <label
                  key={tag}
                  className={[
                    'flex min-h-11 items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 text-sm',
                    disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                  ].join(' ')}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleTag(tag)}
                    className="h-4 w-4 accent-neutral-900"
                  />
                  <span>{TAG_LABELS[tag]}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <button
          type="submit"
          className="min-h-11 rounded-md bg-neutral-900 px-5 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Save palette
        </button>
      </form>
    </section>
  )
}
