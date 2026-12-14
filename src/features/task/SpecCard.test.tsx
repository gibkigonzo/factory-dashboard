import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SpecCard } from './SpecCard'

describe('SpecCard', () => {
  afterEach(cleanup)

  it('shows the goal and the criteria', () => {
    render(<SpecCard spec={{ goal: 'Cel zadania', criteria: ['Pierwsze', 'Drugie'] }} />)
    expect(screen.getByRole('heading', { name: 'Spec' })).toBeTruthy()
    expect(screen.getByText('Cel zadania')).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Pierwsze', 'Drugie'])
    expect(screen.queryByText('Issue nie ma celu ani kryteriów akceptacji.')).toBeNull()
  })

  it('says so when the spec has neither goal nor criteria', () => {
    render(<SpecCard spec={{ goal: null, criteria: [] }} />)
    expect(screen.getByText('Issue nie ma celu ani kryteriów akceptacji.')).toBeTruthy()
    expect(screen.queryByText('Kryteria akceptacji')).toBeNull()
  })
})
