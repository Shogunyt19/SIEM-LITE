import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '../lib/api'
import type { SigmaRule, PaginatedResponse } from '../types'

interface RuleFilters {
  page?: number
  size?: number
  status?: string
  search?: string
}

function normalizeRule(r: SigmaRule & { tags?: string }): SigmaRule {
  const mitre = Array.isArray(r.mitre_techniques)
    ? r.mitre_techniques
    : typeof r.tags === 'string' && r.tags
      ? r.tags.split(',').map(t => t.trim()).filter(Boolean)
      : []
  return { ...r, mitre_techniques: mitre }
}

export function useRules(filters: RuleFilters = {}) {
  return useQuery({
    queryKey: ['rules', filters],
    queryFn: async () => {
      const { data } = await api.get<SigmaRule[] | PaginatedResponse<SigmaRule>>('/rules')
      const rawList = Array.isArray(data) ? data : (data?.items ?? [])
      let items = rawList.map(normalizeRule)
      if (filters.status) {
        items = items.filter(r => r.status === filters.status)
      }
      if (filters.search) {
        const q = filters.search.toLowerCase()
        items = items.filter(r => r.title.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q))
      }
      return {
        items,
        total: items.length,
        page: 1,
        size: items.length || 50,
        pages: 1,
      } satisfies PaginatedResponse<SigmaRule>
    },
  })
}

export function useRule(id: string) {
  return useQuery({
    queryKey: ['rule', id],
    queryFn: async () => {
      const { data } = await api.get<SigmaRule>(`/rules/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<SigmaRule>) => {
      const { data } = await api.post<SigmaRule>('/rules', payload)
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rules'] })
      toast.success('Rule created')
    },
    onError: () => toast.error('Failed to create rule'),
  })
}

export function useUpdateRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<SigmaRule> & { id: string }) => {
      const { data } = await api.patch<SigmaRule>(`/rules/${id}`, payload)
      return data
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['rules'] })
      qc.invalidateQueries({ queryKey: ['rule', data.id] })
      toast.success('Rule updated')
    },
    onError: () => toast.error('Failed to update rule'),
  })
}

export function useDeleteRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/rules/${id}`)
      return id
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rules'] })
      toast.success('Rule deleted')
    },
    onError: () => toast.error('Failed to delete rule'),
  })
}

export function useCompileRule() {
  return useMutation({
    mutationFn: async (sigma_yaml: string) => {
      const { data } = await api.post<{ elastic_query: string; errors: string[] }>('/rules/compile', { sigma_yaml })
      return data
    },
    onError: () => toast.error('Compilation failed'),
  })
}

export function useTestRule() {
  return useMutation({
    mutationFn: async ({ id, sample_logs }: { id: string; sample_logs: Record<string, unknown>[] }) => {
      const { data } = await api.post<{ matches: number; matched_logs: Record<string, unknown>[] }>(`/rules/${id}/test`, { sample_logs })
      return data
    },
    onError: () => toast.error('Test failed'),
  })
}
