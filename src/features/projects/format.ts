import { plural } from '@/lib/plural'

/** "1 projekt", "3 projekty", "5 projektów", "0 projektów". */
export function projectsCount(count: number): string {
  return plural(count, 'projekt', 'projekty', 'projektów')
}
