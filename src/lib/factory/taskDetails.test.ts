import { describe, expect, it } from 'vitest'
import { parseSpec, runLogUrl, screenshotsUrl } from './taskDetails'

const REPO = 'wlasciciel/app'
const bot = (id: number, body: string) => ({ id, body, user: { login: 'github-actions[bot]' } })

describe('parseSpec', () => {
  it('reads the goal and criteria, with and without checkboxes', () => {
    const body = [
      '## Cel',
      'Właściciel widzi spec.',
      '',
      '## Kryteria akceptacji (sprawdzalne maszynowo)',
      '- [ ] Pierwsze',
      '- [x] Drugie',
      '- Trzecie',
      '',
      '## Poza zakresem',
      '- Czwarte',
    ].join('\n')
    expect(parseSpec(body)).toEqual({ goal: 'Właściciel widzi spec.', criteria: ['Pierwsze', 'Drugie', 'Trzecie'] })
  })

  it('returns an empty result without the sections', () => {
    expect(parseSpec('Tylko opis')).toEqual({ goal: null, criteria: [] })
    expect(parseSpec(null)).toEqual({ goal: null, criteria: [] })
  })
})

describe('screenshotsUrl', () => {
  it('links the newest trusted screenshots comment', () => {
    const comments = [bot(1, '<!-- factory:screenshots -->'), bot(5, '<!-- factory:screenshots -->'), bot(7, 'x')]
    expect(screenshotsUrl(REPO, 12, comments)).toBe(`https://github.com/${REPO}/pull/12#issuecomment-5`)
  })

  it('skips other authors and comments without the marker', () => {
    const foreign = { id: 9, body: '<!-- factory:screenshots -->', user: { login: 'ktos' } }
    expect(screenshotsUrl(REPO, 12, [foreign, bot(2, 'bez znacznika')])).toBeNull()
  })
})

describe('runLogUrl', () => {
  it('takes the newest run address from trusted comments', () => {
    const comments = [
      bot(1, `Log: https://github.com/${REPO}/actions/runs/10`),
      bot(3, `Log: https://github.com/${REPO}/actions/runs/30`),
    ]
    expect(runLogUrl(REPO, comments)).toBe(`https://github.com/${REPO}/actions/runs/30`)
  })

  it('skips other authors and addresses outside the repo', () => {
    const foreign = { id: 9, body: `https://github.com/${REPO}/actions/runs/99`, user: { login: 'ktos' } }
    const other = bot(2, 'https://github.com/inny/repo/actions/runs/5')
    expect(runLogUrl(REPO, [foreign, other])).toBeNull()
  })
})
