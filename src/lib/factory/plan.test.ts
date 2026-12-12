import { describe, expect, it } from 'vitest'
import { parsePlan, planEstimate, type Plan } from './plan'

const data = (summary: string, extra: { dependencies?: object[]; decisions?: object[] } = {}, planData = true) => {
  const { dependencies, ...rest } = extra
  const json = JSON.stringify({ summary, size: { lines: 5, files: 2 }, expected_level: 'Low', decisions: [], ...rest })
  const hidden = planData
    ? `<!-- factory:plan-data ${JSON.stringify({ summary, dependencies: dependencies ?? [] })} -->\n`
    : ''
  return `<!-- factory:plan -->\n${hidden}<details><summary>JSON</summary>\n\n\`\`\`json\n${json}\n\`\`\`\n</details>`
}
const comment = (id: number, body: string, login = 'github-actions[bot]') => ({ id, body, user: { login } })

describe('parsePlan', () => {
  it('takes the newest trusted plan comment', () => {
    const plan = parsePlan([comment(1, data('stary')), comment(3, data('nowy')), comment(2, data('środek'))])
    expect(plan?.summary).toBe('nowy')
  })

  it('skips untrusted authors', () => {
    const plan = parsePlan([comment(1, data('zaufany')), comment(5, data('obcy'), 'ktos')])
    expect(plan?.summary).toBe('zaufany')
  })

  it('ignores comments without the plan marker', () => {
    expect(parsePlan([comment(1, '<!-- factory:usage [] -->')])).toBeNull()
    expect(parsePlan([])).toBeNull()
  })

  it('treats missing or broken JSON as no plan', () => {
    expect(parsePlan([comment(1, '<!-- factory:plan -->\nBez JSON-a')])).toBeNull()
    expect(parsePlan([comment(1, '<!-- factory:plan -->\n```json\n{nie json\n```')])).toBeNull()
    expect(
      parsePlan([comment(1, '<!-- factory:plan -->\n```json\n' + JSON.stringify({ summary: 'x' }) + '\n```')]),
    ).toBeNull()
  })

  it('reads decisions with rejected options', () => {
    const plan = parsePlan([comment(1, data('s', { decisions: [{ choice: 'a', reason: 'b', rejected: ['c', 'd'] }] }))])
    expect(plan?.decisions).toEqual([{ choice: 'a', reason: 'b', rejected: ['c', 'd'] }])
  })

  it('reads dependencies with the npm ecosystem as default', () => {
    const dependencies = [
      { name: 'zod', version: '3.0.0' },
      { name: 'serde', version: '1.0.0', ecosystem: 'cargo' },
    ]
    expect(parsePlan([comment(1, data('s', { dependencies }))])?.dependencies).toEqual([
      { name: 'zod', version: '3.0.0', ecosystem: 'npm' },
      { name: 'serde', version: '1.0.0', ecosystem: 'cargo' },
    ])
    expect(parsePlan([comment(1, data('s'))])?.dependencies).toEqual([])
  })

  it('ignores dependencies in the json block when plan-data is missing', () => {
    const body = data('s', {}, false).replace(
      '"decisions":[]',
      '"decisions":[],"dependencies":[{"name":"zod","version":"3"}]',
    )
    expect(parsePlan([comment(1, body)])?.dependencies).toEqual([])
  })

  it('treats a broken plan-data block as no dependencies', () => {
    const body = data('s').replace(/<!-- factory:plan-data .*? -->/, '<!-- factory:plan-data {nie json -->')
    expect(parsePlan([comment(1, body)])?.dependencies).toEqual([])
  })
})

describe('planEstimate', () => {
  const plan = (lines: number, files: number): Plan => ({
    summary: '',
    size: { lines, files },
    level: 'High',
    decisions: [],
    dependencies: [],
  })

  it('inflects lines and files', () => {
    expect(planEstimate(plan(90, 4))).toBe('Szacunek: 90 linii, 4 pliki · prognoza High')
    expect(planEstimate(plan(1, 1))).toBe('Szacunek: 1 linia, 1 plik · prognoza High')
    expect(planEstimate(plan(22, 12))).toBe('Szacunek: 22 linie, 12 plików · prognoza High')
    expect(planEstimate(plan(13, 5))).toBe('Szacunek: 13 linii, 5 plików · prognoza High')
  })
})
