import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LineBadge } from './LineBadge'

describe('LineBadge', () => {
  afterEach(cleanup)

  it('shows the running text', () => {
    render(<LineBadge line={{ kind: 'running' }} />)
    expect(screen.getByText('Taśma działa')).toBeTruthy()
  })

  it('shows the limit time', () => {
    render(<LineBadge line={{ kind: 'limit', until: '14:30' }} />)
    expect(screen.getByText('Limit do 14:30')).toBeTruthy()
  })

  it('shows the stopped text', () => {
    render(<LineBadge line={{ kind: 'stopped', reason: 'przegląd' }} />)
    expect(screen.getByText('Zatrzymana')).toBeTruthy()
  })
})
