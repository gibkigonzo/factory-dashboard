import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { RiskBadge } from './RiskBadge'

describe('RiskBadge', () => {
  afterEach(cleanup)

  it('uses the default variant for High and secondary for Low', () => {
    render(
      <>
        <RiskBadge level="High" />
        <RiskBadge level="Low" />
      </>,
    )
    expect(screen.getByText('High').getAttribute('data-variant')).toBe('default')
    expect(screen.getByText('Low').getAttribute('data-variant')).toBe('secondary')
  })

  it('uses the outline variant for Medium', () => {
    render(<RiskBadge level="Medium" />)
    expect(screen.getByText('Medium').getAttribute('data-variant')).toBe('outline')
  })
})
