import { useState, useEffect, useCallback } from 'react'
import { get } from '@/lib/api'
import { DataTable, StatusBadge, PageHeader } from '@/components/shared/DataTable'

export function TenantPaymentsPanel() {
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '15' })
    if (statusFilter) params.set('status', statusFilter)
    const res = await get(`/payments?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, statusFilter])

  useEffect(() => { load() }, [load])

  const columns = [
    { key: 'type', label: 'Type', render: (item: any) => <span className="font-medium">{item.paymentType}</span> },
    { key: 'amount', label: 'Amount', render: (item: any) => <span className="font-medium">₹{item.amount?.toLocaleString('en-IN')}</span> },
    { key: 'method', label: 'Method', render: (item: any) => <span>{item.paymentMethod}</span> },
    { key: 'receipt', label: 'Receipt', render: (item: any) => <span className="font-mono text-xs">{item.receiptNumber || '—'}</span> },
    { key: 'status', label: 'Status', render: (item: any) => <StatusBadge status={item.status} /> },
    { key: 'date', label: 'Date', render: (item: any) => <span className="text-sm">{item.paidDate ? new Date(item.paidDate).toLocaleDateString('en-IN') : item.dueDate ? `Due: ${new Date(item.dueDate).toLocaleDateString('en-IN')}` : '—'}</span> },
  ]

  return (
    <div>
      <PageHeader title="My Payments" subtitle={`${data.total} payments`} />
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading} onPageChange={setPage}
        filters={[{ key: 'status', label: 'Status', options: [{ value: 'PENDING', label: 'Pending' }, { value: 'COMPLETED', label: 'Completed' }] }]}
        activeFilters={{ status: statusFilter }}
        onFilterChange={(_, v) => { setStatusFilter(v); setPage(1) }}
        onClearFilters={() => { setStatusFilter(''); setPage(1) }}
        emptyMessage="No payments yet"
      />
    </div>
  )
}
