const plurals = new Intl.PluralRules('pl')

/** Polish count with the matching form, e.g. "1 plik", "3 pliki", "5 plików". */
export function plural(count: number, one: string, few: string, many: string): string {
  const category = plurals.select(count)
  return `${count} ${category === 'one' ? one : category === 'few' ? few : many}`
}
