import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, CheckCircle, AlertCircle, Circle } from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'
import api from '../lib/api'
import { useAuthStore } from '../store/auth'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import type { User } from '../types'

type HealthStatus = 'ok' | 'error' | 'unknown'

interface SystemHealth {
  elasticsearch: HealthStatus
  database: HealthStatus
  scheduler: HealthStatus
}

type LogSource = 'syslog' | 'windows_event' | 'apache' | 'nginx' | 'aws_cloudtrail'

function SystemStatusRow({ label, status }: { label: string; status: HealthStatus }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-siem-border last:border-0">
      <span className="text-sm text-white">{label}</span>
      <div className="flex items-center gap-1.5">
        {status === 'ok' && <><CheckCircle className="w-4 h-4 text-green-400" /><span className="text-xs text-green-400">Healthy</span></>}
        {status === 'error' && <><AlertCircle className="w-4 h-4 text-red-400" /><span className="text-xs text-red-400">Error</span></>}
        {status === 'unknown' && <><Circle className="w-4 h-4 text-siem-muted" /><span className="text-xs text-siem-muted">Unknown</span></>}
      </div>
    </div>
  )
}

const FILEBEAT_TEMPLATES: Record<LogSource, string> = {
  syslog: `filebeat.inputs:
  - type: syslog
    protocol.udp:
      host: "0.0.0.0:514"
    tags: ["syslog"]

output.elasticsearch:
  hosts: ["http://elasticsearch:9200"]
  index: "filebeat-syslog-%{+yyyy.MM.dd}"
`,
  windows_event: `filebeat.inputs:
  - type: winlog
    event_logs:
      - name: Application
      - name: Security
        ignore_older: 72h
      - name: System
    tags: ["windows", "winlog"]

output.elasticsearch:
  hosts: ["http://elasticsearch:9200"]
  index: "filebeat-winlog-%{+yyyy.MM.dd}"
`,
  apache: `filebeat.inputs:
  - type: filestream
    paths:
      - /var/log/apache2/access.log
      - /var/log/apache2/error.log
    tags: ["apache"]

filebeat.modules:
  - module: apache
    access:
      enabled: true
    error:
      enabled: true

output.elasticsearch:
  hosts: ["http://elasticsearch:9200"]
`,
  nginx: `filebeat.inputs:
  - type: filestream
    paths:
      - /var/log/nginx/access.log
      - /var/log/nginx/error.log
    tags: ["nginx"]

filebeat.modules:
  - module: nginx
    access:
      enabled: true
    error:
      enabled: true

output.elasticsearch:
  hosts: ["http://elasticsearch:9200"]
`,
  aws_cloudtrail: `filebeat.inputs:
  - type: aws-cloudtrail
    queue_url: https://sqs.us-east-1.amazonaws.com/YOUR_ACCOUNT/cloudtrail-queue
    tags: ["aws", "cloudtrail"]

filebeat.modules:
  - module: aws
    cloudtrail:
      enabled: true

output.elasticsearch:
  hosts: ["http://elasticsearch:9200"]
  index: "filebeat-cloudtrail-%{+yyyy.MM.dd}"
`,
}

