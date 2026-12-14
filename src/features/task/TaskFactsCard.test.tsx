import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
    followUps: [],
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
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it.each(['review', 'split'] as const)('title follows the review action: %s gives the decision card', (action) => {
    renderCard(makeTask({ review: { level: 'Low', action } }))
    expect(screen.getByRole('heading', { name: 'Twoja decyzja' })).toBeTruthy()
  })

  it('exactly one level-2 heading', () => {
    renderCard(makeTask({ review: { level: 'Low', action: 'review' } }))
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Twoja decyzja'])
    cleanup()
    renderCard(makeTask({ review: null }))
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Zadanie'])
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

  it('blocked actions visibility', () => {
    const blocked = {
      pr: null,
      review: null,
      labels: ['blocked'],
      attention: { kind: 'blocked' as const, block: null },
    }
    renderCard(makeTask(blocked))
    expect(screen.getByRole('button', { name: 'Wznów zadanie' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Odrzuć' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Poproś o zmianę' })).toBeNull()
    cleanup()
    renderCard(makeTask({ ...blocked, labels: ['blocked', 'rejected'] }))
    expect(screen.queryByRole('button', { name: 'Wznów zadanie' })).toBeNull()
    cleanup()
    renderCard(makeTask({ ...blocked, open: false }))
    expect(screen.queryByRole('button', { name: 'Wznów zadanie' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Odrzuć' })).toBeNull()
    cleanup()
    renderCard(makeTask({ pr: null, review: null, labels: ['ready'] }))
    expect(screen.queryByRole('button', { name: 'Wznów zadanie' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Odrzuć' })).toBeNull()
  })

  it('blocked reject needs confirmation', async () => {
    const requests: { path: string; body?: unknown }[] = []
    mockIPC((_command, args) => {
      requests.push((args as { request: { path: string; body?: unknown } }).request)
      return { status: 201, body: { id: 1 } }
    })
    renderCard(makeTask({ pr: null, review: null, labels: ['blocked'], attention: { kind: 'blocked', block: null } }))
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    expect(screen.getByRole('dialog', { name: 'Odrzucić zadanie?' })).toBeTruthy()
    expect(requests).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Anuluj' }))
    expect(requests).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    expect(requests).toEqual([{ method: 'POST', path: '/repos/o/r/issues/5/comments', body: { body: '/reject' } }])
    expect((await screen.findByRole('status')).textContent).toBe('Wysłano. Taśma odpowie za kilka minut.')
  })

  it('blocked task with an open PR shows the blocked actions, not the PR verdict', async () => {
    const requests: { path: string; body?: unknown }[] = []
    mockIPC((_command, args) => {
      requests.push((args as { request: { path: string; body?: unknown } }).request)
      return { status: 201, body: { id: 1 } }
    })
    renderCard(makeTask({ review: null, labels: ['blocked'], attention: { kind: 'blocked', block: null } }))
    expect(screen.getByRole('button', { name: 'Wznów zadanie' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Poproś o zmianę' })).toBeNull()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Odrzucić zadanie?' })).getByRole('button', { name: 'Odrzuć' }),
    )
    expect(requests).toEqual([{ method: 'POST', path: '/repos/o/r/issues/5/comments', body: { body: '/reject' } }])
  })

  it('resume error shows the error notice, not the sent one', async () => {
    mockIPC(() => {
      throw new Error('network')
    })
    renderCard(makeTask({ pr: null, review: null, labels: ['blocked'], attention: { kind: 'blocked', block: null } }))
    await userEvent.setup().click(screen.getByRole('button', { name: 'Wznów zadanie' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Nie udało się wysłać. Spróbuj ponownie.')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('merge link stacks with verdict buttons', () => {
    renderCard(makeTask())
    const merge = screen.getByRole('link', { name: 'Scal na GitHubie' })
    const change = screen.getByRole('button', { name: 'Poproś o zmianę' })
    const reject = screen.getByRole('button', { name: 'Odrzuć' })
    expect(merge.parentElement).toBe(change.parentElement)
    expect(reject.parentElement).toBe(change.parentElement)
    expect(merge.parentElement?.className).toContain('gap-2')
    expect(merge.parentElement?.firstElementChild).toBe(merge)
  })

  it('external links are 32 px with the extended hit area', () => {
    renderCard(makeTask())
    for (const name of ['Scal na GitHubie', 'Zrzuty ekranu']) {
      const classes = screen.getByRole('link', { name }).className.split(' ')
      expect(classes).toContain('h-8')
      expect(classes).toContain('after:-inset-1.5')
      expect(classes).not.toContain('min-h-11')
      expect(classes).not.toContain('lg:min-h-8')
    }
  })

  it('merge link is disabled after a command is sent', async () => {
    mockIPC(() => ({ status: 201, body: { id: 1 } }))
    renderCard(makeTask())
    const merge = screen.getByRole('link', { name: 'Scal na GitHubie' })
    expect(merge.getAttribute('href')).toBe(PR_URL)
    expect(merge.getAttribute('aria-disabled')).toBeNull()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Poproś o zmianę' }))
    await user.type(screen.getByLabelText('Uwagi do zmiany'), 'popraw')
    await user.click(screen.getByRole('button', { name: 'Wyślij' }))
    await screen.findByRole('status')
    const after = screen.getByText('Scal na GitHubie').closest('a')
    expect(after?.getAttribute('aria-disabled')).toBe('true')
    expect(after?.hasAttribute('href')).toBe(false)
  })

  it('merge link stays active when sending fails', async () => {
    mockIPC(() => {
      throw new Error('network')
    })
    renderCard(makeTask())
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Odrzuć' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Odrzucić zadanie?' })).getByRole('button', { name: 'Odrzuć' }),
    )
    await screen.findByRole('alert')
    // the open dialog hides the page behind it from the accessibility tree
    expect(screen.getByRole('link', { name: 'Scal na GitHubie', hidden: true }).getAttribute('href')).toBe(PR_URL)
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
