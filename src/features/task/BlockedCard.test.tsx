import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { BlockedCard } from './BlockedCard'

describe('BlockedCard', () => {
  afterEach(cleanup)

  it('renders the reason with a stage title', () => {
    render(<BlockedCard block={{ stage: 'implement', reason: 'Brak klucza API' }} />)
    expect(screen.getByRole('heading', { name: 'Implementer nie dokończył zadania' })).toBeTruthy()
    expect(screen.getByText('Brak klucza API')).toBeTruthy()
    expect(screen.getByText('PR nie powstał, a recenzja nie ruszyła.')).toBeTruthy()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('exactly one level-2 heading, with or without a block', () => {
    const { rerender } = render(<BlockedCard block={null} />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Zadanie jest zablokowane'])
    rerender(<BlockedCard block={{ stage: 'implement', reason: 'Powód' }} />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Implementer nie dokończył zadania',
    ])
  })

  it('has a title for the plan and queue stages and no PR sentence', () => {
    const { rerender } = render(<BlockedCard block={{ stage: 'plan', reason: 'Powód' }} />)
    expect(screen.getByRole('heading', { name: 'Planer nie dokończył planu' })).toBeTruthy()
    rerender(<BlockedCard block={{ stage: 'queue', reason: 'Powód' }} />)
    expect(screen.getByRole('heading', { name: 'Zadanie nie weszło do kolejki' })).toBeTruthy()
    expect(screen.queryByText(/PR nie powstał/)).toBeNull()
  })

  it('says so when the reason is missing', () => {
    render(<BlockedCard block={null} />)
    expect(screen.getByText(/Nie znalazłem powodu blokady/)).toBeTruthy()
  })
})
