import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { TaskQuestion } from '@/lib/factory/blocked'
import { QuestionCard } from './QuestionCard'

const question: TaskQuestion = {
  stage: 'plan',
  command: '/plan',
  questions: [
    {
      text: 'Który format wyciągu obsłużyć najpierw?',
      options: [
        { letter: 'A', name: 'CSV z banków', description: 'Najwięcej banków go eksportuje.' },
        { letter: 'B', name: 'MT940', description: '' },
        { letter: 'C', name: 'Oba formaty naraz', description: 'Większe zadanie.' },
      ],
      recommended: 0,
    },
  ],
}

interface Request {
  method: string
  path: string
  body?: unknown
}

function mockPost(fail = false): Request[] {
  const requests: Request[] = []
  mockIPC((_command, args) => {
    const { request } = args as { request: Request }
    requests.push(request)
    if (fail) return Promise.reject({ kind: 'network', message: 'Brak sieci' })
    return { status: 201, body: { id: 1 } }
  })
  return requests
}

const waiting = { number: 40, labels: ['blocked', 'question'], open: true, pr: null }

function renderCard(props: Partial<Parameters<typeof QuestionCard>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const ui = (dataUpdatedAt: number) => (
    <QueryClientProvider client={client}>
      <QuestionCard question={question} repo="wlasciciel/app" task={waiting} dataUpdatedAt={dataUpdatedAt} {...props} />
    </QueryClientProvider>
  )
  const { rerender } = render(ui(1))
  return { rerenderAt: (at: number) => rerender(ui(at)) }
}

const answerButtons = () => screen.queryAllByRole('button', { name: /Wybierz|Inna odpowiedź/ }) as HTMLButtonElement[]

