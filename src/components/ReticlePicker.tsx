import { ArrowCounterClockwise, Check } from '@phosphor-icons/react'
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import type { Hex } from '../lib/hex'
import { sampleRegion, type PixelImage } from '../lib/sampling'
import { nearestColorName } from '../lib/targets'

export interface PickedColor {
  hex: Hex
  name: string
  cropDataUrl: string
}

export interface ReticlePickerProps {
  photoUrl: string
  onConfirm: (result: PickedColor) => void
  onRetake: () => void
}

const MAX_LONG_SIDE = 1600
const SAMPLE_SIZE = 9
const CROP_PIXELS = 21
const ZOOM = 5
const CROP_CANVAS_SIZE = CROP_PIXELS * ZOOM

interface Point {
  x: number
  y: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function ReticlePicker({ photoUrl, onConfirm, onRetake }: ReticlePickerProps) {
  const statusId = useId()
  const stageRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const draggingRef = useRef(false)

  const [loaded, setLoaded] = useState<{
    url: string
    imageData: PixelImage | null
    dimensions: { width: number; height: number } | null
    error: string | null
  }>({ url: '', imageData: null, dimensions: null, error: null })
  const [position, setPosition] = useState<Point>({ x: 0, y: 0 })

  const imageData = loaded.url === photoUrl ? loaded.imageData : null
  const dimensions = loaded.url === photoUrl ? loaded.dimensions : null
  const loadError = loaded.url === photoUrl ? loaded.error : null

  useEffect(() => {
    let cancelled = false

    const img = new Image()
    img.onload = () => {
      if (cancelled) {
        return
      }
      const canvas = canvasRef.current
      if (!canvas) {
        return
      }

      const natWidth = img.naturalWidth || img.width
      const natHeight = img.naturalHeight || img.height
      if (natWidth <= 0 || natHeight <= 0) {
        setLoaded({
          url: photoUrl,
          imageData: null,
          dimensions: null,
          error: "Couldn't load that photo. Please try another.",
        })
        return
      }

      const scale = Math.min(1, MAX_LONG_SIDE / Math.max(natWidth, natHeight))
      const width = Math.max(1, Math.round(natWidth * scale))
      const height = Math.max(1, Math.round(natHeight * scale))

      canvas.width = width
      canvas.height = height

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        setLoaded({
          url: photoUrl,
          imageData: null,
          dimensions: null,
          error: "Couldn't prepare that photo for colour picking.",
        })
        return
      }

      ctx.drawImage(img, 0, 0, width, height)
      const data = ctx.getImageData(0, 0, width, height)
      setLoaded({
        url: photoUrl,
        dimensions: { width, height },
        imageData: { data: data.data, width: data.width, height: data.height },
        error: null,
      })
      setPosition({ x: Math.floor(width / 2), y: Math.floor(height / 2) })
    }

    img.onerror = () => {
      if (!cancelled) {
        setLoaded({
          url: photoUrl,
          imageData: null,
          dimensions: null,
          error: "Couldn't load that photo. Please try another.",
        })
      }
    }

    img.src = photoUrl

    return () => {
      cancelled = true
    }
  }, [photoUrl])

  const sampled = useMemo(() => {
    if (!imageData) {
      return null
    }
    try {
      const hex = sampleRegion(imageData, position.x, position.y, SAMPLE_SIZE)
      const name = nearestColorName(hex)
      return { hex, name }
    } catch {
      return null
    }
  }, [imageData, position.x, position.y])

  useEffect(() => {
    const mainCanvas = canvasRef.current
    const cropCanvas = cropCanvasRef.current
    if (!mainCanvas || !cropCanvas || !dimensions) {
      return
    }
    const ctx = cropCanvas.getContext('2d')
    if (!ctx) {
      return
    }

    const half = Math.floor(CROP_PIXELS / 2)
    const sx = clamp(position.x - half, 0, Math.max(0, dimensions.width - CROP_PIXELS))
    const sy = clamp(position.y - half, 0, Math.max(0, dimensions.height - CROP_PIXELS))
    const sw = Math.min(CROP_PIXELS, dimensions.width)
    const sh = Math.min(CROP_PIXELS, dimensions.height)

    ctx.clearRect(0, 0, CROP_CANVAS_SIZE, CROP_CANVAS_SIZE)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(mainCanvas, sx, sy, sw, sh, 0, 0, CROP_CANVAS_SIZE, CROP_CANVAS_SIZE)
  }, [dimensions, position.x, position.y])

