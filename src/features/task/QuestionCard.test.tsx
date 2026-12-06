import { cleanup, render, screen } from '@testing-library/react'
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

describe('QuestionCard', () => {
  afterEach(cleanup)

  it('renders question with lettered options and recommendation', () => {
    render(<QuestionCard question={question} />)
    expect(screen.getByRole('heading', { name: 'Który format wyciągu obsłużyć najpierw?' })).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'ACSV z bankówrekomendacjaNajwięcej banków go eksportuje.',
      'BMT940',
      'COba formaty naraz' + 'Większe zadanie.',
    ])
    expect(screen.getAllByText('rekomendacja')).toHaveLength(1)
    expect(screen.getByText(/Odpowiedź trafi do issue jako \/plan/)).toBeTruthy()
  })

  it('has no answer buttons', () => {
    render(<QuestionCard question={question} />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryByText('Inna odpowiedź')).toBeNull()
  })

  it('has no recommendation badge without a recommended option', () => {
    const [first] = question.questions
    render(<QuestionCard question={{ ...question, questions: [{ ...first!, recommended: null }] }} />)
    expect(screen.queryByText('rekomendacja')).toBeNull()
  })

  it('says so when the question is missing', () => {
    render(<QuestionCard question={null} />)
    expect(screen.getByText(/Nie znalazłem treści pytania/)).toBeTruthy()
  })
})
