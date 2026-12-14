import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { TaskPage } from './TaskPage'

const REPO = 'wlasciciel/app'
const BODY = '## Cel\nCel zadania\n\n## Kryteria akceptacji\n- [ ] Pierwsze\n- [ ] Drugie'
const bot = (id: number, body: string) => ({ id, body, user: { login: 'github-actions[bot]' } })

interface Scenario {
  issue?: unknown
  pulls?: unknown[]
  comments?: Record<string, unknown[]>
  failFirst?: boolean
  pending?: boolean
}

function mockGithub({ issue, pulls = [], comments = {}, failFirst = false, pending = false }: Scenario) {
  let failed = false
  mockIPC((_command, args) => {
    const { path } = (args as { request: { path: string } }).request
    if (pending) return new Promise(() => undefined)
    if (failFirst && !failed) {
      failed = true
      return Promise.reject({ kind: 'network', message: 'Brak sieci' })
    }
    if (path === `/repos/${REPO}/issues/5` && issue !== undefined) return { status: 200, body: issue }
    if (path === `/repos/${REPO}/pulls`) return { status: 200, body: pulls }
    const list = comments[path.split('/').at(-2) ?? '']
    if (path.endsWith('/comments')) return { status: 200, body: list ?? [] }
    return Promise.reject({ kind: 'http', message: 'Nie znaleziono', status: 404 })
  })
}

function renderTask() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/projects/wlasciciel/app/tasks/5']}>
        <Routes>
          <Route path="/projects/:owner/:repo" element={<p>Tablica</p>} />
          <Route path="/projects/:owner/:repo/tasks/:number" element={<TaskPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const issue = { number: 5, state: 'open', title: 'Tytuł zadania', body: BODY, labels: [] }
const pull = { number: 21, head: { ref: 'factory/5-tytul' } }
const riskBlock = (level: string) =>
  '<!-- factory:report -->\n<!-- factory:risk-data ' + JSON.stringify({ level, rules: [], top: 'Powód' }) + ' -->'
const questionBlock = {
  stage: 'plan',
  command: '/plan',
  questions: [{ question: 'Który format?', options: ['CSV: Częsty', 'MT940'], recommended: 1 }],
}

describe('TaskPage', () => {
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('shows the title and the back link', async () => {
    mockGithub({ issue })
    renderTask()
    expect(await screen.findByRole('heading', { level: 1, name: '#5 Tytuł zadania' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'app' }).getAttribute('href')).toBe('/projects/wlasciciel/app')
  })

  it('shows a loading status first', () => {
    mockGithub({ pending: true })
    renderTask()
    expect(screen.getByRole('status').textContent).toBe('Wczytuję zadanie…')
    expect(screen.queryByRole('heading', { name: 'Spec' })).toBeNull()
  })

  it('shows a message for a missing task and retries after a network error', async () => {
    mockGithub({})
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Nie ma takiego zadania' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Spec' })).toBeNull()
    cleanup()

    mockGithub({ issue, failFirst: true })
    renderTask()
    expect(await screen.findByRole('alert')).toBeTruthy()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByRole('heading', { level: 1, name: '#5 Tytuł zadania' })).toBeTruthy()
  })

  it('header shows the risk badge only when the task has an assessment', async () => {
    mockGithub({ issue, pulls: [pull], comments: { '21': [bot(7, riskBlock('High'))] } })
    renderTask()
    const title = await screen.findByRole('heading', { level: 1 })
    await screen.findByText('Najważniejszy powód: Powód')
    const header = title.closest('header') as HTMLElement
    expect(within(header).getByText('High').getAttribute('data-variant')).toBe('default')
    cleanup()

    mockGithub({ issue })
    renderTask()
    const plainTitle = await screen.findByRole('heading', { level: 1 })
    await screen.findByText('Zadanie nie ma jeszcze oceny ryzyka.')
    const plainHeader = plainTitle.closest('header') as HTMLElement
    expect(within(plainHeader).queryByText('High')).toBeNull()
    expect(within(plainHeader).queryByText('Low')).toBeNull()
  })

  it('question task: badge, card before the spec, no risk and plan cards', async () => {
    mockGithub({
      issue: { ...issue, labels: [{ name: 'blocked' }, { name: 'question' }] },
      comments: { '5': [bot(4, `<!-- factory:question ${JSON.stringify(questionBlock)} -->`)] },
    })
    renderTask()
    await screen.findByRole('heading', { name: 'Który format?' })
    expect(screen.getByText('Pytanie do Ciebie')).toBeTruthy()
    expect(screen.queryByText('Zablokowane')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Ryzyko' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Plan' })).toBeNull()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings.indexOf('Spec')).toBe(headings.indexOf('Który format?') + 1)
  })

  it('blocked task: badge, no risk and plan cards, the spec stays', async () => {
    const block = { stage: 'implement', reason: 'Brak klucza' }
    mockGithub({
      issue: { ...issue, labels: [{ name: 'blocked' }] },
      comments: { '5': [bot(4, `<!-- factory:blocked-reason ${JSON.stringify(block)} -->`)] },
    })
    renderTask()
    await screen.findByRole('heading', { name: 'Implementer nie dokończył zadania' })
    expect(screen.getByText('Zablokowane')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Ryzyko' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Plan' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Spec' })).toBeTruthy()
  })

  it('needs-approval without risk hides the risk card', async () => {
    mockGithub({ issue: { ...issue, labels: [{ name: 'needs-approval' }] } })
    renderTask()
    await screen.findByRole('heading', { name: 'Plan' })
    expect(screen.queryByRole('heading', { name: 'Ryzyko' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Zatwierdź plan' })).toBeTruthy()
  })

  it('review notes card: below the risk card, absent without notes', async () => {
    const notes =
      '\n<!-- factory:follow-up ' +
      JSON.stringify([{ perspective: 'tests', level: 'low', summary: 'Brak testu' }]) +
      ' -->'
    const risk = riskBlock('Low')
    mockGithub({ issue, pulls: [{ ...pull, state: 'open' }], comments: { '21': [bot(8, risk + notes)] } })
    renderTask()
    const notesHeading = await screen.findByRole('heading', { name: 'Uwagi recenzentów' })
    const riskHeading = screen.getByRole('heading', { name: 'Ryzyko' })
    expect(riskHeading.compareDocumentPosition(notesHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    cleanup()
    mockGithub({ issue, pulls: [{ ...pull, state: 'open' }], comments: { '21': [bot(8, risk)] } })
    renderTask()
    await screen.findByRole('heading', { name: 'Ryzyko' })
    expect(screen.queryByRole('heading', { name: 'Uwagi recenzentów' })).toBeNull()
  })

  it('decision buttons only with an open PR', async () => {
    const buttons = () => [
      screen.queryByRole('button', { name: 'Poproś o zmianę' }),
      screen.queryByRole('button', { name: 'Odrzuć' }),
    ]
    mockGithub({ issue, pulls: [{ ...pull, state: 'open' }] })
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    expect(buttons().every((b) => b !== null)).toBe(true)
    cleanup()

    mockGithub({ issue, pulls: [{ ...pull, state: 'closed' }] })
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    expect(buttons()).toEqual([null, null])
    cleanup()

    mockGithub({ issue })
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    expect(buttons()).toEqual([null, null])
  })
})
