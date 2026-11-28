import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import { useMitreHeatmap } from '../hooks/useMitre'
import { useUIStore } from '../store/ui'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

const TACTICS: { key: string; label: string }[] = [
  { key: 'reconnaissance', label: 'Recon' },
  { key: 'resource-development', label: 'Resource Dev' },
  { key: 'initial-access', label: 'Initial Access' },
  { key: 'execution', label: 'Execution' },
  { key: 'persistence', label: 'Persistence' },
  { key: 'privilege-escalation', label: 'Priv. Escalation' },
  { key: 'defense-evasion', label: 'Defense Evasion' },
  { key: 'credential-access', label: 'Cred. Access' },
  { key: 'discovery', label: 'Discovery' },
  { key: 'lateral-movement', label: 'Lateral Movement' },
  { key: 'collection', label: 'Collection' },
  { key: 'command-and-control', label: 'C2' },
  { key: 'exfiltration', label: 'Exfiltration' },
  { key: 'impact', label: 'Impact' },
]

function getCellColor(count: number): string {
  if (count === 0) return 'bg-gray-800 text-gray-600 border-gray-700'
  if (count <= 5) return 'bg-blue-900 text-blue-300 border-blue-700'
  if (count <= 20) return 'bg-orange-900 text-orange-300 border-orange-700'
  return 'bg-red-900 text-red-300 border-red-700 animate-pulse'
}

export default function MitreHeatmapPage() {
  const navigate = useNavigate()
  const { selectedTimeRange, setTimeRange } = useUIStore()
  const { data: cells, isLoading } = useMitreHeatmap(selectedTimeRange)

  const cellsByTactic = cells?.reduce<Record<string, typeof cells>>((acc, c) => {
    if (!acc[c.tactic]) acc[c.tactic] = []
    acc[c.tactic].push(c)
    return acc
  }, {}) ?? {}

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">MITRE ATT&CK Heatmap</h1>
          <p className="text-sm text-siem-muted mt-0.5">Technique coverage based on detected alerts</p>
        </div>
        <div className="flex items-center gap-2">
          {(['1h', '6h', '24h', '7d', '30d'] as const).map(r => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                selectedTimeRange === r
                  ? 'bg-siem-accent text-white'
                  : 'bg-siem-surface border border-siem-border text-siem-muted hover:text-white'
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs">
        <span className="text-siem-muted">Alert count:</span>
        {[
          { label: '0', cls: 'bg-gray-800 border-gray-700' },
          { label: '1–5', cls: 'bg-blue-900 border-blue-700' },
          { label: '6–20', cls: 'bg-orange-900 border-orange-700' },
          { label: '>20', cls: 'bg-red-900 border-red-700' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1.5">
            <div className={clsx('w-4 h-4 rounded border', item.cls)} />
            <span className="text-siem-muted">{item.label}</span>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="inline-flex gap-2 min-w-max pb-4">
            {TACTICS.map(tactic => {
              const tacticCells = cellsByTactic[tactic.key] ?? []
              return (
                <div key={tactic.key} className="flex flex-col gap-1" style={{ minWidth: 110 }}>
                  <div className="text-center">
                    <span className="text-xs font-semibold text-siem-muted uppercase tracking-wide leading-tight block px-1">
                      {tactic.label}
                    </span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {tacticCells.length > 0 ? tacticCells.map(cell => (
                      <div
                        key={cell.technique_id}
                        onClick={() => navigate(`/alerts?technique=${cell.technique_id}`)}
                        className={clsx(
                          'border rounded px-2 py-1.5 cursor-pointer hover:opacity-80 transition-opacity',
                          getCellColor(cell.count)
                        )}
                      >
                        <div className="font-mono text-xs font-bold">{cell.technique_id}</div>
                        <div className="text-xs truncate opacity-80 mt-0.5" title={cell.technique_name}>
                          {cell.technique_name}
                        </div>
                        {cell.count > 0 && (
                          <div className="text-xs font-bold mt-1">{cell.count}</div>
                        )}
                      </div>
                    )) : (
                      <div className="border border-gray-700 rounded px-2 py-3 bg-gray-800/30 text-center">
                        <span className="text-xs text-gray-600">—</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
