export interface User {
  id: string
  email: string
  role: 'admin' | 'analyst' | 'viewer'
  created_at: string
}

export interface Alert {
  id: string
  rule_id: string
  asset_id?: string
  timestamp: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  title: string
  description?: string
  raw_event: Record<string, unknown>
  enriched_data: Record<string, unknown>
  status: 'open' | 'investigating' | 'resolved' | 'false_positive'
  assignee_id?: string
  created_at: string
  resolved_at?: string
  rule?: SigmaRule
  asset?: Asset
  comments?: Comment[]
}

export interface Comment {
  id: string
  alert_id: string
  user_id: string
  body: string
  created_at: string
}

export interface SigmaRule {
  id: string
  title: string
  description?: string
  sigma_yaml: string
  elastic_query?: string
  status: 'draft' | 'active' | 'deprecated'
  mitre_techniques: string[]
  logsource_category?: string
  false_positive_notes?: string
  created_at: string
  updated_at: string
}

export interface Asset {
  id: string
  name: string
  type: string
  ip_cidr?: string[]
  hostname?: string
  labels: Record<string, string>
  criticality: number
  created_at: string
}

export interface MitreTechnique {
  id: string
  name: string
  tactic: string
  description?: string
  platform: string[]
}

export interface HeatmapCell {
  technique_id: string
  technique_name: string
  tactic: string
  count: number
}

export interface AlertStats {
  total: number
  by_severity: Record<string, number>
  by_status: Record<string, number>
  alerts_per_day: Array<{ date: string; count: number }>
  top_rules: Array<{ rule_id: string; title: string; count: number }>
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  size: number
  pages: number
}
