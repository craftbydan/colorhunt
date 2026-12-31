import { describe, expect, it } from 'vitest'
import { DailySession, dailyRoomId } from './daily-session'
import { MemoryHub } from './memory-transport'
import { PROTOCOL_VERSION } from './protocol'

const TODAY = '2026-12-31'

describe('DailySession', () => {
  it('exchanges scores between two online peers and sorts descending', () => {
    const hub = new MemoryHub()
    const roomId = dailyRoomId(TODAY)
    const aliceTransport = hub.createTransport(roomId, 'alice')
    const bobTransport = hub.createTransport(roomId, 'bob')

    const alice = new DailySession({
      transport: aliceTransport,
      dailyKey: TODAY,
      nickname: 'Alice',
    })
    const bob = new DailySession({
      transport: bobTransport,
      dailyKey: TODAY,
      nickname: 'Bob',
    })

    expect(alice.publishScore(72, '#336699')).toBe(true)
    expect(bob.publishScore(91, '#228855')).toBe(true)

    const alicePlayers = alice.getSnapshot().players
    const bobPlayers = bob.getSnapshot().players

    expect(alicePlayers).toHaveLength(2)
    expect(alicePlayers[0]?.nickname).toBe('Bob')
    expect(alicePlayers[0]?.score).toBe(91)
    expect(alicePlayers[1]?.nickname).toBe('Alice')
    expect(alicePlayers[1]?.score).toBe(72)

    expect(bobPlayers[0]?.nickname).toBe('Bob')
    expect(bobPlayers[0]?.score).toBe(91)
    expect(bobPlayers[1]?.nickname).toBe('Alice')
    expect(bobPlayers[1]?.score).toBe(72)

    alice.dispose()
    bob.dispose()
    aliceTransport.leave()
    bobTransport.leave()
  })

  it('sends existing scores to a peer joining later', () => {
    const hub = new MemoryHub()
    const roomId = dailyRoomId(TODAY)
    const aliceTransport = hub.createTransport(roomId, 'alice')
    const alice = new DailySession({
      transport: aliceTransport,
      dailyKey: TODAY,
      nickname: 'Alice',
      initialScore: { score: 88, foundHex: '#112233' },
    })

    const charlieTransport = hub.createTransport(roomId, 'charlie')
    const charlie = new DailySession({
      transport: charlieTransport,
      dailyKey: TODAY,
      nickname: 'Charlie',
    })

    const charliePlayers = charlie.getSnapshot().players
    const aliceRow = charliePlayers.find((p) => p.id === 'alice')
    expect(aliceRow).toEqual({
      id: 'alice',
      nickname: 'Alice',
      score: 88,
      foundHex: '#112233',
    })

    alice.dispose()
    charlie.dispose()
    aliceTransport.leave()
    charlieTransport.leave()
  })

  it('removes a peer when they leave', () => {
    const hub = new MemoryHub()
    const roomId = dailyRoomId(TODAY)
    const aliceTransport = hub.createTransport(roomId, 'alice')
    const bobTransport = hub.createTransport(roomId, 'bob')

    const alice = new DailySession({
      transport: aliceTransport,
      dailyKey: TODAY,
      nickname: 'Alice',
    })
    const bob = new DailySession({
      transport: bobTransport,
      dailyKey: TODAY,
      nickname: 'Bob',
    })

    bob.publishScore(90, '#AA0000')
    expect(alice.getSnapshot().players).toHaveLength(2)

    bob.dispose()
    bobTransport.leave()

    expect(alice.getSnapshot().players).toHaveLength(1)
    expect(alice.getSnapshot().players[0]?.id).toBe('alice')

    alice.dispose()
    aliceTransport.leave()
  })

  it('ignores scores for another dailyKey', () => {
    const hub = new MemoryHub()
    const roomId = dailyRoomId(TODAY)
    const aliceTransport = hub.createTransport(roomId, 'alice')
    const alice = new DailySession({
      transport: aliceTransport,
      dailyKey: TODAY,
      nickname: 'Alice',
    })

    hub.deliver('spoof', `room-${roomId.toUpperCase()}`, {
      v: PROTOCOL_VERSION,
      type: 'daily-score',
      from: 'spoof',
      payload: {
        dailyKey: '2026-12-30',
        nickname: 'Yesterday',
        score: 99,
        foundHex: '#FFFFFF',
      },
    })

    expect(alice.getSnapshot().players).toHaveLength(1)

    alice.dispose()
    aliceTransport.leave()
  })

  it('ignores scores outside 0-100', () => {
    const hub = new MemoryHub()
    const roomId = dailyRoomId(TODAY)
    const aliceTransport = hub.createTransport(roomId, 'alice')
    const alice = new DailySession({
      transport: aliceTransport,
      dailyKey: TODAY,
      nickname: 'Alice',
    })

    expect(alice.publishScore(150, '#FFFFFF')).toBe(false)
    expect(alice.publishScore(-1, '#FFFFFF')).toBe(false)

    hub.deliver('cheater', `room-${roomId.toUpperCase()}`, {
      v: PROTOCOL_VERSION,
      type: 'daily-score',
      from: 'cheater',
      payload: {
        dailyKey: TODAY,
        nickname: 'Cheater',
        score: 150,
        foundHex: '#FFFFFF',
      },
    })

    expect(alice.getSnapshot().players).toHaveLength(1)

    alice.dispose()
    aliceTransport.leave()
  })

  it('ignores malformed daily-score envelopes and keeps state intact', () => {
    const hub = new MemoryHub()
    const roomId = dailyRoomId(TODAY)
    const aliceTransport = hub.createTransport(roomId, 'alice')
    const alice = new DailySession({
      transport: aliceTransport,
      dailyKey: TODAY,
      nickname: 'Alice',
    })

    hub.deliver('broken', `room-${roomId.toUpperCase()}`, 'not-an-envelope' as never)
    hub.deliver('broken', `room-${roomId.toUpperCase()}`, {
      v: PROTOCOL_VERSION,
      type: 'daily-score',
      from: 'broken',
      payload: {
        dailyKey: TODAY,
        nickname: '',
        score: 'high',
        foundHex: '#ZZZZZZ',
      },
    } as never)

    expect(alice.getSnapshot().players).toHaveLength(1)
    expect(alice.getSnapshot().players[0]?.id).toBe('alice')

    alice.dispose()
    aliceTransport.leave()
  })
})
