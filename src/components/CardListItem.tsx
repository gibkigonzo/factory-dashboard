import type { ReactNode } from 'react'

/** Element listy w karcie: separator między wierszami, bez górnego odstępu pierwszego i dolnego ostatniego. */
export function CardListItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex flex-col gap-1 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0">
      {children}
    </li>
  )
}
