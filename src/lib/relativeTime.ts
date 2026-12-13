const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** Relative time in Polish, e.g. "przed chwilą", "12 min temu", "1 godz. temu", "2 dni temu". */
export function relativeTime(iso: string | number, now: number = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime())
  if (Number.isNaN(diff) || diff < MINUTE) return 'przed chwilą'
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} min temu`
  if (diff < DAY) return `${Math.floor(diff / HOUR)} godz. temu`
  const days = Math.floor(diff / DAY)
  return days === 1 ? '1 dzień temu' : `${days} dni temu`
}
