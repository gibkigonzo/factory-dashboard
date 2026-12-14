function toBase64(text: string): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

/** A fixture entry `{ "$file": "<text>" }` becomes a GitHub contents response with base64 content. */
function resolve(value: unknown): unknown {
  if (typeof value === 'object' && value !== null && '$file' in value) {
    return { type: 'file', encoding: 'base64', content: toBase64(String((value as { $file: unknown }).$file)) }
  }
  return value
}

/** Merges fixture files (name → `path → response`) into one map; a path in two files is an error. */
export function mergeFixtures(files: Record<string, Record<string, unknown>>): Record<string, unknown> {
  const merged: Record<string, unknown> = {}
  const owners = new Map<string, string>()
  for (const [file, entries] of Object.entries(files)) {
    for (const [path, value] of Object.entries(entries)) {
      const owner = owners.get(path)
      if (owner !== undefined) throw new Error(`Fixture path ${path} is defined in both ${owner} and ${file}`)
      owners.set(path, file)
      merged[path] = resolve(value)
    }
  }
  return merged
}

const files = import.meta.glob<Record<string, unknown>>('../../e2e/fixtures/github/**/*.json', {
  eager: true,
  import: 'default',
})

/** GitHub answers by request path, from every file in e2e/fixtures/github/; a missing path answers 404 in the mock. */
export const projectResponses: Record<string, unknown> = mergeFixtures(files)
