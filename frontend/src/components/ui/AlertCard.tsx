import { formatDistanceToNow } from 'date-fns'
import { useNavigate } from 'react-router-dom'
import { SeverityBadge } from './SeverityBadge'
import type { Alert } from '../../types'

interface Props {
  alert: Alert
}

export function AlertCard({ alert }: Props) {
  const navigate = useNavigate()

  return (
    <div
      className="flex items-start gap-3 p-3 rounded-lg hover:bg-siem-border cursor-pointer transition-colors"
      onClick={() => navigate(`/alerts/${alert.id}`)}
    >
      <SeverityBadge severity={alert.severity} className="mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{alert.title}</p>
        {alert.rule && (
          <p className="text-xs text-siem-muted truncate mt-0.5">{alert.rule.title}</p>
        )}
      </div>
      <span className="text-xs text-siem-muted shrink-0">
        {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
      </span>
    </div>
  )
}
