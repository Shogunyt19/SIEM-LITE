import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts'
import { clsx } from 'clsx'
import { useAlerts } from '../hooks/useAlerts'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { EmptyState } from '../components/ui/EmptyState'
import { Clock } from 'lucide-react'
import type { Alert } from '../types'

type TimeRange = '1h' | '6h' | '24h' | '7d'
type GroupBy = 'asset' | 'rule'

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#3b82f6',
}

const timeRanges: { label: string; value: TimeRange }[] = [
  { label: 'Last 1h', value: '1h' },
  { label: 'Last 6h', value: '6h' },
  { label: 'Last 24h', value: '24h' },
  { label: 'Last 7d', value: '7d' },
]

interface TooltipPayload {
  payload?: Alert & { x: number; y: number; label: string }
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  if (!d) return null
  return (
    <div className="bg-siem-surface border border-siem-border rounded-lg p-3 text-xs max-w-xs">
      <p className="font-semibold text-white mb-1 truncate">{d.title}</p>
      <p className="text-siem-muted">{new Date(d.timestamp).toLocaleString()}</p>
      <p className="text-siem-muted capitalize">Severity: <span className="text-white">{d.severity}</span></p>
      <p className="text-siem-muted">Group: <span className="text-white">{d.label}</span></p>
    </div>
  )
}

export default function TimelinePage() {
  const [timeRange, setTimeRange] = useState<TimeRange>('24h')
  const [groupBy, setGroupBy] = useState<GroupBy>('rule')
  const navigate = useNavigate()

  const { data, isLoading } = useAlerts({ size: 200, time_range: timeRange })

  const alerts = data?.items ?? []

  // Build y-axis labels from group
  const groupLabels = [...new Set(alerts.map(a =>
    groupBy === 'asset' ? (a.asset?.name ?? 'Unknown Asset') : (a.rule?.title ?? 'Unknown Rule')
  ))]

  const chartData = alerts.map(a => ({
    ...a,
    x: new Date(a.timestamp).getTime(),
    y: groupLabels.indexOf(
      groupBy === 'asset' ? (a.asset?.name ?? 'Unknown Asset') : (a.rule?.title ?? 'Unknown Rule')
    ),
    label: groupBy === 'asset' ? (a.asset?.name ?? 'Unknown Asset') : (a.rule?.title ?? 'Unknown Rule'),
  }))

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Alert Timeline</h1>
          <p className="text-sm text-siem-muted mt-0.5">{alerts.length} alerts in view</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-1">
            {timeRanges.map(r => (
              <button
                key={r.value}
                onClick={() => setTimeRange(r.value)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  timeRange === r.value
                    ? 'bg-siem-accent text-white'
                    : 'bg-siem-surface border border-siem-border text-siem-muted hover:text-white'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 bg-siem-surface border border-siem-border rounded-lg p-1">
            {(['asset', 'rule'] as const).map(g => (
              <button
                key={g}
                onClick={() => setGroupBy(g)}
                className={clsx(
                  'px-3 py-1 rounded text-xs font-medium capitalize transition-colors',
                  groupBy === g ? 'bg-siem-accent text-white' : 'text-siem-muted hover:text-white'
                )}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs">
        <span className="text-siem-muted">Severity:</span>
        {Object.entries(SEVERITY_COLORS).map(([sev, color]) => (
          <div key={sev} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ background: color }} />
            <span className="text-siem-muted capitalize">{sev}</span>
          </div>
        ))}
      </div>

      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="py-20"><LoadingSpinner className="mx-auto" /></div>
        ) : !alerts.length ? (
          <EmptyState
            icon={<Clock className="w-12 h-12" />}
            title="No alerts in this time range"
            description="Try expanding the time window"
            className="py-20"
          />
        ) : (
          <div className="p-4">
            <ResponsiveContainer width="100%" height={Math.max(300, groupLabels.length * 48)}>
              <ScatterChart margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="x"
                  type="number"
                  domain={['auto', 'auto']}
                  scale="time"
                  tickFormatter={(v: number) => new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  tick={{ fontSize: 10, fill: '#6b7280' }}
                />
                <YAxis
                  dataKey="y"
                  type="number"
                  domain={[-0.5, groupLabels.length - 0.5]}
                  ticks={groupLabels.map((_, i) => i)}
                  tickFormatter={(v: number) => groupLabels[v]?.slice(0, 20) ?? ''}
                  tick={{ fontSize: 10, fill: '#6b7280' }}
                  width={160}
                />
                <Tooltip content={<CustomTooltip />} />
                <Scatter
                  data={chartData}
                  onClick={(data: Alert & { x: number; y: number; label: string }) => navigate(`/alerts/${data.id}`)}
                  cursor="pointer"
                >
                  {chartData.map(entry => (
                    <Cell
                      key={entry.id}
                      fill={SEVERITY_COLORS[entry.severity] ?? '#6b7280'}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
