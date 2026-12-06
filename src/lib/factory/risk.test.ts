import { describe, expect, it } from 'vitest'
import { parseRiskAssessment } from './risk'

const PR = { repo: 'o/r', number: 1 }
const rule = (id: string, level: string, reasons: string[] = []) => ({ rule: id, name: `Reguła ${id}`, level, reasons })
const report = (top: string, extra: object = {}) =>
  '<!-- factory:report -->\nRaport\n<!-- factory:risk-data ' +
  JSON.stringify({
    level: 'High',
    split: false,
    gates: [],
    rules: [rule('zones', 'High', ['a', 'b'])],
    top,
    ...extra,
  }) +
  ' -->'
const comment = (id: number, body: string, login = 'github-actions[bot]') => ({ id, body, user: { login } })

describe('parseRiskAssessment', () => {
  it('takes the newest trusted report', () => {
    const risk = parseRiskAssessment(
      [comment(1, report('stary')), comment(3, report('nowy')), comment(2, report('x'))],
      PR,
    )
    expect(risk?.top).toBe('nowy')
    expect(risk?.rules).toEqual([rule('zones', 'High', ['a', 'b'])])
  })

  it('skips a newer report from an untrusted author', () => {
    const risk = parseRiskAssessment([comment(1, report('bot')), comment(5, report('obcy'), 'ktos')], PR)
    expect(risk?.top).toBe('bot')
  })

  it('falls back to an older report when the newest has no risk-data block', () => {
    const risk = parseRiskAssessment(
      [comment(1, report('stary')), comment(2, '<!-- factory:report -->\nbez oceny')],
      PR,
    )
    expect(risk?.top).toBe('stary')
  })

  it('returns null without a report, with broken JSON or missing fields', () => {
    expect(parseRiskAssessment([], PR)).toBeNull()
    expect(parseRiskAssessment([comment(1, 'zwykły komentarz')], PR)).toBeNull()
    expect(
      parseRiskAssessment([comment(1, '<!-- factory:report -->\n<!-- factory:risk-data {nie json -->')], PR),
    ).toBeNull()
    expect(parseRiskAssessment([comment(1, report('x', { top: undefined }))], PR)).toBeNull()
    expect(parseRiskAssessment([comment(1, report('x', { rules: undefined }))], PR)).toBeNull()
  })

  it('decodes escaped angle brackets in reasons', () => {
    const body =
      '<!-- factory:report -->\n<!-- factory:risk-data {"level":"Low","rules":[{"rule":"a","name":"A","level":"Low","reasons":["\\u003cb\\u003e"]}],"top":"t"} -->'
    expect(parseRiskAssessment([comment(1, body)], PR)?.rules[0]?.reasons).toEqual(['<b>'])
  })
})
