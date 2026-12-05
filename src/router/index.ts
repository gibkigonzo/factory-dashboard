import type { RouteObject } from 'react-router'
import { createBrowserRouter } from 'react-router'
import { requireAuth } from '@/features/auth/requireAuth'

// Ekrany za logowaniem: loader przekierowuje na /login, gdy właściciel nie jest zalogowany.
const protectedScreens: RouteObject[] = [
  { index: true, lazy: async () => ({ Component: (await import('@/features/projects/ProjectsPage')).ProjectsPage }) },
  {
    path: 'projects/:owner/:repo',
    lazy: async () => ({ Component: (await import('@/features/board/BoardPage')).BoardPage }),
  },
  {
    path: 'projects/:owner/:repo/tasks/:number',
    lazy: async () => ({ Component: (await import('@/features/task/TaskPage')).TaskPage }),
  },
]

const screens: RouteObject[] = [
  { path: 'login', lazy: async () => ({ Component: (await import('@/features/auth/LoginPage')).LoginPage }) },
  {
    loader: requireAuth,
    lazy: async () => ({ Component: (await import('@/components/AppShell')).AppShell }),
    children: protectedScreens,
  },
]

// Strona wzorców wspólnych elementów tylko w buildzie deweloperskim (e2e i zrzuty działają na serwerze Vite).
if (import.meta.env.DEV) {
  screens.push({
    path: 'patterns',
    lazy: async () => ({ Component: (await import('@/features/patterns/PatternsPage')).PatternsPage }),
  })
}

// Ekrany ładują się leniwie; do czasu załadowania pierwszego nic nie rysujemy.
export const router = createBrowserRouter([{ path: '/', HydrateFallback: () => null, children: screens }])
