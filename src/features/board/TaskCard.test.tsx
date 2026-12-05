import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TaskCard } from './TaskCard'

const task = {
  number: 12,
  title: 'Gotowe do decyzji',
  url: 'https://github.com/wlasciciel/alpha/issues/12',
}

describe('TaskCard', () => {
  afterEach(cleanup)

  it('number and title link', () => {
    render(<TaskCard task={task} />)
    expect(screen.getByText('#12')).toBeTruthy()
    const link = screen.getByRole('link', { name: '#12 Gotowe do decyzji' })
    expect(link.getAttribute('href')).toBe('https://github.com/wlasciciel/alpha/issues/12')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noreferrer')
  })

  it('done task has number and link too', () => {
    render(<TaskCard task={{ number: 8, title: 'Zrobione', url: 'https://github.com/wlasciciel/alpha/issues/8' }} />)
    expect(screen.getByRole('link', { name: '#8 Zrobione' }).getAttribute('href')).toBe(
      'https://github.com/wlasciciel/alpha/issues/8',
    )
  })
})
