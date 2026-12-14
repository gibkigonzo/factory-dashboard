import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { RiskAssessment } from '@/lib/factory/risk'
import { RiskCard } from './RiskCard'

const risk: RiskAssessment = {
  level: 'High',
  split: false,
  gates: [],
  top: 'Strefa security',
  rules: [
    { rule: 'zones', name: 'Strefy', level: 'High', reasons: ['Powód 1', 'Powód 2'] },
    { rule: 'behavior', name: 'Zachowanie', level: 'High', reasons: ['Powód 3'] },
    { rule: 'tests', name: 'Testy', level: 'Low', reasons: ['Powód 4'] },
    { rule: 'size', name: 'Rozmiar', level: 'Low', reasons: [] },
    { rule: 'evidence', name: 'Dowody', level: 'Low', reasons: ['Powód 5'] },
  ],
}

describe('RiskCard', () => {
  afterEach(cleanup)

  it('shows the top reason and five rules', () => {
    render(<RiskCard risk={risk} />)
    expect(screen.getByText('Najważniejszy powód: Strefa security')).toBeTruthy()
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(5)
    const names = ['Strefy', 'Zachowanie', 'Testy', 'Rozmiar', 'Dowody']
    const levels = ['High', 'High', 'Low', 'Low', 'Low']
    rows.forEach((row, i) => {
      expect(within(row).getByText(names[i]!)).toBeTruthy()
      expect(within(row).getByText(levels[i]!)).toBeTruthy()
    })
    expect(within(rows[0]!).getByText('Powód 1')).toBeTruthy()
    expect(within(rows[0]!).getByText('Powód 2')).toBeTruthy()
    expect(within(rows[0]!).getByText('High').getAttribute('data-variant')).toBe('default')
    expect(within(rows[2]!).getByText('Low').getAttribute('data-variant')).toBe('secondary')
    // a rule without reasons has no description
    expect(rows[3]!.querySelectorAll('p')).toHaveLength(0)
  })

  it('shows a message without an assessment', () => {
    render(<RiskCard risk={null} />)
    expect(screen.getByRole('heading', { name: 'Ryzyko' })).toBeTruthy()
    expect(screen.getByText('Zadanie nie ma jeszcze oceny ryzyka.')).toBeTruthy()
    expect(screen.queryByText(/Najważniejszy powód/)).toBeNull()
  })
})
