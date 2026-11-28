import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '../lib/api'
import type { Alert, AlertStats, PaginatedResponse } from '../types'

interface AlertFilters {
  page?: number
  size?: number
  severity?: string[]
  status?: string
  search?: string
  time_range?: string
  rule_id?: string
  asset_id?: string
  technique?: string
}

function normalizeAlert(a: Alert & Record<string, any>): Alert {
  return {
    ...a,
    timestamp: a.timestamp || a.created_at || new Date().toISOString(),
    title: a.title || a.rule_title || 'Security Alert',
    raw_event: a.raw_event || a.source_event || {},
    enriched_data: a.enriched_data || a.enrichment || {},
    rule: a.rule || (a.rule_title ? { id: a.rule_id, title: a.rule_title } as any : undefined),
    asset: a.asset || (a.asset_name ? { id: a.asset_id, name: a.asset_name } as any : undefined),
  }
}

export function useAlerts(filters: AlertFilters = {}) {
  return useQuery({
    queryKey: ['alerts', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.page) params.set('page', String(filters.page))
      if (filters.size) params.set('size', String(Math.min(filters.size, 100)))
      if (filters.severity?.length) params.set('severity', filters.severity[0])
      if (filters.status) params.set('status', filters.status)
      if (filters.rule_id) params.set('rule_id', filters.rule_id)
      if (filters.asset_id) params.set('asset_id', filters.asset_id)
      const { data } = await api.get<PaginatedResponse<Alert>>(`/alerts?${params}`)
      const items = (data?.items ?? []).map(normalizeAlert)
      const total = data?.total ?? items.length
      const size = data?.size ?? 25
      return {
        ...data,
        items,
        total,
        page: data?.page ?? 1,
        size,
        pages: Math.max(1, Math.ceil(total / size)),
      }
    },
  })
}

export function useAlert(id: string) {
  return useQuery({
    queryKey: ['alert', id],
    queryFn: async () => {
      const { data } = await api.get<Alert>(`/alerts/${id}`)
      return normalizeAlert(data)
    },
    enabled: !!id,
  })
}

export function useAlertStats(timeRange: string = '24h') {
  return useQuery({
    queryKey: ['alert-stats', timeRange],
    queryFn: async () => {
      const { data } = await api.get<AlertStats>('/alerts/stats/summary')
      return data
    },
  })
}

export function useUpdateAlertStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, assignee_id }: { id: string; status: string; assignee_id?: string }) => {
      const { data } = await api.patch<Alert>(`/alerts/${id}`, { status, assignee_id })
      return data
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['alert', id] })
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['alert-stats'] })
      toast.success('Alert updated')
    },
    onError: () => toast.error('Failed to update alert'),
  })
}

export function useBulkUpdateAlerts() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ ids, status }: { ids: string[]; status: string }) => {
      const { data } = await api.post('/alerts/bulk-update', { ids, status })
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['alert-stats'] })
      toast.success('Alerts updated')
    },
    onError: () => toast.error('Failed to update alerts'),
  })
}

export function useAddComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ alertId, body }: { alertId: string; body: string }) => {
      const { data } = await api.post(`/alerts/${alertId}/comments`, { body })
      return data
    },
    onSuccess: (_, { alertId }) => {
      qc.invalidateQueries({ queryKey: ['alert', alertId] })
      toast.success('Comment added')
    },
    onError: () => toast.error('Failed to add comment'),
  })
}
