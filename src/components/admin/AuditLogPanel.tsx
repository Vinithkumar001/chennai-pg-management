import { useState, useEffect, useCallback } from 'react'
import { get } from '@/lib/api'
import { DataTable, PageHeader } from '@/components/shared/DataTable'
import { Badge } from '@/components/ui/badge'
import { ClipboardList } from 'lucide-react'

export function AuditLogPanel() {
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [entityFilter, setEntityFilter] = useState('')
  const [actionFilter, setActionFilter] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '30' })
    if (entityFilter) params.set('entity', entityFilter)
    if (actionFilter) params.set('action', actionFilter)
    const res = await get(`/audit-logs?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, entityFilter, actionFilter])

  useEffect(() => { load() }, [load])

  const actionColor = (a: string) => {
    const m: Record<string, string> = { CREATE: 'bg-emerald-100 text-emerald-700', UPDATE: 'bg-blue-100 text-blue-700', DELETE: 'bg-red-100 text-red-700', LOGIN: 'bg-purple-100 text-purple-700', REGISTER: 'bg-amber-100 text-amber-700' }
    return m[a] || 'bg-gray-100 text-gray-700'
  }

  const columns = [
    { key: 'timestamp', label: 'Time', render: (item: any) => <span className="text-sm">{new Date(item.createdAt).toLocaleString('en-IN')}</span> },
    { key: 'user', label: 'User', render: (item: any) => <span>{item.user?.name || <span className="text-muted-foreground">System</span>}</span> },
    { key: 'action', label: 'Action', render: (item: any) => <Badge className={actionColor(item.action)}>{item.action}</Badge> },
    { key: 'entity', label: 'Entity', render: (item: any) => <span className="font-medium">{item.entity}</span> },
    { key: 'entityId', label: 'Entity ID', render: (item: any) => <span className="font-mono text-xs text-muted-foreground">{item.entityId?.slice(0, 12)}…</span> },
    { key: 'details', label: 'Details', render: (item: any) => <span className="text-sm text-muted-foreground max-w-xs truncate block">{item.details || '—'}</span> },
  ]

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle={`${data.total} entries`} />
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading}
        onPageChange={setPage}
        filters={[
          { key: 'entity', label: 'Entity', options: [{ value: 'User', label: 'User' }, { value: 'Property', label: 'Property' }, { value: 'Room', label: 'Room' }, { value: 'Booking', label: 'Booking' }, { value: 'Payment', label: 'Payment' }, { value: 'Complaint', label: 'Complaint' }] },
          { key: 'action', label: 'Action', options: [{ value: 'CREATE', label: 'Create' }, { value: 'UPDATE', label: 'Update' }, { value: 'DELETE', label: 'Delete' }, { value: 'LOGIN', label: 'Login' }, { value: 'REGISTER', label: 'Register' }] },
        ]}
        activeFilters={{ entity: entityFilter, action: actionFilter }}
        onFilterChange={(k, v) => { k === 'entity' ? setEntityFilter(v) : setActionFilter(v); setPage(1) }}
        onClearFilters={() => { setEntityFilter(''); setActionFilter(''); setPage(1) }}
        emptyMessage="No audit logs found"
      />
    </div>
  )
}
