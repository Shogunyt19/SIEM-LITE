import {
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Bell, ShieldAlert, Activity, FileCode2, TrendingUp, TrendingDown } from 'lucide-react'
import { useAlertStats } from '../hooks/useAlerts'
import { useRules } from '../hooks/useRules'
import { useUIStore } from '../store/ui'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { SeverityBadge } from '../components/ui/SeverityBadge'
import { AlertCard } from '../components/ui/AlertCard'
import { useAlerts } from '../hooks/useAlerts'
import { formatDistanceToNow } from 'date-fns'

const SEVERITY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#3b82f6',
}

interface StatCardProps {
  label: string
  value: number
  icon: React.ReactNode
  trend?: number
  color?: string
}

function StatCard({ label, value, icon, trend, color = 'text-siem-accent' }: StatCardProps) {
  return (
    <div className="card flex items-start justify-between">
      <div>
        <p className="text-xs text-siem-muted mb-1">{label}</p>
        <p className="text-3xl font-bold text-white">{value.toLocaleString()}</p>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 mt-1 text-xs ${trend >= 0 ? 'text-red-400' : 'text-green-400'}`}>
            {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>{Math.abs(trend)}% from yesterday</span>
          </div>
        )}
      </div>
      <div className={`p-2.5 rounded-lg bg-siem-border ${color}`}>
        {icon}
      </div>
    </div>
  )
}

export default function OverviewPage() {
  const { selectedTimeRange } = useUIStore()
  const { data: stats, isLoading: statsLoading } = useAlertStats(selectedTimeRange)
  const { data: rules } = useRules({ size: 100, status: 'active' })
  const { data: recentAlerts } = useAlerts({ size: 5 })

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const severityData = stats
    ? Object.entries(stats.by_severity).map(([name, value]) => ({ name, value }))
    : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Security Overview</h1>
        <p className="text-sm text-siem-muted mt-0.5">Last {selectedTimeRange} · Real-time threat monitoring</p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Alerts"
          value={stats?.total ?? 0}
          icon={<Bell className="w-5 h-5" />}
          color="text-siem-accent"
        />
        <StatCard
          label="Critical Alerts"
          value={stats?.by_severity?.critical ?? 0}
          icon={<ShieldAlert className="w-5 h-5" />}
          color="text-red-400"
        />
        <StatCard
          label="Open Alerts"
          value={stats?.by_status?.open ?? 0}
          icon={<Activity className="w-5 h-5" />}
          color="text-yellow-400"
        />
        <StatCard
          label="Active Rules"
          value={rules?.total ?? 0}
          icon={<FileCode2 className="w-5 h-5" />}
          color="text-green-400"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Severity donut */}
        <div className="card">
          <h2 className="text-sm font-semibold text-white mb-4">Alerts by Severity</h2>
          {severityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {severityData.map((entry) => (
                    <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] ?? '#6b7280'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1f2937', borderRadius: 8 }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span className="text-xs capitalize text-siem-muted">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-siem-muted text-sm">No data</div>
          )}
        </div>

        {/* Alerts per day */}
        <div className="card xl:col-span-2">
          <h2 className="text-sm font-semibold text-white mb-4">Alerts Over Time</h2>
          {stats?.alerts_per_day?.length ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={stats.alerts_per_day} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickFormatter={(v: string) => v.slice(5)}
                />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip
                  contentStyle={{ background: '#111827', border: '1px solid #1f2937', borderRadius: 8 }}
                  itemStyle={{ color: '#fff' }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#3b82f6' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-siem-muted text-sm">No data</div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Top Rules */}
        <div className="card">
          <h2 className="text-sm font-semibold text-white mb-4">Top Triggered Rules</h2>
          {stats?.top_rules?.length ? (
            <div className="space-y-2">
              {stats.top_rules.slice(0, 8).map((rule) => (
                <div key={rule.rule_id} className="flex items-center justify-between gap-2 py-1.5 border-b border-siem-border last:border-0">
                  <span className="text-sm text-white truncate flex-1">{rule.title}</span>
                  <span className="text-xs font-mono text-siem-accent shrink-0">{rule.count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-siem-muted text-sm">No rules triggered</p>
          )}
        </div>

        {/* Recent Alerts */}
        <div className="card">
          <h2 className="text-sm font-semibold text-white mb-4">Recent Alerts</h2>
          {recentAlerts?.items?.length ? (
            <div className="space-y-1">
              {recentAlerts.items.map(alert => (
                <AlertCard key={alert.id} alert={alert} />
              ))}
            </div>
          ) : (
            <p className="text-siem-muted text-sm">No recent alerts</p>
          )}
        </div>
      </div>
    </div>
  )
}
