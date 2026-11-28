import { useState } from 'react'
import { Plus, Edit2, Trash2, Play, CheckCircle, XCircle, FileCode2 } from 'lucide-react'
import Editor from '@monaco-editor/react'
import { clsx } from 'clsx'
import { useRules, useCreateRule, useUpdateRule, useDeleteRule, useCompileRule } from '../hooks/useRules'
import { useMitreTechniques } from '../hooks/useMitre'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { EmptyState } from '../components/ui/EmptyState'
import type { SigmaRule } from '../types'

const DEFAULT_SIGMA = `title: Example Rule
status: experimental
description: Detects suspicious activity
logsource:
  category: process_creation
  product: windows
detection:
  selection:
    CommandLine|contains: 'suspicious_command'
  condition: selection
falsepositives:
  - Legitimate admin activity
level: medium
tags:
  - attack.execution
  - attack.t1059
`

type ModalMode = 'create' | 'edit'

interface RuleModalProps {
  mode: ModalMode
  rule?: SigmaRule
  onClose: () => void
}

function RuleModal({ mode, rule, onClose }: RuleModalProps) {
  const [yaml, setYaml] = useState(rule?.sigma_yaml ?? DEFAULT_SIGMA)
  const [title, setTitle] = useState(rule?.title ?? '')
  const [status, setStatus] = useState<SigmaRule['status']>(rule?.status ?? 'draft')
  const [selectedTechniques, setSelectedTechniques] = useState<string[]>(rule?.mitre_techniques ?? [])
  const [techniqueSearch, setTechniqueSearch] = useState('')
  const [compiledQuery, setCompiledQuery] = useState(rule?.elastic_query ?? '')
  const [compileError, setCompileError] = useState('')

  const { data: techniques } = useMitreTechniques()
  const compile = useCompileRule()
  const createRule = useCreateRule()
  const updateRule = useUpdateRule()

  const handleCompile = () => {
    setCompileError('')
    compile.mutate(yaml, {
      onSuccess: (data) => {
        if (data.errors?.length) setCompileError(data.errors.join('\n'))
        else setCompiledQuery(data.elastic_query)
      }
    })
  }

  const handleSave = () => {
    const payload = {
      title: title || 'Untitled Rule',
      sigma_yaml: yaml,
      status,
      mitre_techniques: selectedTechniques,
      elastic_query: compiledQuery,
    }
    if (mode === 'create') {
      createRule.mutate(payload, { onSuccess: onClose })
    } else if (rule) {
      updateRule.mutate({ id: rule.id, ...payload }, { onSuccess: onClose })
    }
  }

  const filteredTechniques = techniques?.filter(t =>
    !techniqueSearch ||
    t.id.toLowerCase().includes(techniqueSearch.toLowerCase()) ||
    t.name.toLowerCase().includes(techniqueSearch.toLowerCase())
  ).slice(0, 20) ?? []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-siem-surface border border-siem-border rounded-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-siem-border">
          <h2 className="text-lg font-semibold text-white">
            {mode === 'create' ? 'Create Rule' : 'Edit Rule'}
          </h2>
          <button onClick={onClose} className="text-siem-muted hover:text-white p-1">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Left: YAML editor */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-siem-muted mb-1.5">Rule Title</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Rule title…"
                className="w-full bg-siem-bg border border-siem-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-siem-muted mb-1.5">Sigma YAML</label>
              <div className="border border-siem-border rounded-lg overflow-hidden">
                <Editor
                  height="320px"
                  language="yaml"
                  value={yaml}
                  onChange={v => setYaml(v ?? '')}
                  theme="vs-dark"
                  options={{
                    fontSize: 12,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    padding: { top: 8 },
                  }}
                />
              </div>
            </div>
            <button
              onClick={handleCompile}
              disabled={compile.isPending}
              className="btn-ghost flex items-center gap-1.5 text-siem-accent hover:text-blue-300"
            >
              {compile.isPending ? <LoadingSpinner size="sm" /> : <Play className="w-3.5 h-3.5" />}
              Compile to Elasticsearch DSL
            </button>
            {compileError && (
              <pre className="text-xs text-red-400 bg-red-900/20 border border-red-800/30 rounded-lg p-3 font-mono">
                {compileError}
              </pre>
            )}
            {compiledQuery && !compileError && (
              <div>
                <p className="text-xs font-medium text-siem-muted mb-1.5">Elasticsearch DSL</p>
                <pre className="text-xs text-green-300 font-mono bg-siem-bg rounded-lg p-3 overflow-auto max-h-40 border border-siem-border">
                  {compiledQuery}
                </pre>
              </div>
            )}
          </div>

          {/* Right: metadata */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-siem-muted mb-1.5">Status</label>
              <div className="flex gap-2">
                {(['draft', 'active', 'deprecated'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setStatus(s)}
                    className={clsx(
                      'px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors border',
                      status === s
                        ? s === 'active' ? 'bg-green-900 text-green-300 border-green-700'
                          : s === 'draft' ? 'bg-yellow-900 text-yellow-300 border-yellow-700'
                          : 'bg-gray-700 text-gray-300 border-gray-600'
                        : 'bg-siem-bg text-siem-muted border-siem-border hover:border-siem-muted'
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-siem-muted mb-1.5">MITRE Techniques</label>
              <input
                type="text"
                value={techniqueSearch}
                onChange={e => setTechniqueSearch(e.target.value)}
                placeholder="Search techniques…"
                className="w-full bg-siem-bg border border-siem-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent mb-2"
              />
              <div className="max-h-48 overflow-y-auto space-y-1 border border-siem-border rounded-lg p-2 bg-siem-bg">
                {filteredTechniques.map(t => (
                  <label key={t.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-siem-border cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-siem-accent"
                      checked={selectedTechniques.includes(t.id)}
                      onChange={e => {
                        if (e.target.checked) setSelectedTechniques(p => [...p, t.id])
                        else setSelectedTechniques(p => p.filter(x => x !== t.id))
                      }}
                    />
                    <span className="text-xs font-mono text-purple-300">{t.id}</span>
                    <span className="text-xs text-siem-muted truncate">{t.name}</span>
                  </label>
                ))}
                {filteredTechniques.length === 0 && (
                  <p className="text-xs text-siem-muted text-center py-3">No techniques found</p>
                )}
              </div>
              {selectedTechniques.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {selectedTechniques.map(tid => (
                    <span
                      key={tid}
                      className="badge bg-purple-900 text-purple-300 border border-purple-700 cursor-pointer"
                      onClick={() => setSelectedTechniques(p => p.filter(x => x !== tid))}
                    >
                      {tid} ×
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-siem-border">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={handleSave}
            disabled={createRule.isPending || updateRule.isPending}
            className="btn-primary flex items-center gap-1.5"
          >
            {(createRule.isPending || updateRule.isPending) ? <LoadingSpinner size="sm" /> : <CheckCircle className="w-3.5 h-3.5" />}
            Save Rule
          </button>
        </div>
      </div>
    </div>
  )
}

export default function RulesManagerPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modalMode, setModalMode] = useState<ModalMode | null>(null)
  const [editingRule, setEditingRule] = useState<SigmaRule | undefined>()
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const { data, isLoading } = useRules({ search: search || undefined, status: statusFilter || undefined, size: 50 })
  const deleteRule = useDeleteRule()

  const handleEdit = (rule: SigmaRule) => {
    setEditingRule(rule)
    setModalMode('edit')
  }

  const handleDelete = (id: string) => {
    deleteRule.mutate(id, { onSuccess: () => setConfirmDelete(null) })
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Detection Rules</h1>
          <p className="text-sm text-siem-muted mt-0.5">{data?.total ?? 0} Sigma rules</p>
        </div>
        <button onClick={() => { setEditingRule(undefined); setModalMode('create') }} className="btn-primary flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> New Rule
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search rules…"
          className="bg-siem-surface border border-siem-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent w-56"
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="bg-siem-surface border border-siem-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-siem-accent"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="deprecated">Deprecated</option>
        </select>
      </div>

      {/* Rules list */}
      {isLoading ? (
        <LoadingSpinner className="py-20 mx-auto" />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<FileCode2 className="w-12 h-12" />}
          title="No rules found"
          description="Create your first Sigma detection rule"
          action={
            <button onClick={() => setModalMode('create')} className="btn-primary">
              Create Rule
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {data.items.map(rule => (
            <div key={rule.id} className="card flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className={clsx(
                    'badge',
                    rule.status === 'active' ? 'bg-green-900 text-green-300 border border-green-700'
                    : rule.status === 'draft' ? 'bg-yellow-900 text-yellow-300 border border-yellow-700'
                    : 'bg-gray-800 text-gray-400 border border-gray-600'
                  )}>
                    {rule.status}
                  </span>
                  {rule.logsource_category && (
                    <span className="badge bg-siem-bg text-siem-muted border border-siem-border">{rule.logsource_category}</span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-white">{rule.title}</h3>
                {rule.description && (
                  <p className="text-xs text-siem-muted mt-0.5 truncate">{rule.description}</p>
                )}
                {rule.mitre_techniques.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {rule.mitre_techniques.map(t => (
                      <span key={t} className="badge bg-purple-900/50 text-purple-300 border border-purple-800">{t}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleEdit(rule)}
                  className="p-2 text-siem-muted hover:text-siem-accent transition-colors rounded-lg hover:bg-siem-border"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setConfirmDelete(rule.id)}
                  className="p-2 text-siem-muted hover:text-red-400 transition-colors rounded-lg hover:bg-red-900/20"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalMode && (
        <RuleModal
          mode={modalMode}
          rule={editingRule}
          onClose={() => { setModalMode(null); setEditingRule(undefined) }}
        />
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="bg-siem-surface border border-siem-border rounded-xl p-6 max-w-sm w-full">
            <h3 className="text-base font-semibold text-white mb-2">Delete Rule?</h3>
            <p className="text-sm text-siem-muted mb-6">This action cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost">Cancel</button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                disabled={deleteRule.isPending}
                className="px-4 py-2 rounded-lg bg-red-900 hover:bg-red-800 text-red-300 text-sm font-medium transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
