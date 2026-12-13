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

const full = (extra: object = {}) => ({
  summary: 'z plan-data',
  size: { lines: 40, files: 3 },
  expected_level: 'Medium',
  decisions: [{ choice: 'x', reason: 'y', rejected: ['z'] }],
  dependencies: [],
  ...extra,
})
const jsonBlock =
  '```json\n' +
  JSON.stringify({ summary: 'z json', size: { lines: 1, files: 1 }, expected_level: 'Low', decisions: [] }) +
  '\n```'
const newFormat = (planData: object, withJson = false) =>
  `<!-- factory:plan -->\n<!-- factory:plan-data ${JSON.stringify(planData)} -->\n${withJson ? jsonBlock : ''}`

describe('parsePlan', () => {
  it('reads summary, estimate, level and decisions from plan-data', () => {
    const plan = parsePlan([comment(1, newFormat(full()))])
    expect(plan?.summary).toBe('z plan-data')
    expect(plan?.decisions).toEqual([{ choice: 'x', reason: 'y', rejected: ['z'] }])
    expect(plan && planEstimate(plan)).toBe('Szacunek: 40 linii, 3 pliki · prognoza Medium')
    expect(parsePlan([comment(1, newFormat(full({ decisions: [] })))])?.decisions).toEqual([])
  })

  it('prefers plan-data over the json block', () => {
    const plan = parsePlan([comment(1, newFormat(full(), true))])
    expect(plan).toMatchObject({ summary: 'z plan-data', size: { lines: 40, files: 3 }, level: 'Medium' })
  })

  it('takes the newest trusted plan comment in the new format', () => {
    const plan = parsePlan([
      comment(1, newFormat(full({ summary: 'stary' }))),
      comment(2, newFormat(full({ summary: 'nowy' }))),
      comment(3, newFormat(full({ summary: 'obcy' })), 'ktos'),
    ])
    expect(plan?.summary).toBe('nowy')
  })

  it('falls back to the json block when plan-data lacks plan fields', () => {
    const deps = [{ name: 'zod', version: '3' }]
    const only = parsePlan([comment(1, newFormat({ dependencies: deps }, true))])
    expect(only).toMatchObject({ summary: 'z json', size: { lines: 1, files: 1 }, level: 'Low' })
    expect(only?.dependencies).toEqual([{ name: 'zod', version: '3', ecosystem: 'npm' }])
    const partial: Record<string, unknown> = full()
    delete partial.size
    expect(parsePlan([comment(1, newFormat(partial, true))])?.summary).toBe('z json')
    expect(parsePlan([comment(1, `<!-- factory:plan -->\n${jsonBlock}`)])).toMatchObject({
      summary: 'z json',
      dependencies: [],
    })
  })

  it('treats a plan comment without both blocks as no plan', () => {
    expect(parsePlan([comment(1, '<!-- factory:plan -->')])).toBeNull()
    expect(parsePlan([comment(1, '<!-- factory:plan -->\n<!-- factory:plan-data {nie json -->')])).toBeNull()
    expect(parsePlan([comment(1, newFormat({ dependencies: [] }) + '```json\n{nie\n```')])).toBeNull()
  })

  it('reads new-format dependencies with the npm ecosystem as default', () => {
    const dependencies = [
      { name: 'zod', version: '3.0.0' },
      { name: 'serde', version: '1.0.0', ecosystem: 'cargo' },
    ]
    expect(parsePlan([comment(1, newFormat(full({ dependencies })))])?.dependencies).toEqual([
      { name: 'zod', version: '3.0.0', ecosystem: 'npm' },
      { name: 'serde', version: '1.0.0', ecosystem: 'cargo' },
    ])
  })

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
