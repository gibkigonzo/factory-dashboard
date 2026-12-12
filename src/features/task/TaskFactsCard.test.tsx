import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { TaskDetails } from '@/lib/github/fetchTask'
import { TaskFactsCard } from './TaskFactsCard'

const PR_URL = 'https://github.com/o/r/pull/57'

function makeTask(extra: Partial<TaskDetails> = {}): TaskDetails {
  return {
    number: 5,
    title: 'Tytuł',
    issueUrl: 'https://github.com/o/r/issues/5',
    spec: { goal: 'Cel', criteria: [] },
    plan: null,
    labels: [],
    open: true,
    attention: null,
    risk: null,
    pr: { number: 57, url: PR_URL, open: true, round: 2 },
    review: { level: 'High', action: 'review' },
    screenshotsUrl: 'https://github.com/o/r/pull/57#issuecomment-1',
    runLogUrl: null,
    cost: 4.12,
    ...extra,
  }
}

function renderCard(task: TaskDetails) {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <TaskFactsCard task={task} repo="o/r" dataUpdatedAt={0} />
    </QueryClientProvider>,
  )
}

describe('TaskFactsCard', () => {
  afterEach(cleanup)

  it.each(['review', 'split'] as const)('title follows the review action: %s gives the decision card', (action) => {
    renderCard(makeTask({ review: { level: 'Low', action } }))
    expect(screen.getByRole('heading', { name: 'Twoja decyzja' })).toBeTruthy()
  })

  it('title follows the review action: other states keep the task card', () => {
    renderCard(makeTask({ review: { level: 'Low', action: 'fix-gates' } }))
    expect(screen.getByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    cleanup()
    renderCard(makeTask({ review: null }))
    expect(screen.getByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    cleanup()
    renderCard(makeTask({ pr: { number: 57, url: PR_URL, open: false, round: null } }))
    expect(screen.getByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    cleanup()
    renderCard(makeTask({ pr: null, review: null }))
    expect(screen.getByRole('heading', { name: 'Zadanie' })).toBeTruthy()
  })

  it('level description', () => {
    renderCard(makeTask({ review: { level: 'Medium', action: 'review' } }))
    expect(
      screen.getByText('Poziom Medium: zmianę warto przejrzeć uważnie. Fabryka niczego nie scala, PR scalasz Ty.'),
    ).toBeTruthy()
    cleanup()
    renderCard(makeTask({ review: { level: 'Nieznany', action: 'review' } }))
    expect(screen.getByText('Fabryka niczego nie scala, PR scalasz Ty.')).toBeTruthy()
  })

  it('facts rows', () => {
    renderCard(makeTask())
    expect(screen.getByRole('link', { name: '#57' }).getAttribute('href')).toBe(PR_URL)
    expect(screen.getByText('Runda')).toBeTruthy()
    expect(screen.getByText('2 z 3')).toBeTruthy()
    expect(screen.getByText('$4,12')).toBeTruthy()
    cleanup()
    renderCard(makeTask({ pr: { number: 57, url: PR_URL, open: true, round: null } }))
    expect(screen.queryByText('Runda')).toBeNull()
  })

  it('merge link and verdict buttons', () => {
    renderCard(makeTask())
    const merge = screen.getByRole('link', { name: 'Scal na GitHubie' })
    expect(merge.getAttribute('href')).toBe(PR_URL)
    expect(merge.getAttribute('target')).toBe('_blank')
    expect(screen.getByRole('button', { name: 'Poproś o zmianę' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Odrzuć' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Zrzuty ekranu' })).toBeTruthy()
    cleanup()
    renderCard(makeTask({ review: null }))
    expect(screen.queryByRole('link', { name: 'Scal na GitHubie' })).toBeNull()
  })
})
