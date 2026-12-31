import type { RoundMode } from '../db/db'
import { readableTextOn } from './color'
import type { Hex } from './hex'
import type { Verdict } from './scoring'

export const RESULT_CARD_WIDTH = 1080
export const RESULT_CARD_HEIGHT = 1350
export const RESULT_CARD_URL = 'craftbydan.github.io/colorhunt'

export interface ResultCardData {
  targetHex: Hex
  targetName: string
  foundHex: Hex
  foundName: string
  score: number
  verdict: Verdict
  mode: RoundMode
  playedAt: number
  nickname?: string
}

const MODE_LABELS: Record<RoundMode, string> = {
  solo: 'Solo',
  daily: 'Daily colour',
  friends: 'Friends',
}

function formatCardDate(playedAt: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(playedAt))
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius)
    return
  }
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export function drawResultCard(canvas: HTMLCanvasElement, data: ResultCardData): void {
  canvas.width = RESULT_CARD_WIDTH
  canvas.height = RESULT_CARD_HEIGHT

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.')
  }

  const fg = readableTextOn(data.targetHex)
  const isLightFg = fg === '#FFFFFF'
  const subtleFg = isLightFg ? 'rgba(255, 255, 255, 0.8)' : 'rgba(17, 17, 17, 0.72)'
  const cardBorder = isLightFg ? 'rgba(255, 255, 255, 0.32)' : 'rgba(17, 17, 17, 0.22)'
  const padX = 72

  // Full-bleed target colour background
  ctx.fillStyle = data.targetHex
  ctx.fillRect(0, 0, RESULT_CARD_WIDTH, RESULT_CARD_HEIGHT)

  // Header: wordmark (left) and mode + date (right)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = fg
  ctx.font = '700 34px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('colorhunt', padX, 92)

  ctx.fillStyle = subtleFg
  ctx.font = '600 26px "Geist Variable", "Geist", sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(
    `${MODE_LABELS[data.mode]} · ${formatCardDate(data.playedAt)}`,
    RESULT_CARD_WIDTH - padX,
    92,
  )

  // Hero target colour name
  ctx.textAlign = 'center'
  ctx.fillStyle = subtleFg
  ctx.font = '600 24px "Geist Variable", "Geist", sans-serif'
  ctx.fillText('TARGET COLOUR', RESULT_CARD_WIDTH / 2, 224)

  ctx.fillStyle = fg
  const nameFontSize = data.targetName.length > 22 ? 68 : data.targetName.length > 14 ? 82 : 96
  ctx.font = `700 ${nameFontSize}px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif`
  ctx.fillText(data.targetName, RESULT_CARD_WIDTH / 2, 330, RESULT_CARD_WIDTH - padX * 2)

  // Side-by-side target and found swatches
  const gap = 36
  const swatchW = (RESULT_CARD_WIDTH - padX * 2 - gap) / 2
  const swatchH = 380
  const swatchY = 416
  const swatches: { x: number; label: string; hex: Hex; name: string }[] = [
    { x: padX, label: 'TARGET', hex: data.targetHex, name: data.targetName },
    { x: padX + swatchW + gap, label: 'FOUND', hex: data.foundHex, name: data.foundName },
  ]

  for (const swatch of swatches) {
    const swatchFg = readableTextOn(swatch.hex)
    drawRoundedRect(ctx, swatch.x, swatchY, swatchW, swatchH, 28)
    ctx.fillStyle = swatch.hex
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = cardBorder
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = swatchFg
    ctx.font = '600 22px "Geist Variable", "Geist", sans-serif'
    ctx.fillText(swatch.label, swatch.x + 32, swatchY + 54)

    ctx.font = '700 38px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif'
    ctx.fillText(swatch.name, swatch.x + 32, swatchY + swatchH - 76, swatchW - 64)

    ctx.font = '500 28px "Geist Mono Variable", "Geist Mono", monospace'
    ctx.fillText(swatch.hex, swatch.x + 32, swatchY + swatchH - 36)
  }

  // Score and verdict
  ctx.textAlign = 'center'
  ctx.fillStyle = fg
  ctx.font = '700 132px "Geist Mono Variable", "Geist Mono", monospace'
  ctx.fillText(`${data.score} / 100`, RESULT_CARD_WIDTH / 2, 980)

  ctx.font = '700 54px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif'
  ctx.fillText(data.verdict, RESULT_CARD_WIDTH / 2, 1066)

  // Footer divider
  ctx.fillStyle = cardBorder
  ctx.fillRect(padX, 1184, RESULT_CARD_WIDTH - padX * 2, 2)

  // Footer: nickname (left) and live URL (right)
  ctx.textAlign = 'left'
  ctx.fillStyle = fg
  ctx.font = '600 28px "Geist Variable", "Geist", sans-serif'
  const footerPlayer = data.nickname?.trim() ? data.nickname.trim() : 'Player'
  ctx.fillText(footerPlayer, padX, 1260)

  ctx.textAlign = 'right'
  ctx.fillStyle = subtleFg
  ctx.font = '500 26px "Geist Mono Variable", "Geist Mono", monospace'
  ctx.fillText(RESULT_CARD_URL, RESULT_CARD_WIDTH - padX, 1260)
}

export async function resultCardBlob(data: ResultCardData): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready
  }

  const canvas = document.createElement('canvas')
  drawResultCard(canvas, data)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not encode result card image.'))
        return
      }
      resolve(blob)
    }, 'image/png')
  })
}
