import { TRUSTED_AUTHORS, extractBlocks, isRecord } from './blocks'
import type { PrComment } from './verdicts'

export interface QuestionOption {
  letter: string
  name: string
  description: string
}

export interface Question {
  text: string
  options: QuestionOption[]
  /** Index into `options` of the recommended option; `null` when the block gives none or it is out of range. */
  recommended: number | null
}

export interface TaskQuestion {
  stage: string
  command: string
  questions: Question[]
}

export interface TaskBlock {
  stage: string
  reason: string
}

/** What the task waits for: a question to the owner (labels `blocked` and `question`) or a block (`blocked` only). */
export type TaskAttention =
  { kind: 'question'; question: TaskQuestion | null } | { kind: 'blocked'; block: TaskBlock | null }

const NO_REF = { repo: '', number: 0 }
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

/** Splits an option at the first `: ` or ` — ` into a name and a description. */
export function splitOption(text: string, index: number): QuestionOption {
  const letter = LETTERS[index] ?? String(index + 1)
  const match = /^(.+?)(?::| —)\s+([\s\S]+)$/.exec(text.trim())
  if (!match) return { letter, name: text.trim(), description: '' }
  return { letter, name: (match[1] ?? '').trim(), description: (match[2] ?? '').trim() }
}

function parseQuestion(value: unknown): Question | null {
  if (!isRecord(value)) return null
  const text = str(value.question)
  if (text === null || !Array.isArray(value.options)) return null
  const options = value.options
    .filter((option): option is string => typeof option === 'string')
    .map((option, index) => splitOption(option, index))
  const { recommended } = value
  const index = typeof recommended === 'number' ? recommended - 1 : -1
  return { text, options, recommended: Number.isInteger(index) && index >= 0 && index < options.length ? index : null }
}

function parseQuestionBlock(value: unknown): TaskQuestion | null {
  if (!isRecord(value) || !Array.isArray(value.questions)) return null
  const stage = str(value.stage)
  if (stage === null) return null
  const questions = value.questions.map(parseQuestion).filter((q): q is Question => q !== null)
  if (questions.length === 0) return null
  return { stage, command: str(value.command) ?? '', questions }
}

function parseBlockedBlock(value: unknown): TaskBlock | null {
  if (!isRecord(value)) return null
  const stage = str(value.stage)
  const reason = str(value.reason)
  return stage === null || reason === null ? null : { stage, reason }
}

function newest<T>(comments: PrComment[], name: string, parse: (value: unknown) => T | null): T | null {
  const trusted = comments.filter((c) => TRUSTED_AUTHORS.includes(c.user.login)).sort((a, b) => b.id - a.id)
  for (const comment of trusted) {
    for (const value of extractBlocks(comment.body, name, NO_REF).value.reverse()) {
      const parsed = parse(value)
      if (parsed !== null) return parsed
    }
  }
  return null
}

/** Attention state from labels, with the block read from the newest trusted comment; `null` for a task that is not blocked. */
export function taskAttention(labels: string[], comments: PrComment[]): TaskAttention | null {
  if (!labels.includes('blocked')) return null
  if (labels.includes('question')) {
    return { kind: 'question', question: newest(comments, 'question', parseQuestionBlock) }
  }
  return { kind: 'blocked', block: newest(comments, 'blocked-reason', parseBlockedBlock) }
}
