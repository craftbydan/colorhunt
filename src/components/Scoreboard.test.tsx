import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { RoomPlayer } from '../net/protocol'
import { Scoreboard } from './Scoreboard'

describe('Scoreboard', () => {
  it('renders players, host badge, self indicator, swatches, optional thumbnail, and round scores', () => {
    const players: RoomPlayer[] = [
      {
        id: 'p1',
        nickname: 'Alice',
        isHost: true,
        totalScore: 180,
        roundScore: 95,
        submittedRound: 2,
        lastSubmission: {
          score: 95,
          deltaE: 1.2,
          foundHex: '#FF0000',
          attempts: 1,
          thumbnail: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        },
      },
      {
        id: 'p2',
        nickname: 'Bob',
        isHost: false,
        totalScore: 80,
        roundScore: null,
        submittedRound: null,
        lastSubmission: null,
      },
    ]

    render(
      <Scoreboard
        players={players}
        selfId="p2"
        currentRound={2}
        showRoundScore={true}
        heading="Round results"
      />,
    )

    expect(screen.getByRole('heading', { name: 'Round results' })).toBeInTheDocument()
    expect(screen.getByText('2 players')).toBeInTheDocument()
    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('Host')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()
    expect(screen.getByText('(you)')).toBeInTheDocument()
    expect(screen.getByText('#FF0000 · Round 95')).toBeInTheDocument()
    expect(screen.getByText('Waiting for pick')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Alice sampled thumbnail' })).toBeInTheDocument()
    expect(screen.getByText('Total 180')).toBeInTheDocument()
  })

  it('uses singular label when only one player is present', () => {
    const players: RoomPlayer[] = [
      {
        id: 'p1',
        nickname: 'SoloHost',
        isHost: true,
        totalScore: 0,
        roundScore: null,
        submittedRound: null,
        lastSubmission: null,
      },
    ]

    render(<Scoreboard players={players} selfId="p1" />)
    expect(screen.getByText('1 player')).toBeInTheDocument()
  })
})
