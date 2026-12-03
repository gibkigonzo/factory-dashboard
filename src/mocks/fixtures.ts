import projects from '../../e2e/fixtures/projects.json'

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

/** GitHub answers for the project list, by request path; a path that is missing answers 404 in the mock. */
export const projectResponses: Record<string, unknown> = Object.fromEntries(
  Object.entries(projects as Record<string, unknown>).map(([path, value]) => [path, resolve(value)]),
)
