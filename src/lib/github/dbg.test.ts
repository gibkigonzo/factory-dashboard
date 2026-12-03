import { expect, it } from 'vitest'
import { projectResponses } from '../../mocks/fixtures'

// Pozostałość po debugowaniu: do usunięcia (agent nie mógł skasować pliku).
it('fixtures include the project list', () => {
  expect(Object.keys(projectResponses)).toContain('/user/repos')
})
