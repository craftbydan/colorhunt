import { describe, expect, it } from 'vitest'
import { deltaE2000 } from './color'
import { rgbToHex, sampleRegion, type PixelImage } from './sampling'

function makeSolidImage(
  width: number,
  height: number,
  rgba: [number, number, number, number],
): PixelImage {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i += 1) {
    const offset = i * 4
    data[offset] = rgba[0]
    data[offset + 1] = rgba[1]
    data[offset + 2] = rgba[2]
    data[offset + 3] = rgba[3]
  }
  return { data, width, height }
}

describe('rgbToHex', () => {
  it('converts RGB channels to uppercase #RRGGBB', () => {
    expect(rgbToHex(15, 118, 110)).toBe('#0F766E')
    expect(rgbToHex(0, 0, 0)).toBe('#000000')
    expect(rgbToHex(255, 255, 255)).toBe('#FFFFFF')
  })

  it('clamps and rounds out-of-range values', () => {
    expect(rgbToHex(-10, 127.6, 300)).toBe('#0080FF')
  })
})

describe('sampleRegion', () => {
  it('returns the exact colour for a solid-colour image', () => {
    const image = makeSolidImage(20, 20, [200, 100, 50, 255])
    expect(sampleRegion(image, 10, 10)).toBe('#C86432')
  })

  it('averages noisy pixels around a base colour with small ΔE', () => {
    const width = 20
    const height = 20
    const image = makeSolidImage(width, height, [120, 160, 80, 255])
    // Add symmetric noise around the base colour
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const delta = ((x + y) % 2 === 0 ? 1 : -1) * 6
        const offset = (y * width + x) * 4
        image.data[offset] = 120 + delta
        image.data[offset + 1] = 160 - delta
        image.data[offset + 2] = 80 + delta
        image.data[offset + 3] = 255
      }
    }

    const sampled = sampleRegion(image, 10, 10, 9)
    expect(deltaE2000(sampled, '#78A050')).toBeLessThan(2)
  })

  it('clamps sampling at image edges without reading out of bounds', () => {
    const image = makeSolidImage(10, 10, [10, 20, 30, 255])
    expect(sampleRegion(image, 0, 0, 9)).toBe('#0A141E')
    expect(sampleRegion(image, 9, 0, 9)).toBe('#0A141E')
    expect(sampleRegion(image, 0, 9, 9)).toBe('#0A141E')
    expect(sampleRegion(image, 9, 9, 9)).toBe('#0A141E')
  })

  it('samples a 1x1 image accurately', () => {
    const image = makeSolidImage(1, 1, [255, 128, 0, 255])
    expect(sampleRegion(image, 0, 0, 9)).toBe('#FF8000')
  })

  it('throws on negative sample size or negative out-of-bounds coordinates', () => {
    const image = makeSolidImage(5, 5, [10, 20, 30, 255])
    expect(() => sampleRegion(image, 2, 2, -3)).toThrow(/positive/i)
    expect(() => sampleRegion(image, -20, -20, 3)).toThrow(/outside/i)
  })

  it('skips fully transparent pixels when averaging', () => {
    const image = makeSolidImage(3, 3, [0, 0, 0, 0])
    // Set center pixel to opaque red
    const center = (1 * 3 + 1) * 4
    image.data[center] = 255
    image.data[center + 1] = 0
    image.data[center + 2] = 0
    image.data[center + 3] = 255

    expect(sampleRegion(image, 1, 1, 3)).toBe('#FF0000')
  })

  it('throws on an empty or invalid image', () => {
    expect(() =>
      sampleRegion({ data: new Uint8ClampedArray(0), width: 0, height: 0 }, 0, 0),
    ).toThrow(/empty or invalid/i)
    expect(() =>
      sampleRegion({ data: new Uint8ClampedArray(4), width: 10, height: 10 }, 0, 0),
    ).toThrow(/empty or invalid/i)
  })

  it('throws when the sampled region contains only transparent pixels', () => {
    const image = makeSolidImage(5, 5, [255, 255, 255, 0])
    expect(() => sampleRegion(image, 2, 2, 3)).toThrow(/transparent/i)
  })

  it('throws on non-positive sample size or out-of-bounds coordinates', () => {
    const image = makeSolidImage(5, 5, [10, 20, 30, 255])
    expect(() => sampleRegion(image, 2, 2, 0)).toThrow(/positive/i)
    expect(() => sampleRegion(image, 100, 100, 3)).toThrow(/outside/i)
  })
})
