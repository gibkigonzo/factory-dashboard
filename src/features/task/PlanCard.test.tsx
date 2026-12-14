import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { parsePlan, type Plan } from '@/lib/factory/plan'
import type { TaskDetails } from '@/lib/github/fetchTask'
import { PlanCard } from './PlanCard'

const plan: Plan = {
  summary: 'Podsumowanie planu',
  size: { lines: 90, files: 4 },
  level: 'Medium',
  decisions: [],
  dependencies: [],
}

type CardTask = Pick<TaskDetails, 'number' | 'labels' | 'open' | 'pr'>

function makeTask(extra: Partial<CardTask> = {}): CardTask {
  return { number: 41, labels: ['needs-approval'], open: true, pr: null, ...extra }
}

function renderCard(task = makeTask(), at = 1, card: Plan | null = plan) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const ui = (updatedAt: number) => (
    <QueryClientProvider client={client}>
      <PlanCard plan={card} repo="o/r" task={task} dataUpdatedAt={updatedAt} />
    </QueryClientProvider>
  )
  const result = render(ui(at))
  return { rerender: (updatedAt: number) => result.rerender(ui(updatedAt)) }
}

function mockPost(fail = false) {
  const requests: { method: string; path: string; body?: unknown }[] = []
  mockIPC((_command, args) => {
    const { request } = args as { request: { method: string; path: string; body?: unknown } }
    requests.push(request)
    if (fail) return Promise.reject({ kind: 'network', message: 'Brak sieci' })
    return { status: 201, body: { id: 1 } }
  })
  return requests
}

describe('PlanCard', () => {
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('approve visibility', () => {
    renderCard()
    expect(screen.getByRole('button', { name: 'Zatwierdź plan' })).toBeTruthy()
    const hidden: Partial<CardTask>[] = [
      { labels: ['ready'] },
      { labels: ['queued'] },
      { labels: ['needs-approval'], open: false },
    ]
    for (const extra of hidden) {
      cleanup()
      renderCard(makeTask(extra))
      expect(screen.queryByRole('button', { name: 'Zatwierdź plan' })).toBeNull()
    }
  })

  it('shows no-plan text for a plan comment without both blocks', () => {
    const parsed = parsePlan([{ id: 1, body: '<!-- factory:plan -->', user: { login: 'github-actions[bot]' } }])
    expect(parsed).toBeNull()
    renderCard(makeTask(), 1, parsed)
    expect(screen.getByText('Zadanie nie ma jeszcze planu.')).toBeTruthy()
  })

  it('lists new dependencies above the approve button', () => {
    renderCard(makeTask(), 1, {
      ...plan,
      dependencies: [
        { name: 'zod', version: '3.25.0', ecosystem: 'npm' },
        { name: 'serde', version: '1.0.200', ecosystem: 'cargo' },
      ],
    })
    const items = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(items).toEqual(['zod 3.25.0 · npm', 'serde 1.0.200 · cargo'])
    const list = screen.getByRole('list', { name: 'Nowe zależności' })
    const button = screen.getByRole('button', { name: 'Zatwierdź plan' })
    expect(list.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('exactly one level-2 heading, with and without a plan', () => {
    renderCard()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Plan'])
    cleanup()
    renderCard(makeTask(), 1, null)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Plan'])
  })

  it('dependency name and version share one paragraph', () => {
    renderCard(makeTask(), 1, { ...plan, dependencies: [{ name: 'ofetch', version: '1.4.1', ecosystem: 'npm' }] })
    const paragraphs = screen.getByRole('listitem').querySelectorAll('p')
    expect(paragraphs).toHaveLength(1)
    expect(paragraphs[0]?.textContent).toBe('ofetch 1.4.1 · npm')
    expect(screen.getByRole('heading', { name: 'Plan' }).closest('[data-slot="card"]')?.className).not.toContain(
      'gap-3',
    )
  })

  it('has no dependency list without dependencies', () => {
    renderCard()
    expect(screen.queryByText('Nowe zależności')).toBeNull()
    expect(screen.queryByRole('list', { name: 'Nowe zależności' })).toBeNull()
  })

  it('sends /approve', async () => {
    const requests = mockPost()
    renderCard()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Zatwierdź plan' }))
    expect(requests).toEqual([{ method: 'POST', path: '/repos/o/r/issues/41/comments', body: { body: '/approve' } }])
  })

  it('disabled after sending until refresh', async () => {
    mockPost()
    const { rerender } = renderCard()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Zatwierdź plan' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Wysłano. Taśma odpowie za kilka minut.'))
    expect((screen.getByRole('button', { name: 'Zatwierdź plan' }) as HTMLButtonElement).disabled).toBe(true)
    rerender(2)
    expect((screen.getByRole('button', { name: 'Zatwierdź plan' }) as HTMLButtonElement).disabled).toBe(false)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows an error when sending fails', async () => {
    mockPost(true)
    renderCard()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Zatwierdź plan' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Nie udało się wysłać. Spróbuj ponownie.'))
    expect(screen.queryByRole('status')).toBeNull()
  })
})
