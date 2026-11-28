import { clsx } from 'clsx'

type Severity = 'low' | 'medium' | 'high' | 'critical'

const colors: Record<Severity, string> = {
  critical: 'bg-red-900 text-red-300 border border-red-700',
  high: 'bg-orange-900 text-orange-300 border border-orange-700',
  medium: 'bg-yellow-900 text-yellow-300 border border-yellow-700',
  low: 'bg-blue-900 text-blue-300 border border-blue-700',
}

interface Props {
  severity: Severity
  className?: string
}

export function SeverityBadge({ severity, className }: Props) {
  return (
    <span className={clsx('badge uppercase tracking-wide', colors[severity], className)}>
      {severity}
    </span>
  )
}
