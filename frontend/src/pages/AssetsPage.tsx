import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Server, Monitor, Cloud, Network, ChevronRight, X } from 'lucide-react'
import { clsx } from 'clsx'
import api from '../lib/api'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { EmptyState } from '../components/ui/EmptyState'
import { SeverityBadge } from '../components/ui/SeverityBadge'
import type { Asset, Alert } from '../types'

function AssetTypeIcon({ type }: { type: string }) {
  const cls = 'w-4 h-4'
  if (type === 'server') return <Server className={cls} />
  if (type === 'workstation') return <Monitor className={cls} />
  if (type === 'cloud') return <Cloud className={cls} />
  return <Network className={cls} />
}

function CriticalityStars({ value }: { value: number | string }) {
  const num = typeof value === 'number'
    ? value
    : value === 'critical' ? 5
    : value === 'high' ? 4
    : value === 'medium' ? 3
    : value === 'low' ? 2
    : 3
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <div
          key={i}
          className={clsx(
            'w-2 h-2 rounded-sm',
            i <= num ? 'bg-siem-warning' : 'bg-siem-border'
          )}
        />
      ))}
    </div>
  )
}

function AssetSlideOver({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const navigate = useNavigate()
  const { data: alerts, isLoading } = useQuery({
    queryKey: ['asset-alerts', asset.id],
    queryFn: async () => {
      const { data } = await api.get<{ items: Alert[] }>(`/alerts?asset_id=${asset.id}&size=10`)
      return data.items
    },
  })

  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="flex-1 bg-black/50" onClick={onClose} />
      <div className="w-96 bg-siem-surface border-l border-siem-border overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-siem-border">
          <div className="flex items-center gap-2">
            <AssetTypeIcon type={asset.type} />
            <h2 className="text-base font-semibold text-white">{asset.name}</h2>
          </div>
          <button onClick={onClose} className="text-siem-muted hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-siem-muted mb-1">Type</p>
              <p className="text-sm text-white capitalize">{asset.type}</p>
            </div>
            <div>
              <p className="text-xs text-siem-muted mb-1">Criticality</p>
              <CriticalityStars value={asset.criticality} />
            </div>
            {asset.hostname && (
              <div className="col-span-2">
                <p className="text-xs text-siem-muted mb-1">Hostname</p>
                <p className="text-sm text-white font-mono">{asset.hostname}</p>
              </div>
            )}
            {asset.ip_cidr?.length && (
              <div className="col-span-2">
                <p className="text-xs text-siem-muted mb-1">IP Addresses</p>
                <div className="space-y-0.5">
                  {asset.ip_cidr.map(ip => (
                    <p key={ip} className="text-sm font-mono text-white">{ip}</p>
                  ))}
                </div>
              </div>
            )}
          </div>

          {asset.labels && Object.keys(asset.labels).length > 0 && (
            <div>
              <p className="text-xs text-siem-muted mb-2">Labels</p>
              <div className="flex flex-wrap gap-1">
                {Object.entries(asset.labels).map(([k, v]) => (
                  <span key={k} className="badge bg-siem-bg text-siem-muted border border-siem-border">
                    {k}={v}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-siem-muted mb-3">Recent Alerts</p>
            {isLoading ? (
              <LoadingSpinner size="sm" className="py-4" />
            ) : !alerts?.length ? (
              <p className="text-sm text-siem-muted">No alerts for this asset</p>
            ) : (
              <div className="space-y-2">
                {alerts.map(alert => (
                  <div
                    key={alert.id}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-siem-border cursor-pointer transition-colors"
                    onClick={() => { onClose(); navigate(`/alerts/${alert.id}`) }}
                  >
                    <SeverityBadge severity={alert.severity} />
                    <span className="text-xs text-white truncate flex-1">{alert.title}</span>
                    <ChevronRight className="w-3 h-3 text-siem-muted shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AssetsPage() {
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)

  const { data: assetsData, isLoading } = useQuery({
    queryKey: ['assets'],
    queryFn: async () => {
      const { data } = await api.get<Asset[] | { items: Asset[]; total: number }>('/assets')
      const items = Array.isArray(data) ? data : (data?.items ?? [])
      return { items, total: items.length }
    },
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Assets</h1>
        <p className="text-sm text-siem-muted mt-0.5">{assetsData?.total ?? 0} registered assets</p>
      </div>

      {isLoading ? (
        <LoadingSpinner className="py-20 mx-auto" />
      ) : !assetsData?.items.length ? (
        <EmptyState
          icon={<Server className="w-12 h-12" />}
          title="No assets registered"
          description="Register your infrastructure to correlate alerts"
          className="py-20"
        />
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-siem-border">
                {['Asset', 'Type', 'IP / CIDR', 'Hostname', 'Criticality', 'Labels'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-siem-muted">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assetsData.items.map(asset => (
                <tr
                  key={asset.id}
                  className="border-b border-siem-border last:border-0 hover:bg-siem-border/50 cursor-pointer transition-colors"
                  onClick={() => setSelectedAsset(asset)}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-siem-muted"><AssetTypeIcon type={asset.type} /></span>
                      <span className="text-sm font-medium text-white">{asset.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-siem-muted capitalize">{asset.type}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-0.5">
                      {asset.ip_cidr?.slice(0, 2).map(ip => (
                        <p key={ip} className="text-xs font-mono text-siem-muted">{ip}</p>
                      ))}
                      {(asset.ip_cidr?.length ?? 0) > 2 && (
                        <p className="text-xs text-siem-muted">+{(asset.ip_cidr?.length ?? 0) - 2} more</p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-mono text-siem-muted">{asset.hostname ?? '—'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <CriticalityStars value={asset.criticality} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(asset.labels).slice(0, 3).map(([k, v]) => (
                        <span key={k} className="badge bg-siem-bg text-siem-muted border border-siem-border text-[10px]">
                          {k}={v}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedAsset && (
        <AssetSlideOver asset={selectedAsset} onClose={() => setSelectedAsset(null)} />
      )}
    </div>
  )
}
