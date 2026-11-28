import { clsx } from 'clsx'

type Status = 'open' | 'investigating' | 'resolved' | 'false_positive'

const colors: Record<Status, string> = {
  open: 'bg-red-900 text-red-300 border border-red-700',
  investigating: 'bg-yellow-900 text-yellow-300 border border-yellow-700',
  resolved: 'bg-green-900 text-green-300 border border-green-700',
  false_positive: 'bg-gray-800 text-gray-400 border border-gray-600',
}

const labels: Record<Status, string> = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved',
  false_positive: 'False Positive',
}

interface Props {
  status: Status
  className?: string
}

export function StatusBadge({ status, className }: Props) {
  return (
    <span className={clsx('badge', colors[status], className)}>
      {labels[status]}
    </span>
  )
}
