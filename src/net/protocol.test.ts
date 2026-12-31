import { describe, expect, it } from 'vitest'
import {
  MAX_THUMBNAIL_BYTES,
  PROTOCOL_VERSION,
  SubmitPayloadSchema,
  ThumbnailDataUrlSchema,
  estimateDataUrlBytes,
  parseMessagePayload,
} from './protocol'
import { parseEnvelope } from './transport'

describe('protocol and envelope validation', () => {
  it('accepts valid hello message envelope', () => {
    const parsed = parseEnvelope({
      v: PROTOCOL_VERSION,
      type: 'hello',
      from: 'peer-1',
      payload: {
        nickname: 'Alice',
        protocolVersion: PROTOCOL_VERSION,
      },
    })
    expect(parsed).toEqual({
      v: 1,
      type: 'hello',
      from: 'peer-1',
      payload: {
        nickname: 'Alice',
        protocolVersion: 1,
      },
    })
  })

  it('rejects unknown protocol versions', () => {
    const parsed = parseEnvelope({
      v: 99,
      type: 'hello',
      from: 'peer-1',
      payload: {
        nickname: 'Alice',
        protocolVersion: 99,
      },
    })
    expect(parsed).toBeNull()
  })

  it('rejects unknown message types', () => {
    const parsed = parseEnvelope({
      v: PROTOCOL_VERSION,
      type: 'telepathy',
      from: 'peer-1',
      payload: {},
    })
    expect(parsed).toBeNull()
  })

  it('rejects malformed envelopes and invalid payloads', () => {
    expect(parseEnvelope(null)).toBeNull()
    expect(parseEnvelope('not-an-object')).toBeNull()
    expect(parseEnvelope({ v: PROTOCOL_VERSION, type: 'hello', payload: {} })).toBeNull()
    expect(parseEnvelope({ v: PROTOCOL_VERSION, type: 123, from: 'p', payload: {} })).toBeNull()
    expect(
      parseMessagePayload('hello', {
        nickname: '',
        protocolVersion: PROTOCOL_VERSION,
      }),
    ).toBeNull()
    expect(
      parseMessagePayload('daily-score', {
        dailyKey: '2026-12-31',
        nickname: 'Alice',
        score: 80,
        foundHex: 'not-hex',
      }),
    ).toBeNull()
    expect(
      parseMessagePayload('daily-score', {
        dailyKey: '2026/12/31',
        nickname: 'Alice',
        score: 80,
        foundHex: '#112233',
      }),
    ).toBeNull()
    expect(
      parseMessagePayload('submit', {
        roundNumber: 1,
        score: 120,
        deltaE: 2,
        foundHex: '#FF0000',
        attempts: 1,
      }),
    ).toBeNull()
    expect(
      parseMessagePayload('submit', {
        roundNumber: 1,
        score: 80,
        deltaE: -1,
        foundHex: '#FF0000',
        attempts: 1,
      }),
    ).toBeNull()
    expect(
      parseMessagePayload('submit', {
        roundNumber: 1,
        score: 80,
        deltaE: 2,
        foundHex: 'red',
        attempts: 1,
      }),
    ).toBeNull()
  })

  it('accepts a small JPEG thumbnail and rejects oversized or non-JPEG thumbnails', () => {
    const smallJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/'
    expect(ThumbnailDataUrlSchema.safeParse(smallJpeg).success).toBe(true)

    const pngUrl = 'data:image/png;base64,iVBORw0KGgo='
    expect(ThumbnailDataUrlSchema.safeParse(pngUrl).success).toBe(false)

    const oversizedBase64 = 'A'.repeat(Math.ceil(((MAX_THUMBNAIL_BYTES + 100) * 4) / 3))
    const oversizedJpeg = `data:image/jpeg;base64,${oversizedBase64}`
    expect(estimateDataUrlBytes(oversizedJpeg)).toBeGreaterThan(MAX_THUMBNAIL_BYTES)
    expect(
      SubmitPayloadSchema.safeParse({
        roundNumber: 1,
        score: 80,
        deltaE: 5,
        foundHex: '#112233',
        attempts: 1,
        thumbnail: oversizedJpeg,
      }).success,
    ).toBe(false)
  })
})
