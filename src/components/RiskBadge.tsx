import { Badge } from '@/components/ui/badge'

/** Risk level badge: High is emphasized, every other level is secondary. */
export function RiskBadge({ level }: { level: string }) {
  return <Badge variant={level === 'High' ? 'default' : 'secondary'}>{level}</Badge>
}
