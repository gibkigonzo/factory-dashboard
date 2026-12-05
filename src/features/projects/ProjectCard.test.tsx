import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import type { ProjectCard as ProjectCardData } from '@/lib/factory/projectCard'
import { ProjectCard } from './ProjectCard'

function makeCard(overrides: Partial<ProjectCardData> = {}): ProjectCardData {
  return {
    repo: 'gibkigonzo/strona-sklepu',
    version: null,
    line: { kind: 'running' },
    counters: { inProgress: 2, yourDecision: 1, blocked: 0 },
    gate: { rated: 14, of: 20, agreement: 93, low: 5, lowOf: 8 },
    lastActivity: new Date(Date.now() - 12 * 60_000).toISOString(),
    journal: 'present',
    problems: [],
    ...overrides,
  }
}

function renderCard(card: ProjectCardData) {
  render(
    <MemoryRouter>
      <ProjectCard card={card} />
    </MemoryRouter>,
  )
}

describe('ProjectCard', () => {
  afterEach(cleanup)

  it('shows name, line state, counters and gate', () => {
    renderCard(makeCard())
    expect(screen.getByText('Taśma działa')).toBeTruthy()
    expect(screen.getByText('Ostatnia aktywność 12 min temu')).toBeTruthy()
    expect(screen.getByText('W toku').nextSibling?.textContent).toBe('2')
    expect(screen.getByText('Twoja decyzja').nextSibling?.textContent).toBe('1')
    expect(screen.getByText('Zablokowane').nextSibling?.textContent).toBe('0')
    expect(screen.getByText('14 z 20 ocenionych PR')).toBeTruthy()
    expect(screen.getByText('zgodność 93% · trafne Low 5 z 8')).toBeTruthy()
  })

  it('name links to board', () => {
    renderCard(makeCard())
    const link = screen.getByRole('link', { name: 'strona-sklepu' })
    expect(link.getAttribute('href')).toBe('/projects/gibkigonzo/strona-sklepu')
  })

  it('shows the reason of a stopped line', () => {
    renderCard(makeCard({ line: { kind: 'stopped', reason: 'przegląd kosztów' } }))
    expect(screen.getByText('Zatrzymana')).toBeTruthy()
    expect(screen.getByText('Powód: przegląd kosztów')).toBeTruthy()
  })

  it('shows the limit time', () => {
    renderCard(makeCard({ line: { kind: 'limit', until: '14:30' } }))
    expect(screen.getByText('Limit do 14:30')).toBeTruthy()
  })

  it('shows a dash for agreement when nothing is rated', () => {
    const gate = { rated: 0, of: 20, agreement: null, low: 0, lowOf: 8 }
    renderCard(makeCard({ gate }))
    expect(screen.getByText('0 z 20 ocenionych PR')).toBeTruthy()
    expect(screen.getByText('zgodność — · trafne Low 0 z 8')).toBeTruthy()
  })
})
