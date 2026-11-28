import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { formatDistanceToNow, format } from 'date-fns'
import { ArrowLeft, User, Send, ExternalLink, ChevronRight } from 'lucide-react'
import { JsonView, allExpanded, defaultStyles } from 'react-json-view-lite'
import 'react-json-view-lite/dist/index.css'
import { useAlert, useUpdateAlertStatus, useAddComment } from '../hooks/useAlerts'
import { useUsers } from '../hooks/useAuth'
import { SeverityBadge } from '../components/ui/SeverityBadge'
import { StatusBadge } from '../components/ui/StatusBadge'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

const STATUSES = ['open', 'investigating', 'resolved', 'false_positive'] as const

export default function AlertDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: alert, isLoading } = useAlert(id ?? '')
  const { data: users } = useUsers()
  const updateStatus = useUpdateAlertStatus()
  const addComment = useAddComment()
  const [commentBody, setCommentBody] = useState('')

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>
  }

  if (!alert) {
    return (
      <div className="text-center py-20">
        <p className="text-siem-muted">Alert not found</p>
        <button onClick={() => navigate('/alerts')} className="btn-primary mt-4">Back to Alerts</button>
      </div>
    )
  }

  const handleStatusChange = (status: string) => {
    updateStatus.mutate({ id: alert.id, status })
  }

  const handleAssigneeChange = (assignee_id: string) => {
    updateStatus.mutate({ id: alert.id, status: alert.status, assignee_id })
  }

  const handleAddComment = () => {
    if (!commentBody.trim()) return
    addComment.mutate({ alertId: alert.id, body: commentBody }, {
      onSuccess: () => setCommentBody('')
    })
  }

  const jsonStyles = {
    ...defaultStyles,
    container: 'bg-siem-bg rounded-lg p-3 font-mono text-xs overflow-auto max-h-80',
    stringValue: 'text-green-300',
    numberValue: 'text-blue-300',
    booleanValue: 'text-yellow-300',
    nullValue: 'text-siem-muted',
    label: 'text-siem-muted',
    punctuation: 'text-siem-muted',
  }

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/alerts')}
          className="flex items-center gap-1 text-sm text-siem-muted hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Alerts
        </button>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <SeverityBadge severity={alert.severity} />
              <StatusBadge status={alert.status} />
            </div>
            <h1 className="text-xl font-bold text-white">{alert.title}</h1>
            <p className="text-sm text-siem-muted mt-1">
              {format(new Date(alert.timestamp), 'PPpp')} ·{' '}
              {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={alert.status}
              onChange={e => handleStatusChange(e.target.value)}
              className="bg-siem-surface border border-siem-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-siem-accent"
            >
              {STATUSES.map(s => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
            <select
              value={alert.assignee_id ?? ''}
              onChange={e => handleAssigneeChange(e.target.value)}
              className="bg-siem-surface border border-siem-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-siem-accent"
            >
              <option value="">Unassigned</option>
              {users?.map(u => (
                <option key={u.id} value={u.id}>{u.email}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {/* Raw Event */}
          <div className="card">
            <h2 className="text-sm font-semibold text-white mb-3">Raw Event</h2>
            <JsonView data={alert.raw_event} shouldExpandNode={allExpanded} style={jsonStyles} />
          </div>

          {/* Enriched Data */}
          {Object.keys(alert.enriched_data).length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-white mb-3">Enriched Data</h2>
              <JsonView data={alert.enriched_data} shouldExpandNode={allExpanded} style={jsonStyles} />
            </div>
          )}

          {/* Comments */}
          <div className="card">
            <h2 className="text-sm font-semibold text-white mb-4">
              Comments {alert.comments?.length ? `(${alert.comments.length})` : ''}
            </h2>
            <div className="space-y-3 mb-4">
              {alert.comments?.length ? alert.comments.map(c => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-7 h-7 rounded-full bg-siem-border flex items-center justify-center shrink-0">
                    <User className="w-3.5 h-3.5 text-siem-muted" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-white">{c.user_id}</span>
                      <span className="text-xs text-siem-muted">
                        {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm text-siem-muted">{c.body}</p>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-siem-muted">No comments yet</p>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={commentBody}
                onChange={e => setCommentBody(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                placeholder="Add a comment…"
                className="flex-1 bg-siem-bg border border-siem-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent"
              />
              <button
                onClick={handleAddComment}
                disabled={!commentBody.trim() || addComment.isPending}
                className="btn-primary flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Rule Info */}
          {alert.rule && (
            <div className="card">
              <h2 className="text-sm font-semibold text-white mb-3">Detection Rule</h2>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-siem-muted">Rule</p>
                  <p className="text-sm text-white font-medium">{alert.rule.title}</p>
                </div>
                <div>
                  <p className="text-xs text-siem-muted">Status</p>
                  <span className={`badge text-xs mt-0.5 ${
                    alert.rule.status === 'active' ? 'bg-green-900 text-green-300 border border-green-700'
                    : alert.rule.status === 'draft' ? 'bg-yellow-900 text-yellow-300 border border-yellow-700'
                    : 'bg-gray-800 text-gray-400 border border-gray-600'
                  }`}>
                    {alert.rule.status}
                  </span>
                </div>
                <button
                  onClick={() => navigate(`/rules`)}
                  className="flex items-center gap-1 text-xs text-siem-accent hover:underline"
                >
                  View rule <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Asset Info */}
          {alert.asset && (
            <div className="card">
              <h2 className="text-sm font-semibold text-white mb-3">Asset</h2>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-siem-muted">Name</p>
                  <p className="text-sm text-white font-medium">{alert.asset.name}</p>
                </div>
                <div>
                  <p className="text-xs text-siem-muted">Type</p>
                  <p className="text-sm text-white capitalize">{alert.asset.type}</p>
                </div>
                {alert.asset.hostname && (
                  <div>
                    <p className="text-xs text-siem-muted">Hostname</p>
                    <p className="text-sm text-white font-mono">{alert.asset.hostname}</p>
                  </div>
                )}
                {alert.asset.ip_cidr?.length && (
                  <div>
                    <p className="text-xs text-siem-muted">IP</p>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {alert.asset.ip_cidr.map(ip => (
                        <span key={ip} className="text-xs font-mono text-siem-muted">{ip}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MITRE Techniques */}
          {alert.rule?.mitre_techniques?.length ? (
            <div className="card">
              <h2 className="text-sm font-semibold text-white mb-3">MITRE ATT&CK</h2>
              <div className="space-y-2">
                {alert.rule.mitre_techniques.map(tid => (
                  <div
                    key={tid}
                    className="flex items-center gap-2 p-2 rounded-lg bg-purple-900/20 border border-purple-800/30 cursor-pointer hover:bg-purple-900/30 transition-colors"
                    onClick={() => navigate(`/alerts?technique=${tid}`)}
                  >
                    <span className="text-xs font-mono font-bold text-purple-300">{tid}</span>
                    <ChevronRight className="w-3 h-3 text-purple-400 ml-auto" />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
