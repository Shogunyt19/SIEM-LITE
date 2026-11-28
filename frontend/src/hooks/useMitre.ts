import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import type { HeatmapCell, MitreTechnique } from '../types'

export function useMitreHeatmap(timeRange: string = '24h') {
  return useQuery({
    queryKey: ['mitre-heatmap', timeRange],
    queryFn: async () => {
      const { data } = await api.get<{ cells: Array<HeatmapCell & { alert_count?: number }> } | HeatmapCell[]>(`/mitre/heatmap`)
      const rawCells = Array.isArray(data) ? data : (data?.cells ?? [])
      return rawCells.map(c => ({
        ...c,
        count: c.count ?? c.alert_count ?? 0,
      }))
    },
  })
}

export function useMitreTechniques(tactic?: string) {
  return useQuery({
    queryKey: ['mitre-techniques', tactic],
    queryFn: async () => {
      const params = tactic ? `?tactic=${tactic}` : ''
      const { data } = await api.get<MitreTechnique[]>(`/mitre/techniques${params}`)
      return data
    },
  })
}

export function useMitreTechnique(id: string) {
  return useQuery({
    queryKey: ['mitre-technique', id],
    queryFn: async () => {
      const { data } = await api.get<MitreTechnique>(`/mitre/techniques/${id}`)
      return data
    },
    enabled: !!id,
  })
}
