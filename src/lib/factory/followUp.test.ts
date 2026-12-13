import { describe, expect, it } from 'vitest'
import { parseFollowUps } from './followUp'

const PR = { repo: 'o/r', number: 1 }
const note = (perspective: string, level: string, extra: object = {}) => ({
  perspective,
  level,
  summary: `Treść ${perspective}`,
  ...extra,
})
const report = (notes: unknown) =>
  `<!-- factory:report -->\nRaport\n<!-- factory:follow-up ${JSON.stringify(notes)} -->`
const comment = (id: number, body: string, login = 'github-actions[bot]') => ({ id, body, user: { login } })

describe('parseFollowUps', () => {
  it('reads notes only from the newest trusted report', () => {
    const notes = parseFollowUps(
      [comment(1, report([note('stary', 'low')])), comment(2, '<!-- factory:report -->\nbez uwag')],
      PR,
    )
    expect(notes).toEqual([])
  })

  it('order and design-system: severity first, block order kept, design-system skipped', () => {
    const notes = parseFollowUps(
      [
        comment(
          1,
          report([
            note('a', 'low'),
            note('b', 'high'),
            note('c', 'medium'),
            note('d', 'high'),
            note('e', 'dziwny'),
            note('f', 'high', { kind: 'design-system' }),
          ]),
        ),
      ],
      PR,
    )
    expect(notes.map((n) => n.perspective)).toEqual(['b', 'd', 'c', 'a', 'e'])
  })

  it('skips incomplete notes', () => {
    const notes = parseFollowUps(
      [comment(1, report([{ perspective: 'x', level: 'low' }, { level: 'low', summary: 's' }, note('ok', 'low')]))],
      PR,
    )
    expect(notes.map((n) => n.perspective)).toEqual(['ok'])
  })

  it('ignores an untrusted author and invalid JSON', () => {
    expect(parseFollowUps([comment(1, report([note('x', 'low')]), 'ktos')], PR)).toEqual([])
    expect(parseFollowUps([comment(1, '<!-- factory:report -->\n<!-- factory:follow-up {oops -->')], PR)).toEqual([])
  })

  it('an empty list gives no notes', () => {
    expect(parseFollowUps([comment(1, report([]))], PR)).toEqual([])
  })
})
