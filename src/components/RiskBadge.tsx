import { Badge } from '@/components/ui/badge'

const VARIANTS = { High: 'default', Medium: 'outline' } as const

/** Risk level badge: High is emphasized, Medium is outlined, every other level is secondary. */
export function RiskBadge({ level }: { level: string }) {
  return <Badge variant={level === 'High' || level === 'Medium' ? VARIANTS[level] : 'secondary'}>{level}</Badge>
}
