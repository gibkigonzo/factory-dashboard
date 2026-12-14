import { describe, expect, it } from 'vitest'
import { canResumeTask, commandAvailability, issueCommandContext, releaseKind, type CommandContext } from './commands'

const ctx = (extra: Partial<CommandContext> = {}): CommandContext => ({
  place: 'issue',
  labels: [],
  hasOpenFactoryPr: false,
  taskOpen: true,
  lineStopped: false,
  text: '',
  ...extra,
})

describe('canResumeTask', () => {
  it('is true only for an open task with blocked and without question or rejected', () => {
    expect(canResumeTask(['blocked'], true)).toBe(true)
    expect(canResumeTask(['blocked', 'question'], true)).toBe(false)
    expect(canResumeTask(['blocked', 'rejected'], true)).toBe(false)
    expect(canResumeTask(['blocked'], false)).toBe(false)
    expect(canResumeTask(['ready'], true)).toBe(false)
  })
})

describe('commands', () => {
  it('split and change availability', () => {
    expect(commandAvailability('/split', ctx({ hasOpenFactoryPr: true }))).toEqual({
      available: false,
      reason: 'Za późno na podział: zadanie ma już PR',
    })
    expect(commandAvailability('/split', ctx({ labels: ['idea'] }))).toEqual({ available: true })
    expect(commandAvailability('/change', ctx())).toBeNull()
    expect(commandAvailability('/change', ctx({ place: 'pr' }))).toEqual({ available: false, reason: 'Wpisz uwagi' })
    expect(commandAvailability('/change', ctx({ place: 'pr', text: 'popraw' }))).toEqual({ available: true })
  })

  it('approve requires needs-approval and release defaults to patch', () => {
    expect(commandAvailability('/approve', ctx())).toMatchObject({ available: false })
    expect(commandAvailability('/approve', ctx({ labels: ['needs-approval'] }))).toEqual({ available: true })
    expect(releaseKind()).toBe('patch')
    expect(releaseKind('minor')).toBe('minor')
    expect(releaseKind('major')).toBe('major')
    expect(commandAvailability('/release', ctx({ place: 'project' }))).toEqual({ available: true })
  })

  it('approve, reject, split and release depend on the place', () => {
    expect(commandAvailability('/approve', ctx({ place: 'pr' }))).toEqual({ available: true })
    expect(commandAvailability('/approve', ctx({ place: 'project' }))).toBeNull()
    expect(commandAvailability('/reject', ctx())).toEqual({ available: true })
    expect(commandAvailability('/reject', ctx({ place: 'pr' }))).toEqual({ available: true })
    expect(commandAvailability('/reject', ctx({ place: 'project' }))).toBeNull()
    expect(commandAvailability('/split', ctx({ place: 'pr' }))).toBeNull()
    expect(commandAvailability('/split', ctx({ place: 'project' }))).toBeNull()
    expect(commandAvailability('/release', ctx())).toBeNull()
    expect(commandAvailability('/release', ctx({ place: 'pr' }))).toBeNull()
  })

  it.each([
    [{ labels: ['needs-approval'] }, { available: true }],
    [{ labels: ['queued'] }, { available: true }],
    [{ labels: ['blocked', 'question'] }, { available: true }],
    [{ labels: ['blocked'] }, { available: true }],
    [{ labels: ['ready'] }, { available: false, reason: 'Taśma teraz nie czeka na Twoją uwagę do planu' }],
    [{ labels: ['planned'] }, { available: false, reason: 'Taśma teraz nie czeka na Twoją uwagę do planu' }],
    [{ labels: ['idea'] }, { available: false, reason: 'Taśma teraz nie czeka na Twoją uwagę do planu' }],
    [
      { labels: ['queued'], hasOpenFactoryPr: true },
      { available: false, reason: 'Zadanie ma już PR: uwagi wpisz w PR przez /change' },
    ],
    [
      { labels: ['blocked'], taskOpen: false },
      { available: false, reason: 'Zadanie jest zamknięte' },
    ],
    [{ labels: ['queued'], place: 'pr' as const }, null],
    [{ labels: ['queued'], place: 'project' as const }, null],
  ])('plan is available only when the plan waits and the task has no PR %j', (extra, expected) => {
    expect(commandAvailability('/plan', ctx(extra))).toEqual(expected)
  })

  it('stop and start rules', () => {
    expect(commandAvailability('/stop', ctx())).toEqual({ available: true })
    expect(commandAvailability('/stop', ctx({ lineStopped: true }))).toMatchObject({ available: false })
    expect(commandAvailability('/start', ctx({ lineStopped: true }))).toEqual({ available: true })
    expect(commandAvailability('/start', ctx())).toEqual({ available: true })
  })
})

describe('issueCommandContext', () => {
  it('builds the issue context from labels, open state and PR', () => {
    expect(issueCommandContext({ labels: ['needs-approval'], open: true, pr: { open: true } })).toEqual({
      place: 'issue',
      labels: ['needs-approval'],
      hasOpenFactoryPr: true,
      taskOpen: true,
      lineStopped: false,
    })
  })

  it('treats a closed PR or no PR as no open factory PR', () => {
    expect(issueCommandContext({ labels: [], open: true, pr: null }).hasOpenFactoryPr).toBe(false)
    const closed = issueCommandContext({ labels: [], open: false, pr: { open: false } })
    expect(closed.hasOpenFactoryPr).toBe(false)
    expect(closed.taskOpen).toBe(false)
  })
})
