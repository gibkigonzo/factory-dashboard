import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { TaskPage } from './TaskPage'

const REPO = 'wlasciciel/app'
const BODY = '## Cel\nCel zadania\n\n## Kryteria akceptacji\n- [ ] Pierwsze\n- [ ] Drugie\n\n## Poza zakresem\n- Nie to'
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

const planDecisions = [{ choice: 'Wybór A', reason: 'Powód A', rejected: ['Opcja B', 'Opcja C'] }]

const planComment = (id: number, login = 'github-actions[bot]', decisions: unknown[] = planDecisions) => ({
  id,
  user: { login },
  body:
    '<!-- factory:plan -->\n<details><summary>JSON</summary>\n\n```json\n' +
    JSON.stringify({
      summary: 'Podsumowanie planu',
      size: { lines: 90, files: 4 },
      expected_level: 'High',
      decisions,
    }) +
    '\n```\n</details>',
})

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

  it('review notes card: below the risk card, absent without notes', async () => {
    const risk =
      '<!-- factory:report -->\n<!-- factory:risk-data ' +
      JSON.stringify({ level: 'Low', rules: [], top: 'Mały' }) +
      ' -->'
    const notes =
      '\n<!-- factory:follow-up ' +
      JSON.stringify([{ perspective: 'tests', level: 'low', summary: 'Brak testu' }]) +
      ' -->'
    mockGithub({ issue, pulls: [{ ...pull, state: 'open' }], comments: { '21': [bot(8, risk + notes)] } })
    renderTask()
    const notesHeading = await screen.findByRole('heading', { name: 'Uwagi recenzentów' })
    const riskHeading = screen.getByRole('heading', { name: 'Ryzyko' })
    expect(riskHeading.compareDocumentPosition(notesHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText('Brak testu')).toBeTruthy()
    cleanup()
    mockGithub({ issue, pulls: [{ ...pull, state: 'open' }], comments: { '21': [bot(8, risk)] } })
    renderTask()
    await screen.findByRole('heading', { name: 'Ryzyko' })
    expect(screen.queryByRole('heading', { name: 'Uwagi recenzentów' })).toBeNull()
  })

  it('shows the spec card', async () => {
    mockGithub({ issue })
    renderTask()
    await screen.findByRole('heading', { name: 'Spec' })
    expect(screen.getByText('Cel zadania')).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Pierwsze', 'Drugie'])
    expect(screen.queryByText('Nie to')).toBeNull()
  })

  it('spec and risk cards have one heading each', async () => {
    const risk =
      '<!-- factory:report -->\n<!-- factory:risk-data ' +
      JSON.stringify({ level: 'Low', rules: [], top: 'Mały' }) +
      ' -->'
    mockGithub({ issue, pulls: [{ ...pull, state: 'open' }], comments: { '21': [bot(8, risk)] } })
    renderTask()
    await screen.findByRole('heading', { name: 'Spec' })
    expect(screen.getAllByRole('heading', { name: 'Spec' })).toHaveLength(1)
    expect(screen.getAllByRole('heading', { name: 'Ryzyko' })).toHaveLength(1)
  })

  it('links the PR, screenshots and run log', async () => {
    mockGithub({
      issue,
      pulls: [pull],
      comments: {
        '21': [bot(8, '<!-- factory:screenshots -->'), bot(9, `https://github.com/${REPO}/actions/runs/77`)],
      },
    })
    renderTask()
    expect((await screen.findByRole('link', { name: '#21' })).getAttribute('href')).toBe(
      `https://github.com/${REPO}/pull/21`,
    )
    expect(screen.queryByRole('link', { name: 'Issue na GitHubie' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Zrzuty ekranu' }).getAttribute('href')).toBe(
      `https://github.com/${REPO}/pull/21#issuecomment-8`,
    )
    expect(screen.getByRole('link', { name: 'Log przebiegu' }).getAttribute('href')).toBe(
      `https://github.com/${REPO}/actions/runs/77`,
    )
  })

  it('links the issue when there is no PR', async () => {
    mockGithub({ issue })
    renderTask()
    expect((await screen.findByRole('link', { name: 'Issue na GitHubie' })).getAttribute('href')).toBe(
      `https://github.com/${REPO}/issues/5`,
    )
    expect(screen.queryByText('PR')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Zrzuty ekranu' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Log przebiegu' })).toBeNull()
  })

  it('question task shows the question badge', async () => {
    const block = {
      stage: 'plan',
      command: '/plan',
      questions: [{ question: 'Który format?', options: ['CSV: Częsty', 'MT940'], recommended: 1 }],
    }
    mockGithub({
      issue: { ...issue, labels: [{ name: 'blocked' }, { name: 'question' }] },
      comments: { '5': [bot(4, `<!-- factory:question ${JSON.stringify(block)} -->`)] },
    })
    renderTask()
    await screen.findByRole('heading', { name: 'Który format?' })
    expect(screen.getByText('Pytanie do Ciebie')).toBeTruthy()
    expect(screen.queryByText('Zablokowane')).toBeNull()
    expect(screen.getByText('rekomendacja')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Ryzyko' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Plan' })).toBeNull()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings.indexOf('Spec')).toBe(headings.indexOf('Który format?') + 1)
  })

  it('blocked task shows the blocked badge', async () => {
    const block = { stage: 'implement', reason: 'Brak klucza' }
    mockGithub({
      issue: { ...issue, labels: [{ name: 'blocked' }] },
      comments: { '5': [bot(4, `<!-- factory:blocked-reason ${JSON.stringify(block)} -->`)] },
    })
    renderTask()
    await screen.findByRole('heading', { name: 'Implementer nie dokończył zadania' })
    expect(screen.getByText('Zablokowane')).toBeTruthy()
    expect(screen.getByText('Brak klucza')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Ryzyko' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Plan' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Spec' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Wznów zadanie' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Odrzuć' })).toBeTruthy()
  })

  it('shows a message when the block data is missing', async () => {
    mockGithub({ issue: { ...issue, labels: [{ name: 'blocked' }] } })
    renderTask()
    expect(await screen.findByText(/Nie znalazłem powodu blokady/)).toBeTruthy()
    expect(screen.getByText('Zablokowane')).toBeTruthy()
  })

  describe('task facts card', () => {
    const usage = (cost: number) => '<!-- factory:usage [{"stage":"x","cost_usd":' + String(cost) + '}] -->'
    const blockedIssue = { ...issue, labels: [{ name: 'blocked' }] }
    const blockComment = (stage: string) =>
      bot(4, `<!-- factory:blocked-reason ${JSON.stringify({ stage, reason: 'Powód' })} -->`)
    const questionIssue = { ...issue, labels: [{ name: 'blocked' }, { name: 'question' }] }
    const questionComment = bot(
      4,
      `<!-- factory:question ${JSON.stringify({
        stage: 'plan',
        command: '/plan',
        questions: [{ question: 'Który format?', options: ['CSV: Częsty', 'MT940'], recommended: 1 }],
      })} -->`,
    )

    async function factValue(label: string): Promise<string | null> {
      const term = await screen.findByText(label, { selector: 'dt' })
      return term.nextElementSibling?.textContent ?? null
    }

    it('stage row shows the stage of the question and of the block', async () => {
      mockGithub({ issue: questionIssue, comments: { '5': [questionComment] } })
      renderTask()
      expect(await factValue('Etap')).toBe('plan')
      cleanup()

      mockGithub({ issue: blockedIssue, comments: { '5': [blockComment('implement')] } })
      renderTask()
      expect(await factValue('Etap')).toBe('implementacja')
      cleanup()

      mockGithub({ issue: blockedIssue, comments: { '5': [blockComment('queue')] } })
      renderTask()
      expect(await factValue('Etap')).toBe('kolejka')
    })

    it('stage row is absent without a question and without a block', async () => {
      mockGithub({ issue: { ...issue, labels: [{ name: 'planned' }] }, pulls: [pull] })
      renderTask()
      await screen.findByRole('link', { name: '#21' })
      expect(screen.queryByText('Etap')).toBeNull()
      cleanup()

      mockGithub({ issue: blockedIssue })
      renderTask()
      await screen.findByText(/Nie znalazłem powodu blokady/)
      expect(screen.queryByText('Etap')).toBeNull()
    })

    it('cost row sums usage of issue comments, PR body and PR comments', async () => {
      mockGithub({
        issue,
        pulls: [{ ...pull, body: usage(0.1), user: { login: 'github-actions[bot]' } }],
        comments: { '5': [bot(1, usage(0.5))], '21': [bot(2, usage(0.02))] },
      })
      renderTask()
      expect(await factValue('Koszt')).toBe('$0,62')
    })

    it('cost row is absent without usage blocks', async () => {
      mockGithub({ issue })
      renderTask()
      await screen.findByRole('heading', { name: 'Zadanie' })
      expect(screen.queryByText('Koszt')).toBeNull()
    })

    it('blocked description shows only for a block', async () => {
      const text = 'Wznów, gdy przeszkoda zniknie: zadanie wróci do kolejki.'
      mockGithub({ issue: blockedIssue, comments: { '5': [blockComment('implement')] } })
      renderTask()
      expect(await screen.findByText(text)).toBeTruthy()
      cleanup()

      mockGithub({ issue: questionIssue, comments: { '5': [questionComment] } })
      renderTask()
      await screen.findByRole('heading', { name: 'Który format?' })
      expect(screen.queryByText(text)).toBeNull()
      cleanup()

      mockGithub({ issue })
      renderTask()
      await screen.findByRole('heading', { name: 'Zadanie' })
      expect(screen.queryByText(text)).toBeNull()
    })

    it('blocked run log link replaces the issue link', async () => {
      const log = `https://github.com/${REPO}/actions/runs/77`
      mockGithub({ issue: blockedIssue, comments: { '5': [blockComment('implement'), bot(5, log)] } })
      renderTask()
      expect((await screen.findByRole('link', { name: 'Log przebiegu' })).getAttribute('href')).toBe(log)
      expect(screen.queryByRole('link', { name: 'Issue na GitHubie' })).toBeNull()
      cleanup()

      mockGithub({ issue: blockedIssue, comments: { '5': [blockComment('implement')] } })
      renderTask()
      expect(await screen.findByRole('link', { name: 'Issue na GitHubie' })).toBeTruthy()
      expect(screen.queryByRole('link', { name: 'Log przebiegu' })).toBeNull()
      cleanup()

      mockGithub({ issue: questionIssue, comments: { '5': [questionComment] } })
      renderTask()
      expect(await screen.findByRole('link', { name: 'Issue na GitHubie' })).toBeTruthy()
    })
  })

  it('decision buttons only with an open PR', async () => {
    mockGithub({ issue, pulls: [{ ...pull, state: 'open' }] })
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Poproś o zmianę' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Odrzuć' })).toBeTruthy()
    cleanup()

    mockGithub({ issue, pulls: [{ ...pull, state: 'closed' }] })
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Poproś o zmianę' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Odrzuć' })).toBeNull()
    cleanup()

    mockGithub({ issue })
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Zadanie' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Poproś o zmianę' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Odrzuć' })).toBeNull()
  })

  it('shows the plan card', async () => {
    mockGithub({ issue, comments: { '5': [planComment(4)] } })
    renderTask()
    await screen.findByRole('heading', { name: 'Plan' })
    expect(screen.getByText('Podsumowanie planu')).toBeTruthy()
    expect(screen.getByText('Szacunek: 90 linii, 4 pliki · prognoza High')).toBeTruthy()
    expect(screen.getByText('Decyzje')).toBeTruthy()
    expect(screen.getByText('Wybór A')).toBeTruthy()
    expect(screen.getByText('Powód A')).toBeTruthy()
    expect(screen.getByText('Odrzucone: Opcja B; Opcja C')).toBeTruthy()
  })

  it('hides the decisions section when the plan has none', async () => {
    mockGithub({ issue, comments: { '5': [planComment(4, 'github-actions[bot]', [])] } })
    renderTask()
    expect(await screen.findByText('Podsumowanie planu')).toBeTruthy()
    expect(screen.queryByText('Decyzje')).toBeNull()
    expect(screen.queryByText(/Odrzucone/)).toBeNull()
  })

  it('shows the no-plan message', async () => {
    mockGithub({ issue })
    renderTask()
    await screen.findByRole('heading', { name: 'Plan' })
    expect(screen.getByText('Zadanie nie ma jeszcze planu.')).toBeTruthy()
    expect(screen.queryByText('Decyzje')).toBeNull()
    cleanup()

    mockGithub({ issue, comments: { '5': [planComment(4, 'obcy')] } })
    renderTask()
    expect(await screen.findByText('Zadanie nie ma jeszcze planu.')).toBeTruthy()
  })

  const riskComment = (id: number, login = 'github-actions[bot]') => ({
    id,
    user: { login },
    body:
      '<!-- factory:report -->\n<!-- factory:risk-data ' +
      JSON.stringify({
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
      }) +
      ' -->',
  })

  it('risk card shows the top reason and five rules', async () => {
    mockGithub({ issue, pulls: [pull], comments: { '21': [riskComment(7)] } })
    renderTask()
    await screen.findByRole('heading', { name: 'Ryzyko' })
    expect(screen.getByText('Najważniejszy powód: Strefa security')).toBeTruthy()
    const rows = within(
      screen.getByRole('heading', { name: 'Ryzyko' }).closest('[data-slot="card"]') as HTMLElement,
    ).getAllByRole('listitem')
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

  it('header shows the risk badge only when the task has an assessment', async () => {
    mockGithub({ issue, pulls: [pull], comments: { '21': [riskComment(7)] } })
    renderTask()
    const title = await screen.findByRole('heading', { level: 1 })
    await screen.findByText('Najważniejszy powód: Strefa security')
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

  it('risk card without assessment shows a message', async () => {
    mockGithub({ issue })
    renderTask()
    await screen.findByRole('heading', { name: 'Ryzyko' })
    expect(screen.getByText('Zadanie nie ma jeszcze oceny ryzyka.')).toBeTruthy()
    cleanup()

    mockGithub({ issue, pulls: [pull] })
    renderTask()
    expect(await screen.findByText('Zadanie nie ma jeszcze oceny ryzyka.')).toBeTruthy()
    cleanup()

    mockGithub({ issue, pulls: [pull], comments: { '21': [riskComment(7, 'obcy')] } })
    renderTask()
    expect(await screen.findByText('Zadanie nie ma jeszcze oceny ryzyka.')).toBeTruthy()
    expect(screen.queryByText(/Najważniejszy powód/)).toBeNull()
  })

  it('needs-approval without risk hides the risk card', async () => {
    mockGithub({ issue: { ...issue, labels: [{ name: 'needs-approval' }] } })
    renderTask()
    await screen.findByRole('heading', { name: 'Plan' })
    expect(screen.queryByRole('heading', { name: 'Ryzyko' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Zatwierdź plan' })).toBeTruthy()
  })

  it('missing data and network error', async () => {
    mockGithub({ issue: { ...issue, body: 'Bez sekcji' } })
    renderTask()
    expect(await screen.findByText('Issue nie ma celu ani kryteriów akceptacji.')).toBeTruthy()
    cleanup()

    mockGithub({})
    renderTask()
    expect(await screen.findByRole('heading', { name: 'Nie ma takiego zadania' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Spec' })).toBeNull()
    cleanup()

    mockGithub({ issue, failFirst: true })
    renderTask()
    const alert = await screen.findByRole('alert')
    expect(alert).toBeTruthy()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByRole('heading', { level: 1, name: '#5 Tytuł zadania' })).toBeTruthy()
  })
})
