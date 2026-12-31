import { Camera, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { PhotoCapture, type CapturedPhoto } from '../components/PhotoCapture'
import { ReticlePicker, type PickedColor } from '../components/ReticlePicker'
import { readableTextOn } from '../lib/color'
import { randomSeed, targetForSeed } from '../lib/targets'

type SoloStep = 'target' | 'capture' | 'pick' | 'found'

export function SoloPage() {
  const [seed, setSeed] = useState<string>(() => randomSeed())
  const [step, setStep] = useState<SoloStep>('target')
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null)
  const [found, setFound] = useState<PickedColor | null>(null)

  const target = targetForSeed(seed)
  const textColor = readableTextOn(target.hex)

  function handleNewColor() {
    setSeed(randomSeed())
    setStep('target')
    setPhoto(null)
    setFound(null)
  }

  function handlePhotoCaptured(captured: CapturedPhoto) {
    setPhoto(captured)
    setFound(null)
    setStep('pick')
  }

  function handleColorPicked(picked: PickedColor) {
    setFound(picked)
    setStep('found')
  }

  function handleTryAgain() {
    setFound(null)
    setStep('capture')
  }

  return (
    <section className="flex flex-col gap-6">
      <div
        className="-mx-4 flex min-h-72 flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:-mx-6 md:mx-0 md:rounded-2xl"
        style={{ backgroundColor: target.hex, color: textColor }}
        data-testid="solo-target-swatch"
      >
        <p className="text-sm font-medium uppercase tracking-widest">Solo target</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{target.name}</h1>
        <p className="font-mono text-lg font-medium">{target.hex}</p>
      </div>

      {step === 'target' ? (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <p className="text-text-muted">Find something nearby that matches this colour.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setStep('capture')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity hover:opacity-90"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Find it and take a photo
            </button>
            <button
              type="button"
              onClick={handleNewColor}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface-raised"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              New colour
            </button>
          </div>
        </div>
      ) : null}

      {step === 'capture' ? (
        <PhotoCapture onPhoto={handlePhotoCaptured} onCancel={() => setStep('target')} />
      ) : null}

      {step === 'pick' && photo ? (
        <ReticlePicker
          photoUrl={photo.url}
          onConfirm={handleColorPicked}
          onRetake={() => setStep('capture')}
        />
      ) : null}

      {step === 'found' && found ? (
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface-raised p-4 sm:p-6">
          <div className="flex items-center gap-4">
            <div
              className="h-16 w-16 shrink-0 rounded-xl border border-border"
              style={{ backgroundColor: found.hex }}
              aria-hidden="true"
            />
            {found.cropDataUrl ? (
              <img
                src={found.cropDataUrl}
                alt={`Sampled area for ${found.name}`}
                className="h-16 w-16 shrink-0 rounded-xl border border-border object-cover"
              />
            ) : null}
            <div className="flex flex-col">
              <p className="text-lg font-semibold">
                Found: {found.name} <span className="font-mono">{found.hex}</span>
              </p>
              <p className="text-sm text-text-muted">Target was {target.name}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleTryAgain}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity hover:opacity-90"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <button
              type="button"
              onClick={handleNewColor}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-text hover:bg-surface"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              New colour
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