export default function SettingsPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()
  const [logSource, setLogSource] = useState<LogSource>('syslog')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserRole, setNewUserRole] = useState<User['role']>('analyst')
  const [showCreateUser, setShowCreateUser] = useState(false)

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data } = await api.get<User[]>('/users')
      return data
    },
    enabled: user?.role === 'admin',
  })

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: async () => {
      const { data } = await api.get<SystemHealth>('/health')
      return data
    },
    refetchInterval: 30_000,
  })

  const createUser = useMutation({
    mutationFn: async ({ email, role }: { email: string; role: User['role'] }) => {
      const { data } = await api.post<User>('/users', { email, role })
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      setNewUserEmail('')
      setShowCreateUser(false)
      toast.success('User created')
    },
    onError: () => toast.error('Failed to create user'),
  })

  const updateUserRole = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: User['role'] }) => {
      const { data } = await api.patch<User>(`/users/${id}`, { role })
      return data
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('Role updated') },
    onError: () => toast.error('Failed to update role'),
  })

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-xl font-bold text-white">Settings</h1>
        <p className="text-sm text-siem-muted mt-0.5">Platform configuration and administration</p>
      </div>

      {/* User Management (admin only) */}
      {user?.role === 'admin' && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">User Management</h2>
            <button
              onClick={() => setShowCreateUser(p => !p)}
              className="btn-primary flex items-center gap-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Add User
            </button>
          </div>

          {showCreateUser && (
            <div className="card mb-4">
              <h3 className="text-sm font-medium text-white mb-3">Create User</h3>
              <div className="flex gap-3 flex-wrap">
                <input
                  type="email"
                  value={newUserEmail}
                  onChange={e => setNewUserEmail(e.target.value)}
                  placeholder="Email address"
                  className="flex-1 bg-siem-bg border border-siem-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent"
                />
                <select
                  value={newUserRole}
                  onChange={e => setNewUserRole(e.target.value as User['role'])}
                  className="bg-siem-bg border border-siem-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-siem-accent"
                >
                  <option value="analyst">Analyst</option>
                  <option value="viewer">Viewer</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={() => createUser.mutate({ email: newUserEmail, role: newUserRole })}
                  disabled={!newUserEmail || createUser.isPending}
                  className="btn-primary"
                >
                  Create
                </button>
              </div>
            </div>
          )}

          <div className="card p-0 overflow-hidden">
            {usersLoading ? (
              <LoadingSpinner className="py-10 mx-auto" />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-siem-border">
                    {['Email', 'Role', 'Created', 'Actions'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-medium text-siem-muted">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users?.map(u => (
                    <tr key={u.id} className="border-b border-siem-border last:border-0">
                      <td className="px-4 py-3 text-white">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className={clsx(
                          'badge capitalize',
                          u.role === 'admin' ? 'bg-purple-900 text-purple-300 border border-purple-700'
                          : u.role === 'analyst' ? 'bg-blue-900 text-blue-300 border border-blue-700'
                          : 'bg-siem-bg text-siem-muted border border-siem-border'
                        )}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-siem-muted">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        {u.id !== user.id && (
                          <select
                            defaultValue={u.role}
                            onChange={e => updateUserRole.mutate({ id: u.id, role: e.target.value as User['role'] })}
                            className="bg-siem-bg border border-siem-border rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-siem-accent"
                          >
                            <option value="viewer">Viewer</option>
                            <option value="analyst">Analyst</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* API Keys */}
      <section>
        <h2 className="text-base font-semibold text-white mb-4">API Keys</h2>
        <div className="card">
          <p className="text-sm text-siem-muted">API key management coming soon. Use JWT tokens from /api/auth/token for now.</p>
        </div>
      </section>

      {/* Filebeat Config Generator */}
      <section>
        <h2 className="text-base font-semibold text-white mb-4">Filebeat Configuration Generator</h2>
        <div className="card space-y-4">
          <div>
            <label className="block text-xs font-medium text-siem-muted mb-1.5">Log Source Type</label>
            <select
              value={logSource}
              onChange={e => setLogSource(e.target.value as LogSource)}
              className="bg-siem-bg border border-siem-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-siem-accent"
            >
              <option value="syslog">Syslog (UDP 514)</option>
              <option value="windows_event">Windows Event Log</option>
              <option value="apache">Apache Access/Error</option>
              <option value="nginx">Nginx Access/Error</option>
              <option value="aws_cloudtrail">AWS CloudTrail</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-medium text-siem-muted">Generated filebeat.yml</p>
              <button
                onClick={() => { navigator.clipboard.writeText(FILEBEAT_TEMPLATES[logSource]); toast.success('Copied!') }}
                className="text-xs text-siem-accent hover:underline"
              >
                Copy
              </button>
            </div>
            <pre className="text-xs text-green-300 font-mono bg-siem-bg rounded-lg p-4 overflow-auto max-h-72 border border-siem-border">
              {FILEBEAT_TEMPLATES[logSource]}
            </pre>
          </div>
        </div>
      </section>

      {/* System Health */}
      <section>
        <h2 className="text-base font-semibold text-white mb-4">System Status</h2>
        <div className="card">
          <SystemStatusRow label="Elasticsearch" status={health?.elasticsearch ?? 'unknown'} />
          <SystemStatusRow label="Database (PostgreSQL)" status={health?.database ?? 'unknown'} />
          <SystemStatusRow label="Detection Scheduler" status={health?.scheduler ?? 'unknown'} />
        </div>
      </section>
    </div>
  )
}
