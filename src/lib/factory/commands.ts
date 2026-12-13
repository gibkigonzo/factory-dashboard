export type FactoryCommand = '/approve' | '/reject' | '/change' | '/split' | '/plan' | '/stop' | '/start' | '/release'

export interface CommandContext {
  place: 'issue' | 'pr' | 'project'
  labels: string[]
  hasOpenFactoryPr: boolean
  /** The task (issue) is open; closed tasks take no plan comments. */
  taskOpen: boolean
  lineStopped: boolean
  /** Text typed after the command. */
  text: string
}

/** `null` means the command does not exist in this place (hidden). */
export type CommandAvailability = { available: true } | { available: false; reason: string } | null

const ok: CommandAvailability = { available: true }
const no = (reason: string): CommandAvailability => ({ available: false, reason })

/** The plan waits for the owner: approval, queue, question or block. */
const PLAN_WAITING_LABELS = ['needs-approval', 'queued', 'blocked']

export function commandAvailability(command: FactoryCommand, ctx: CommandContext): CommandAvailability {
  switch (command) {
    case '/split':
      if (ctx.place !== 'issue') return null
      return ctx.hasOpenFactoryPr ? no('Za późno na podział: zadanie ma już PR') : ok
    case '/plan':
      if (ctx.place !== 'issue') return null
      if (ctx.hasOpenFactoryPr) return no('Zadanie ma już PR: uwagi wpisz w PR przez /change')
      if (!ctx.taskOpen) return no('Zadanie jest zamknięte')
      return PLAN_WAITING_LABELS.some((label) => ctx.labels.includes(label))
        ? ok
        : no('Taśma teraz nie czeka na Twoją uwagę do planu')
    case '/change':
      if (ctx.place !== 'pr') return null
      return ctx.text.trim() === '' ? no('Wpisz uwagi') : ok
    case '/approve':
      if (ctx.place === 'project') return null
      if (ctx.place === 'issue' && !ctx.labels.includes('needs-approval')) {
        return no('Zadanie nie czeka na Twoją zgodę.')
      }
      return ok
    case '/reject':
      return ctx.place === 'project' ? null : ok
    case '/stop':
      return ctx.lineStopped ? no('Taśma już stoi.') : ok
    case '/start':
      return ok
    case '/release':
      return ctx.place === 'project' ? ok : null
  }
}

/** Whether the app may offer the command as a button: the typed text is not known yet, so a non-empty one is assumed. */
/** The parts of a task the issue command context needs (structural, so `lib/factory` does not import `lib/github`). */
export interface IssueCommandTask {
  labels: string[]
  open: boolean
  pr: { open: boolean } | null
}

/** Command context for the task's issue, shared by all task screen cards. */
export function issueCommandContext(task: IssueCommandTask): Omit<CommandContext, 'text'> {
  return {
    place: 'issue',
    labels: task.labels,
    hasOpenFactoryPr: task.pr?.open === true,
    taskOpen: task.open,
    lineStopped: false,
  }
}

export function canOfferCommand(command: FactoryCommand, ctx: Omit<CommandContext, 'text'>): boolean {
  return commandAvailability(command, { ...ctx, text: command === '/reject' ? '' : 'x' })?.available === true
}

/**
 * „Wznów zadanie” adds the `ready` label back: offered for an open blocked task
 * that is not waiting for an answer (`question`) and was not rejected.
 */
export function canResumeTask(labels: string[], taskOpen: boolean): boolean {
  return taskOpen && labels.includes('blocked') && !labels.includes('question') && !labels.includes('rejected')
}

export type ReleaseKind = 'patch' | 'minor' | 'major'

export function releaseKind(arg?: string): ReleaseKind {
  const value = arg?.trim().toLowerCase()
  return value === 'minor' || value === 'major' ? value : 'patch'
}
