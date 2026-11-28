import { useState, useMemo } from 'react'
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel,
  flexRender, type ColumnDef, type SortingState, type RowSelectionState
} from '@tanstack/react-table'
import { formatDistanceToNow } from 'date-fns'
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Search, ExternalLink } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { clsx } from 'clsx'
import { useAlerts, useBulkUpdateAlerts } from '../hooks/useAlerts'
import { SeverityBadge } from '../components/ui/SeverityBadge'
import { StatusBadge } from '../components/ui/StatusBadge'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { EmptyState } from '../components/ui/EmptyState'
import type { Alert } from '../types'

const SEVERITIES = ['critical', 'high', 'medium', 'low']
const STATUSES = ['open', 'investigating', 'resolved', 'false_positive']

export default function AlertsTablePage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedSeverities, setSelectedSeverities] = useState<string[]>([])
  const [selectedStatus, setSelectedStatus] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const bulkUpdate = useBulkUpdateAlerts()

  const { data, isLoading } = useAlerts({
    page,
    size: 25,
    search: debouncedSearch,
    severity: selectedSeverities.length ? selectedSeverities : undefined,
    status: selectedStatus || undefined,
  })

  const toggleExpand = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const columns = useMemo<ColumnDef<Alert>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <input
          type="checkbox"
          className="accent-siem-accent"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          className="accent-siem-accent"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
          onClick={e => e.stopPropagation()}
        />
      ),
      size: 40,
    },
    {
      accessorKey: 'severity',
      header: 'Severity',
      cell: ({ getValue }) => <SeverityBadge severity={getValue<Alert['severity']>()} />,
      size: 100,
    },
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => (
        <div>
          <p className="text-sm text-white font-medium truncate max-w-xs">{row.original.title}</p>
          {row.original.rule && (
            <p className="text-xs text-siem-muted truncate">{row.original.rule.title}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'asset',
      header: 'Asset',
      cell: ({ row }) => (
        <span className="text-sm text-siem-muted">{row.original.asset?.name ?? '—'}</span>
      ),
      size: 140,
    },
    {
      accessorKey: 'timestamp',
      header: 'Time',
      cell: ({ getValue }) => (
        <span className="text-xs text-siem-muted font-mono">
          {formatDistanceToNow(new Date(getValue<string>()), { addSuffix: true })}
        </span>
      ),
      size: 120,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => <StatusBadge status={getValue<Alert['status']>()} />,
      size: 120,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/alerts/${row.original.id}`)}
            className="p-1 text-siem-muted hover:text-siem-accent transition-colors"
            title="View detail"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => toggleExpand(row.original.id)}
            className="p-1 text-siem-muted hover:text-white transition-colors"
            title="Expand"
          >
            {expandedRows.has(row.original.id)
              ? <ChevronUp className="w-3.5 h-3.5" />
              : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      ),
      size: 70,
    },
  ], [navigate, expandedRows])

  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    pageCount: data?.pages ?? 1,
    getRowId: (row) => row.id,
  })

  const selectedIds = Object.keys(rowSelection)

  const handleSearchChange = (val: string) => {
    setSearch(val)
    clearTimeout((window as unknown as { _st: ReturnType<typeof setTimeout> })._st)
    ;(window as unknown as { _st: ReturnType<typeof setTimeout> })._st = setTimeout(() => {
      setDebouncedSearch(val)
      setPage(1)
    }, 400)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Alerts</h1>
          <p className="text-sm text-siem-muted mt-0.5">{data?.total ?? 0} total alerts</p>
        </div>
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-siem-muted">{selectedIds.length} selected</span>
            <button
              className="btn-ghost text-xs"
              onClick={() => bulkUpdate.mutate({ ids: selectedIds, status: 'false_positive' }, { onSuccess: () => setRowSelection({}) })}
            >
              Mark False Positive
            </button>
            <button
              className="btn-ghost text-xs"
              onClick={() => bulkUpdate.mutate({ ids: selectedIds, status: 'resolved' }, { onSuccess: () => setRowSelection({}) })}
            >
              Mark Resolved
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-siem-muted" />
          <input
            type="text"
            placeholder="Search alerts…"
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            className="bg-siem-surface border border-siem-border rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent w-56 transition-colors"
          />
        </div>

        <div className="flex gap-1 flex-wrap">
          {SEVERITIES.map(sev => (
            <button
              key={sev}
              onClick={() => {
                setSelectedSeverities(prev =>
                  prev.includes(sev) ? prev.filter(s => s !== sev) : [...prev, sev]
                )
                setPage(1)
              }}
              className={clsx(
                'px-2 py-1 rounded text-xs capitalize font-medium border transition-colors',
                selectedSeverities.includes(sev)
                  ? sev === 'critical' ? 'bg-red-900 text-red-300 border-red-700'
                  : sev === 'high' ? 'bg-orange-900 text-orange-300 border-orange-700'
                  : sev === 'medium' ? 'bg-yellow-900 text-yellow-300 border-yellow-700'
                  : 'bg-blue-900 text-blue-300 border-blue-700'
                  : 'bg-siem-surface text-siem-muted border-siem-border hover:border-siem-muted'
              )}
            >
              {sev}
            </button>
          ))}
        </div>

        <select
          value={selectedStatus}
          onChange={e => { setSelectedStatus(e.target.value); setPage(1) }}
          className="bg-siem-surface border border-siem-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-siem-accent"
        >
          <option value="">All statuses</option>
          {STATUSES.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="py-20"><LoadingSpinner className="mx-auto" /></div>
        ) : !data?.items.length ? (
          <EmptyState
            title="No alerts found"
            description="Try adjusting your filters"
            className="py-20"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                {table.getHeaderGroups().map(hg => (
                  <tr key={hg.id} className="border-b border-siem-border">
                    {hg.headers.map(header => (
                      <th
                        key={header.id}
                        className={clsx(
                          'px-4 py-3 text-left text-xs font-medium text-siem-muted',
                          header.column.getCanSort() && 'cursor-pointer hover:text-white select-none'
                        )}
                        style={{ width: header.getSize() }}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <div className="flex items-center gap-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getIsSorted() === 'asc' && <ChevronUp className="w-3 h-3" />}
                          {header.column.getIsSorted() === 'desc' && <ChevronDown className="w-3 h-3" />}
                        </div>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map(row => (
                  <>
                    <tr
                      key={row.id}
                      className="border-b border-siem-border hover:bg-siem-border/50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/alerts/${row.original.id}`)}
                    >
                      {row.getVisibleCells().map(cell => (
                        <td key={cell.id} className="px-4 py-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                    {expandedRows.has(row.original.id) && (
                      <tr key={`${row.id}-expand`} className="bg-siem-bg border-b border-siem-border">
                        <td colSpan={columns.length} className="px-6 py-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs font-medium text-siem-muted mb-2">Raw Event (preview)</p>
                              <pre className="text-xs text-green-300 font-mono bg-siem-surface rounded-lg p-3 overflow-auto max-h-40">
                                {JSON.stringify(row.original.raw_event, null, 2)}
                              </pre>
                            </div>
                            {row.original.rule?.mitre_techniques?.length ? (
                              <div>
                                <p className="text-xs font-medium text-siem-muted mb-2">MITRE Techniques</p>
                                <div className="flex flex-wrap gap-1">
                                  {row.original.rule.mitre_techniques.map(t => (
                                    <span key={t} className="badge bg-purple-900 text-purple-300 border border-purple-700">{t}</span>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-siem-border">
            <span className="text-xs text-siem-muted">
              Page {data.page} of {data.pages} · {data.total} total
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded text-siem-muted hover:text-white hover:bg-siem-border disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(data.pages, p + 1))}
                disabled={page >= data.pages}
                className="p-1.5 rounded text-siem-muted hover:text-white hover:bg-siem-border disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
