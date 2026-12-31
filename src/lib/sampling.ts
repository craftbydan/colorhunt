import type { Hex } from './hex'

export interface PixelImage {
  data: Uint8ClampedArray
  width: number
  height: number
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)))
}

function toByteHex(value: number): string {
  return clampByte(value).toString(16).toUpperCase().padStart(2, '0')
}

export function rgbToHex(r: number, g: number, b: number): Hex {
  return `#${toByteHex(r)}${toByteHex(g)}${toByteHex(b)}` as Hex
}

export function sampleRegion(image: PixelImage, x: number, y: number, size = 9): Hex {
  const { data, width, height } = image
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    data.length < width * height * 4
  ) {
    throw new RangeError('Cannot sample an empty or invalid image.')
  }
  if (!Number.isFinite(size) || size <= 0) {
    throw new RangeError('Sample size must be a positive number.')
  }

  const centerX = Math.round(x)
  const centerY = Math.round(y)
  const half = Math.floor(size / 2)

  const startX = Math.max(0, centerX - half)
  const endX = Math.min(width - 1, centerX + half)
  const startY = Math.max(0, centerY - half)
  const endY = Math.min(height - 1, centerY + half)

  if (startX > endX || startY > endY) {
    throw new RangeError('Sample coordinates are outside the image.')
  }

  let rSum = 0
  let gSum = 0
  let bSum = 0
  let count = 0

  for (let py = startY; py <= endY; py += 1) {
    for (let px = startX; px <= endX; px += 1) {
      const offset = (py * width + px) * 4
      const alpha = data[offset + 3] ?? 0
      if (alpha === 0) {
        continue
      }
      rSum += data[offset] ?? 0
      gSum += data[offset + 1] ?? 0
      bSum += data[offset + 2] ?? 0
      count += 1
    }
  }

  if (count === 0) {
    throw new RangeError('Sampled region contains only transparent pixels.')
  }

  return rgbToHex(rSum / count, gSum / count, bSum / count)
}