  const updateFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const stage = stageRef.current
      if (!stage || !dimensions) {
        return
      }
      const rect = stage.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) {
        return
      }
      const relX = clamp((clientX - rect.left) / rect.width, 0, 1)
      const relY = clamp((clientY - rect.top) / rect.height, 0, 1)
      setPosition({
        x: Math.round(relX * (dimensions.width - 1)),
        y: Math.round(relY * (dimensions.height - 1)),
      })
    },
    [dimensions],
  )

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    draggingRef.current = true
    event.currentTarget.setPointerCapture?.(event.pointerId)
    updateFromClientPoint(event.clientX, event.clientY)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) {
      return
    }
    updateFromClientPoint(event.clientX, event.clientY)
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    draggingRef.current = false
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!dimensions) {
      return
    }
    const baseStepX = event.shiftKey
      ? Math.max(10, Math.round(dimensions.width * 0.05))
      : Math.max(2, Math.round(dimensions.width * 0.01))
    const baseStepY = event.shiftKey
      ? Math.max(10, Math.round(dimensions.height * 0.05))
      : Math.max(2, Math.round(dimensions.height * 0.01))

    let dx = 0
    let dy = 0
    switch (event.key) {
      case 'ArrowLeft':
        dx = -baseStepX
        break
      case 'ArrowRight':
        dx = baseStepX
        break
      case 'ArrowUp':
        dy = -baseStepY
        break
      case 'ArrowDown':
        dy = baseStepY
        break
      default:
        return
    }

    event.preventDefault()
    setPosition((prev) => ({
      x: clamp(prev.x + dx, 0, dimensions.width - 1),
      y: clamp(prev.y + dy, 0, dimensions.height - 1),
    }))
  }

  function handleConfirm() {
    if (!sampled) {
      return
    }
    let cropDataUrl = ''
    try {
      cropDataUrl = cropCanvasRef.current?.toDataURL('image/png') ?? ''
    } catch {
      cropDataUrl = ''
    }
    onConfirm({ hex: sampled.hex, name: sampled.name, cropDataUrl })
  }

  const leftPct = dimensions ? (position.x / Math.max(1, dimensions.width - 1)) * 100 : 50
  const topPct = dimensions ? (position.y / Math.max(1, dimensions.height - 1)) * 100 : 50
  const posXPercent = Math.round(leftPct)
  const posYPercent = Math.round(topPct)

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface-raised p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold tracking-tight">Pick the colour spot</h2>
        <button
          type="button"
          onClick={onRetake}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong px-4 py-2 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-sunken"
        >
          <ArrowCounterClockwise className="h-4 w-4" weight="bold" aria-hidden="true" />
          Retake photo
        </button>
      </div>

      {loadError ? (
        <p
          role="alert"
          className="rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          {loadError}
        </p>
      ) : null}

      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative cursor-crosshair touch-none select-none overflow-hidden rounded-xl bg-surface-sunken"
        data-testid="reticle-stage"
      >
        <canvas ref={canvasRef} className="block h-auto w-full" />

        {dimensions ? (
          <button
            type="button"
            aria-label="Pick spot"
            aria-describedby={statusId}
            onKeyDown={handleKeyDown}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-transparent ring-2 ring-black/80"
          >
            <span
              className="pointer-events-none block h-px w-5 bg-white shadow-[0_0_2px_rgba(0,0,0,0.95)]"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute block h-5 w-px bg-white shadow-[0_0_2px_rgba(0,0,0,0.95)]"
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>

      <p id={statusId} aria-live="polite" className="sr-only">
        {sampled
          ? `Spot at ${posXPercent} percent across, ${posYPercent} percent down. ${sampled.name} ${sampled.hex}.`
          : 'Loading photo for colour picking.'}
      </p>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div
            className="h-16 w-16 shrink-0 rounded-xl border border-border-strong"
            style={{ backgroundColor: sampled?.hex ?? 'transparent' }}
            aria-hidden="true"
          />
          <canvas
            ref={cropCanvasRef}
            width={CROP_CANVAS_SIZE}
            height={CROP_CANVAS_SIZE}
            aria-label="Magnified preview of selected area"
            className="h-16 w-16 shrink-0 rounded-xl border border-border-strong bg-surface-sunken"
          />
          <div className="flex flex-col">
            <span className="font-display text-base font-bold">{sampled?.name ?? 'Sampling…'}</span>
            <span className="font-mono text-sm text-text-muted">{sampled?.hex ?? '—'}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!sampled}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="h-4 w-4" weight="bold" aria-hidden="true" />
          Use this colour
        </button>
      </div>
    </div>
  )
}
