import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import type { BoardTask } from '@/lib/factory/boardModel'
import { TaskCard } from './TaskCard'

const task = {
  number: 12,
  title: 'Gotowe do decyzji',
  url: 'https://github.com/wlasciciel/alpha/issues/12',
}

function renderCard(value: BoardTask) {
  return render(
    <MemoryRouter>
      <TaskCard task={value} project="wlasciciel/alpha" />
    </MemoryRouter>,
  )
}

describe('TaskCard', () => {
  afterEach(cleanup)

  it('number and title link', () => {
    renderCard(task)
    expect(screen.getByText('#12')).toBeTruthy()
    const link = screen.getByRole('link', { name: '#12 Gotowe do decyzji' })
    expect(link.getAttribute('href')).toBe('/projects/wlasciciel/alpha/tasks/12')
    expect(link.getAttribute('target')).toBeNull()
    expect(link.getAttribute('rel')).toBeNull()
  })

  it('shows level, verdict, rating, round and cost', () => {
    renderCard({ ...task, level: 'Low', verdict: 'scaliłaby', rating: 'agree', round: 1, cost: 1.08 })
    expect(screen.getByText('Low')).toBeTruthy()
    expect(screen.getByText('scaliłaby')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Twoja ocena: zgoda' })).toBeTruthy()
    expect(screen.getByText('runda 1 z 3')).toBeTruthy()
    expect(screen.getByText('$1,08')).toBeTruthy()
  })

  it('High with escalate verdict and no rating, split verdict, disagree rating', () => {
    renderCard({ ...task, level: 'High', verdict: 'do Ciebie' })
    expect(screen.getByText('High')).toBeTruthy()
    expect(screen.getByText('do Ciebie')).toBeTruthy()
    expect(screen.queryByRole('img')).toBeNull()
    cleanup()
    renderCard({ ...task, verdict: 'do podziału', rating: 'disagree' })
    expect(screen.getByText('do podziału')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Twoja ocena: brak zgody' })).toBeTruthy()
  })

  it('card without details shows only number and title', () => {
    const { container } = renderCard(task)
    expect(container.querySelectorAll('[data-slot="badge"]')).toHaveLength(0)
    expect(screen.queryByText(/runda/)).toBeNull()
    expect(screen.queryByText(/\$/)).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('shows badge and status with the round', () => {
    renderCard({ ...task, badge: 'notatka', status: 'czeka na plan' })
    expect(screen.getByText('notatka')).toBeTruthy()
    expect(screen.getByText('czeka na plan')).toBeTruthy()
    cleanup()
    renderCard({ ...task, status: 'czeka na plan', round: 2 })
    expect(screen.getByText('czeka na plan · runda 2 z 3')).toBeTruthy()
  })

  it('question badge has an icon, other badges do not', () => {
    renderCard({ ...task, badge: 'Pytanie do Ciebie' })
    expect(screen.getByTestId('question-icon')).toBeTruthy()
    cleanup()
    renderCard({ ...task, badge: 'spec' })
    expect(screen.queryByTestId('question-icon')).toBeNull()
  })

  it('queued task shows what it waits for', () => {
    renderCard({ ...task, waitsFor: 38 })
    expect(screen.getByText('czeka na #38')).toBeTruthy()
  })

  it('done task links to the task screen', () => {
    renderCard({ number: 8, title: 'Zrobione', url: 'https://github.com/wlasciciel/alpha/issues/8' })
    expect(screen.getByRole('link', { name: '#8 Zrobione' }).getAttribute('href')).toBe(
      '/projects/wlasciciel/alpha/tasks/8',
    )
  })
})
