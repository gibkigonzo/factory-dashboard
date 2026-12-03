import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { useFactoryProjects } from './useFactoryProjects'

/** Test helper: renders `useFactoryProjects` with a fresh QueryClient without retries. */
export function renderFactoryProjects() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useFactoryProjects(), { wrapper })
}
