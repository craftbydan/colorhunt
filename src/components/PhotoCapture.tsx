import { ArrowsClockwise, Camera, UploadSimple, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'
import { describeCameraError, isCameraSupported, startRearCamera, stopStream } from '../lib/camera'

export interface CapturedPhoto {
  url: string
  fileName?: string
}

export interface PhotoCaptureProps {
  onPhoto: (photo: CapturedPhoto) => void
  onCancel: () => void
}

const UNSUPPORTED_MESSAGE =
  "Camera isn't available on this device or connection. Upload a photo instead."

export function PhotoCapture({ onPhoto, onCancel }: PhotoCaptureProps) {
  const inputId = useId()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [cameraSupported] = useState<boolean>(() => isCameraSupported())
  const [cameraError, setCameraError] = useState<string | null>(() =>
    isCameraSupported() ? null : UNSUPPORTED_MESSAGE,
  )
  const [isStreamReady, setIsStreamReady] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([])
  const [activeDeviceIndex, setActiveDeviceIndex] = useState(0)

  const stopActiveStream = useCallback(() => {
    stopStream(streamRef.current)
    streamRef.current = null
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsStreamReady(false)
  }, [])

  useEffect(() => {
    if (!cameraSupported) {
      return
    }

    let cancelled = false
    const selectedDeviceId = videoDevices[activeDeviceIndex]?.deviceId

    async function openCamera() {
      setCameraError(null)
      setIsStreamReady(false)
      stopActiveStream()

      try {
        const stream = await startRearCamera(selectedDeviceId)
        if (cancelled) {
          stopStream(stream)
          return
        }

        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
        setIsStreamReady(true)

        if (typeof navigator.mediaDevices?.enumerateDevices === 'function') {
          try {
            const devices = await navigator.mediaDevices.enumerateDevices()
            if (!cancelled) {
              const cameras = devices.filter((device) => device.kind === 'videoinput')
              if (cameras.length > 0 && videoDevices.length === 0) {
                setVideoDevices(cameras)
              }
            }
          } catch {
            // Optional device listing; ignore failures.
          }
        }
      } catch (err) {
        if (!cancelled) {
          const message = describeCameraError(err)
          setCameraError(message)
          toast.error(message)
          setIsStreamReady(false)
        }
      }
    }

    void openCamera()

    return () => {
      cancelled = true
      stopActiveStream()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraSupported, activeDeviceIndex, stopActiveStream])

  function handleTakePhoto() {
    const video = videoRef.current
    if (!video || !isStreamReady) {
      return
    }

    const width = video.videoWidth || 640
    const height = video.videoHeight || 480
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      const message = "Couldn't capture a photo from the camera. Upload a photo instead."
      setCameraError(message)
      toast.error(message)
      return
    }

    ctx.drawImage(video, 0, 0, width, height)
    const url = canvas.toDataURL('image/jpeg', 0.92)
    stopActiveStream()
    onPhoto({ url })
  }

  function handleSwitchCamera() {
    if (videoDevices.length < 2) {
      return
    }
    setActiveDeviceIndex((current) => (current + 1) % videoDevices.length)
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image.')
      return
    }

    setUploadError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        stopActiveStream()
        onPhoto({ url: reader.result, fileName: file.name })
      } else {
        const message = "Couldn't read that image. Please try another."
        setUploadError(message)
        toast.error(message)
      }
    }
    reader.onerror = () => {
      const message = "Couldn't read that image. Please try another."
      setUploadError(message)
      toast.error(message)
    }
    reader.readAsDataURL(file)
  }

  function handleCancel() {
    stopActiveStream()
    onCancel()
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-raised p-4 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold tracking-tight">Take or upload a photo</h2>
        <button
          type="button"
          onClick={handleCancel}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border-strong px-3 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-sunken"
          aria-label="Cancel photo capture"
        >
          <X className="h-4 w-4" weight="bold" aria-hidden="true" />
        </button>
      </div>

      {cameraError ? (
        <p
          role="alert"
          className="rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          {cameraError}
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-xl bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="block aspect-[4/3] w-full object-cover"
          />
          {!isStreamReady ? (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-white">
              Starting camera…
            </p>
          ) : null}
        </div>
      )}

      {uploadError ? (
        <p
          role="alert"
          className="rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          {uploadError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {cameraSupported && !cameraError ? (
          <button
            type="button"
            onClick={handleTakePhoto}
            disabled={!isStreamReady}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Camera className="h-4 w-4" weight="bold" aria-hidden="true" />
            Take photo
          </button>
        ) : null}

        {videoDevices.length > 1 && !cameraError ? (
          <button
            type="button"
            onClick={handleSwitchCamera}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border-strong px-4 py-2.5 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-sunken"
          >
            <ArrowsClockwise className="h-4 w-4" weight="bold" aria-hidden="true" />
            Switch camera
          </button>
        ) : null}

        <label
          htmlFor={inputId}
          className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-strong px-4 py-2.5 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface-sunken focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
        >
          <UploadSimple className="h-4 w-4" weight="bold" aria-hidden="true" />
          Upload a photo
          <input
            id={inputId}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  )
}
