import { converter, differenceCiede2000, wcagContrast } from 'culori'
import type { Hex } from './hex'

const toOklch = converter('oklch')
const diffCiede2000 = differenceCiede2000()

export function deltaE2000(a: Hex, b: Hex): number {
  return diffCiede2000(a, b)
}

export function lightness(hex: Hex): number {
  const color = toOklch(hex)
  return color?.l ?? 0
}

export function contrastRatio(a: Hex, b: Hex): number {
  return wcagContrast(a, b)
}

export function readableTextOn(bg: Hex): '#000000' | '#FFFFFF' {
  const onBlack = contrastRatio(bg, '#000000')
  const onWhite = contrastRatio(bg, '#FFFFFF')
  return onBlack >= onWhite ? '#000000' : '#FFFFFF'
}
