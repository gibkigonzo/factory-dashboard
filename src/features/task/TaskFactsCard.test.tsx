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

  describe('stage, cost and links', () => {
    const question = {
      kind: 'question' as const,
      question: { stage: 'plan', command: '/plan', questions: [] },
    }
    const blockedWith = (stage: string, extra: Partial<TaskDetails> = {}) =>
      makeTask({
        pr: null,
        review: null,
        labels: ['blocked'],
        attention: { kind: 'blocked', block: { stage, reason: 'Powód' } },
        ...extra,
      })
    const noPr = { pr: null, review: null, screenshotsUrl: null }

    it('stage row shows the stage of the question and of the block', () => {
      renderCard(makeTask({ attention: question }))
      expect(screen.getByText('Etap').nextElementSibling?.textContent).toBe('plan')
      cleanup()
      renderCard(blockedWith('implement'))
      expect(screen.getByText('Etap').nextElementSibling?.textContent).toBe('implementacja')
      cleanup()
      renderCard(blockedWith('queue'))
      expect(screen.getByText('Etap').nextElementSibling?.textContent).toBe('kolejka')
    })

    it('stage row is absent without a question and without a block', () => {
      renderCard(makeTask({ labels: ['planned'] }))
      expect(screen.queryByText('Etap')).toBeNull()
      cleanup()
      renderCard(makeTask({ ...noPr, labels: ['blocked'], attention: { kind: 'blocked', block: null } }))
      expect(screen.queryByText('Etap')).toBeNull()
    })

    it('cost row shows the cost only when there is one', () => {
      renderCard(makeTask())
      expect(screen.getByText('Koszt').nextElementSibling?.textContent).toBe('$4,12')
      cleanup()
      renderCard(makeTask({ cost: null }))
      expect(screen.queryByText('Koszt')).toBeNull()
    })

    it('blocked description shows only for a block', () => {
      const text = 'Wznów, gdy przeszkoda zniknie: zadanie wróci do kolejki.'
      renderCard(blockedWith('implement'))
      expect(screen.getByText(text)).toBeTruthy()
      cleanup()
      renderCard(makeTask({ ...noPr, labels: ['blocked', 'question'], attention: question }))
      expect(screen.queryByText(text)).toBeNull()
      cleanup()
      renderCard(makeTask({ ...noPr }))
      expect(screen.queryByText(text)).toBeNull()
    })

    it('links the PR, screenshots and run log', () => {
      renderCard(makeTask({ runLogUrl: 'https://github.com/o/r/actions/runs/77' }))
      expect(screen.getByRole('link', { name: '#57' }).getAttribute('href')).toBe(PR_URL)
      expect(screen.queryByRole('link', { name: 'Issue na GitHubie' })).toBeNull()
      expect(screen.getByRole('link', { name: 'Zrzuty ekranu' }).getAttribute('href')).toBe(
        'https://github.com/o/r/pull/57#issuecomment-1',
      )
      expect(screen.getByRole('link', { name: 'Log przebiegu' }).getAttribute('href')).toBe(
        'https://github.com/o/r/actions/runs/77',
      )
    })

    it('links the issue when there is no PR', () => {
      renderCard(makeTask(noPr))
      expect(screen.getByRole('link', { name: 'Issue na GitHubie' }).getAttribute('href')).toBe(
        'https://github.com/o/r/issues/5',
      )
      expect(screen.queryByText('PR')).toBeNull()
      expect(screen.queryByRole('link', { name: 'Zrzuty ekranu' })).toBeNull()
      expect(screen.queryByRole('link', { name: 'Log przebiegu' })).toBeNull()
    })

    it('blocked run log link replaces the issue link', () => {
      const log = 'https://github.com/o/r/actions/runs/77'
      renderCard(blockedWith('implement', { runLogUrl: log }))
      expect(screen.getByRole('link', { name: 'Log przebiegu' }).getAttribute('href')).toBe(log)
      expect(screen.queryByRole('link', { name: 'Issue na GitHubie' })).toBeNull()
      cleanup()
      renderCard(blockedWith('implement'))
      expect(screen.getByRole('link', { name: 'Issue na GitHubie' })).toBeTruthy()
      expect(screen.queryByRole('link', { name: 'Log przebiegu' })).toBeNull()
      cleanup()
      renderCard(makeTask({ ...noPr, labels: ['blocked', 'question'], attention: question }))
      expect(screen.getByRole('link', { name: 'Issue na GitHubie' })).toBeTruthy()
    })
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
