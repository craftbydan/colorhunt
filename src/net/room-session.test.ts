import { describe, expect, it } from 'vitest'
import { targetForSeed } from '../lib/targets'
import { MemoryHub } from './memory-transport'
import { RoomSession } from './room-session'

describe('RoomSession', () => {
  it('syncs host and two guests to the same target seed and updates live scoreboard', () => {
    const hub = new MemoryHub()
    const code = 'ABCDE'

    const host = new RoomSession({
      transport: hub.createTransport(code, 'host'),
      isHost: true,
      nickname: 'Host',
      totalRounds: 2,
      roundDurationSeconds: 60,
    })

    const alice = new RoomSession({
      transport: hub.createTransport(code, 'alice'),
      isHost: false,
      nickname: 'Alice',
    })

    const bob = new RoomSession({
      transport: hub.createTransport(code, 'bob'),
      isHost: false,
      nickname: 'Bob',
    })

    expect(
      host
        .getSnapshot()
        .players.map((p) => p.nickname)
        .sort(),
    ).toEqual(['Alice', 'Bob', 'Host'])

    host.startRound('shared-seed-42')

    expect(alice.getSnapshot().seed).toBe('shared-seed-42')
    expect(bob.getSnapshot().seed).toBe('shared-seed-42')
    expect(targetForSeed(alice.getSnapshot().seed!).hex).toBe(
      targetForSeed(bob.getSnapshot().seed!).hex,
    )

    alice.submit({ score: 75, deltaE: 6.2, foundHex: '#112233', attempts: 1 })
    bob.submit({ score: 92, deltaE: 2.1, foundHex: '#223344', attempts: 1 })
    host.submit({ score: 60, deltaE: 10.5, foundHex: '#334455', attempts: 2 })

    const ranked = host.getSnapshot().players.map((p) => ({
      nickname: p.nickname,
      totalScore: p.totalScore,
    }))
    expect(ranked).toEqual([
      { nickname: 'Bob', totalScore: 92 },
      { nickname: 'Alice', totalScore: 75 },
      { nickname: 'Host', totalScore: 60 },
    ])

    expect(alice.getSnapshot().players[0]?.nickname).toBe('Bob')
    expect(bob.getSnapshot().players[0]?.nickname).toBe('Bob')

    host.dispose()
    alice.dispose()
    bob.dispose()
  })

  it('removes a guest who leaves and notifies remaining players when the host leaves', () => {
    const hub = new MemoryHub()
    const code = 'FGHIJ'

    const host = new RoomSession({
      transport: hub.createTransport(code, 'host'),
      isHost: true,
      nickname: 'Host',
    })
    const guestA = new RoomSession({
      transport: hub.createTransport(code, 'guest-a'),
      isHost: false,
      nickname: 'Guest A',
    })
    const guestB = new RoomSession({
      transport: hub.createTransport(code, 'guest-b'),
      isHost: false,
      nickname: 'Guest B',
    })

    expect(host.getSnapshot().players).toHaveLength(3)

    guestA.leave()
    expect(
      host
        .getSnapshot()
        .players.map((p) => p.nickname)
        .sort(),
    ).toEqual(['Guest B', 'Host'])
    expect(
      guestB
        .getSnapshot()
        .players.map((p) => p.nickname)
        .sort(),
    ).toEqual(['Guest B', 'Host'])

    host.leave()
    expect(guestB.getSnapshot().hostLeft).toBe(true)

    guestB.dispose()
  })

  it('sends current state to late joiners', () => {
    const hub = new MemoryHub()
    const code = 'KLMNP'

    const host = new RoomSession({
      transport: hub.createTransport(code, 'host'),
      isHost: true,
      nickname: 'Host',
      totalRounds: 4,
    })

    host.startRound('late-join-seed')
    host.submit({ score: 88, deltaE: 3.1, foundHex: '#ABCDEF', attempts: 1 })

    const lateGuest = new RoomSession({
      transport: hub.createTransport(code, 'late'),
      isHost: false,
      nickname: 'Late',
    })

    const snap = lateGuest.getSnapshot()
    expect(snap.phase).toBe('round')
    expect(snap.seed).toBe('late-join-seed')
    expect(snap.roundNumber).toBe(1)
    expect(snap.totalRounds).toBe(4)
    expect(snap.players.some((p) => p.nickname === 'Late')).toBe(true)

    host.dispose()
    lateGuest.dispose()
  })

  it('ignores submissions for an old round number', () => {
    const hub = new MemoryHub()
    const code = 'QRSTU'

    const host = new RoomSession({
      transport: hub.createTransport(code, 'host'),
      isHost: true,
      nickname: 'Host',
      totalRounds: 3,
    })

    const guestTransport = hub.createTransport(code, 'guest')
    const guest = new RoomSession({
      transport: guestTransport,
      isHost: false,
      nickname: 'Guest',
    })

    host.startRound('round-1-seed')
    host.endRound()
    host.nextRound('round-2-seed')

    // Send a forged/stale submission for round 1 while round 2 is active.
    guestTransport.send(
      'submit',
      {
        roundNumber: 1,
        score: 99,
        deltaE: 0.2,
        foundHex: '#FFFFFF',
        attempts: 1,
      },
      'host',
    )

    const guestEntry = host.getSnapshot().players.find((p) => p.id === 'guest')
    expect(guestEntry?.totalScore).toBe(0)
    expect(guestEntry?.roundScore).toBeNull()
    expect(guestEntry?.submittedRound).toBeNull()

    host.dispose()
    guest.dispose()
  })

  it('omits photo thumbnail from network messages when opt-in is off', () => {
    const hub = new MemoryHub()
    const code = 'VWXYZ'

    const capturedPayloads: unknown[] = []
    const hostTransport = hub.createTransport(code, 'host')
    hostTransport.onMessage((msg) => {
      if (msg.type === 'submit') {
        capturedPayloads.push(msg.payload)
      }
    })

    const host = new RoomSession({
      transport: hostTransport,
      isHost: true,
      nickname: 'Host',
    })
    const guest = new RoomSession({
      transport: hub.createTransport(code, 'guest'),
      isHost: false,
      nickname: 'Guest',
    })

    host.startRound('privacy-seed')

    const smallJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/'
    guest.submit({
      score: 82,
      deltaE: 4.5,
      foundHex: '#445566',
      attempts: 1,
      thumbnail: smallJpeg,
      includeThumbnail: false,
    })

    expect(capturedPayloads).toHaveLength(1)
    expect(capturedPayloads[0]).not.toHaveProperty('thumbnail')
    const guestEntry = host.getSnapshot().players.find((p) => p.id === 'guest')
    expect(guestEntry?.lastSubmission?.thumbnail).toBeUndefined()

    // When explicitly opted in, valid small JPEG thumbnail is included.
    guest.submit({
      score: 90,
      deltaE: 2.5,
      foundHex: '#445566',
      attempts: 2,
      thumbnail: smallJpeg,
      includeThumbnail: true,
    })

    expect(capturedPayloads).toHaveLength(2)
    expect(capturedPayloads[1]).toHaveProperty('thumbnail', smallJpeg)

    host.dispose()
    guest.dispose()
  })

  it('ignores malformed incoming messages without crashing and prevents guests from starting rounds', () => {
    const hub = new MemoryHub()
    const code = 'MNPQR'

    const host = new RoomSession({
      transport: hub.createTransport(code, 'host'),
      isHost: true,
      nickname: 'Host',
    })
    const guest = new RoomSession({
      transport: hub.createTransport(code, 'guest'),
      isHost: false,
      nickname: 'Guest',
    })

    // Non-host cannot start a round
    guest.startRound('unauthorized-seed')
    expect(host.getSnapshot().phase).toBe('lobby')
    expect(host.getSnapshot().seed).toBeNull()

    // Malformed envelope delivered directly is ignored
    hub.deliver('rogue', `room-${code}`, { garbage: true } as never)
    hub.deliver('rogue', `room-${code}`, {
      v: 1,
      type: 'submit',
      from: 'rogue',
      payload: { score: 999 },
    } as never)

    expect(host.getSnapshot().phase).toBe('lobby')
    expect(host.getSnapshot().players).toHaveLength(2)

    host.dispose()
    guest.dispose()
  })
})
