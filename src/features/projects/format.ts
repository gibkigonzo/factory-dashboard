const plurals = new Intl.PluralRules('pl')

/** "1 projekt", "3 projekty", "5 projektów", "0 projektów". */
export function projectsCount(count: number): string {
  const category = plurals.select(count)
  const word = category === 'one' ? 'projekt' : category === 'few' ? 'projekty' : 'projektów'
  return `${count} ${word}`
}
