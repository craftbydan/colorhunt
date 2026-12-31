export function isCameraSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.isSecureContext) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function'
  )
}

export async function startRearCamera(deviceId?: string): Promise<MediaStream> {
  if (!isCameraSupported()) {
    throw new Error('Camera API is not supported in this browser.')
  }

  const video: MediaTrackConstraints = deviceId
    ? { deviceId: { exact: deviceId } }
    : { facingMode: { ideal: 'environment' } }

  return navigator.mediaDevices.getUserMedia({ video, audio: false })
}

export function stopStream(stream: MediaStream | null | undefined): void {
  if (!stream) {
    return
  }
  for (const track of stream.getTracks()) {
    track.stop()
  }
}

function getErrorName(err: unknown): string {
  if (err instanceof Error) {
    return err.name
  }
  if (typeof err === 'object' && err !== null && 'name' in err) {
    return String((err as { name: unknown }).name)
  }
  return ''
}

export function describeCameraError(err: unknown): string {
  switch (getErrorName(err)) {
    case 'NotAllowedError':
      return 'Camera access was blocked. Allow the camera in your browser settings, or upload a photo instead.'
    case 'NotFoundError':
      return 'No camera found. Upload a photo instead.'
    case 'NotReadableError':
      return 'The camera is busy in another app. Close it and try again, or upload a photo.'
    default:
      return "Couldn't start the camera. Upload a photo instead."
  }
}