describe('QuestionCard', () => {
  afterEach(() => {
    cleanup()
    clearMocks()
  })

  it('renders question with lettered options and recommendation', () => {
    renderCard()
    expect(screen.getByRole('heading', { name: 'Który format wyciągu obsłużyć najpierw?' })).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'ACSV z bankówrekomendacjaNajwięcej banków go eksportuje.Wybierz A',
      'BMT940Wybierz B',
      'COba formaty narazWiększe zadanie.Wybierz C',
    ])
    expect(screen.getAllByText('rekomendacja')).toHaveLength(1)
    expect(screen.getByText(/Odpowiedź trafi do issue jako \/plan/)).toBeTruthy()
  })

  it('sends /plan with the option letter', async () => {
    const requests = mockPost()
    renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Wybierz B' }))
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0]).toEqual({
      method: 'POST',
      path: '/repos/wlasciciel/app/issues/40/comments',
      body: { body: '/plan B' },
    })
  })

  it('sends /plan A for the recommended option', async () => {
    const requests = mockPost()
    renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Wybierz A' }))
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0]?.body).toEqual({ body: '/plan A' })
  })

  it('offers answer buttons when the block has several questions', () => {
    const [first] = question.questions
    renderCard({ question: { ...question, questions: [first!, { ...first!, text: 'Drugie pytanie?' }] } })
    expect(answerButtons().length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'Drugie pytanie?' })).toBeTruthy()
  })

  it('sends /plan with question number and letter for the second question', async () => {
    const requests = mockPost()
    const [first] = question.questions
    renderCard({ question: { ...question, questions: [first!, { ...first!, text: 'Drugie pytanie?' }] } })
    await userEvent.click(screen.getAllByRole('button', { name: 'Wybierz B' })[1]!)
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0]?.body).toEqual({ body: '/plan 2B' })
  })

  it('offers no answer buttons for a block with /change', () => {
    renderCard({ question: { ...question, stage: 'implement', command: '/change' } })
    expect(answerButtons()).toHaveLength(0)
    expect(screen.getByText('CSV z banków')).toBeTruthy()
  })

  it('sends /plan with another answer', async () => {
    const requests = mockPost()
    renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Inna odpowiedź' }))
    expect(document.activeElement).toBe(screen.getByLabelText('Twoja odpowiedź'))
    await userEvent.type(screen.getByLabelText('Twoja odpowiedź'), '  wolę CSV  ')
    await userEvent.click(screen.getByRole('button', { name: 'Wyślij' }))
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0]?.body).toEqual({ body: '/plan wolę CSV' })
  })

  it('sends /plan N: with another answer for the N-th of several questions', async () => {
    const requests = mockPost()
    const [first] = question.questions
    renderCard({ question: { ...question, questions: [first!, { ...first!, text: 'Drugie pytanie?' }] } })
    await userEvent.click(screen.getAllByRole('button', { name: 'Inna odpowiedź' })[1]!)
    await userEvent.type(screen.getByLabelText('Twoja odpowiedź'), '  tylko CSV  ')
    await userEvent.click(screen.getByRole('button', { name: 'Wyślij' }))
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0]?.body).toEqual({ body: '/plan 2: tylko CSV' })
  })

  it('sends /plan 1: with another answer for the first of several questions', async () => {
    const requests = mockPost()
    const [first] = question.questions
    renderCard({ question: { ...question, questions: [first!, { ...first!, text: 'Drugie pytanie?' }] } })
    await userEvent.click(screen.getAllByRole('button', { name: 'Inna odpowiedź' })[0]!)
    await userEvent.type(screen.getByLabelText('Twoja odpowiedź'), 'wolę CSV')
    await userEvent.click(screen.getByRole('button', { name: 'Wyślij' }))
    await waitFor(() => expect(requests).toHaveLength(1))
    expect(requests[0]?.body).toEqual({ body: '/plan 1: wolę CSV' })
  })

  it('empty other answer sends nothing', async () => {
    const requests = mockPost()
    renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Inna odpowiedź' }))
    const send = screen.getByRole('button', { name: 'Wyślij' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    await userEvent.type(screen.getByLabelText('Twoja odpowiedź'), '   ')
    expect(send.disabled).toBe(true)
    await userEvent.click(send)
    expect(requests).toHaveLength(0)
  })

  it('answer buttons follow /plan rules', () => {
    renderCard()
    expect(answerButtons().map((b) => b.textContent)).toEqual(['Wybierz A', 'Wybierz B', 'Wybierz C', 'Inna odpowiedź'])
    cleanup()

    renderCard({ task: { ...waiting, pr: { number: 9, url: 'u', open: true, round: null } } })
    expect(answerButtons()).toHaveLength(0)
    expect(screen.getByText('CSV z banków')).toBeTruthy()
    cleanup()

    renderCard({ task: { ...waiting, open: false } })
    expect(answerButtons()).toHaveLength(0)
  })

  it('sent status until refresh', async () => {
    mockPost()
    const { rerenderAt } = renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Wybierz A' }))
    expect(await screen.findByText('Wysłano. Taśma odpowie za kilka minut.')).toBeTruthy()
    expect(answerButtons().every((b) => b.disabled)).toBe(true)
    rerenderAt(2)
    expect(screen.queryByText('Wysłano. Taśma odpowie za kilka minut.')).toBeNull()
    expect(answerButtons().some((b) => b.disabled)).toBe(false)
  })

  it('reports a send error and keeps the buttons active', async () => {
    mockPost(true)
    renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Wybierz A' }))
    expect(await screen.findByText('Nie udało się wysłać. Spróbuj ponownie.')).toBeTruthy()
    expect(screen.queryByText(/Wysłano\./)).toBeNull()
    expect(answerButtons().some((b) => b.disabled)).toBe(false)
  })

  it('has no recommendation badge without a recommended option', () => {
    const [first] = question.questions
    renderCard({ question: { ...question, questions: [{ ...first!, recommended: null }] } })
    expect(screen.queryByText('rekomendacja')).toBeNull()
  })

  it('says so when the question is missing', () => {
    renderCard({ question: null })
    expect(screen.getByText(/Nie znalazłem treści pytania/)).toBeTruthy()
  })
})
