import { useState, useEffect, useCallback } from 'react'
import { get, post, patch } from '@/lib/api'
import { DataTable, StatusBadge, PageHeader } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { IndianRupee, Plus, CheckCircle } from 'lucide-react'

export function PaymentsPanel() {
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ amount: 0, paymentType: 'RENT', paymentMethod: 'UPI', status: 'PENDING', userId: '', bookingId: '', notes: '', dueDate: '' })

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '15' })
    if (statusFilter) params.set('status', statusFilter)
    if (typeFilter) params.set('type', typeFilter)
    const res = await get(`/payments?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, statusFilter, typeFilter])

  useEffect(() => { load() }, [load])

  const handleMarkPaid = async (id: string) => {
    await patch(`/payments/${id}`, { status: 'COMPLETED' })
    load()
  }

  const columns = [
    { key: 'user', label: 'Tenant', render: (item: any) => <span>{item.user?.name || '—'}</span> },
    { key: 'receipt', label: 'Receipt', render: (item: any) => <span className="font-mono text-xs">{item.receiptNumber || '—'}</span> },
    { key: 'amount', label: 'Amount', render: (item: any) => <span className="font-medium text-lg">₹{item.amount?.toLocaleString('en-IN')}</span> },
    { key: 'type', label: 'Type', render: (item: any) => <StatusBadge status={item.paymentType} /> },
    { key: 'method', label: 'Method', render: (item: any) => <span>{item.paymentMethod}</span> },
    { key: 'status', label: 'Status', render: (item: any) => <StatusBadge status={item.status} /> },
    { key: 'date', label: 'Date', render: (item: any) => <span className="text-sm">{item.paidDate ? new Date(item.paidDate).toLocaleDateString('en-IN') : item.dueDate ? `Due: ${new Date(item.dueDate).toLocaleDateString('en-IN')}` : '—'}</span> },
  ]

  return (
    <div>
      <PageHeader title="Payment Tracking" subtitle={`${data.total} payments recorded`}>
        <Button onClick={() => setDialogOpen(true)} className="bg-orange-600 hover:bg-orange-700"><Plus className="h-4 w-4 mr-1" /> Record Payment</Button>
      </PageHeader>
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading}
        onPageChange={setPage}
        filters={[
          { key: 'status', label: 'Status', options: [{ value: 'PENDING', label: 'Pending' }, { value: 'COMPLETED', label: 'Completed' }, { value: 'FAILED', label: 'Failed' }, { value: 'REFUNDED', label: 'Refunded' }] },
          { key: 'type', label: 'Type', options: [{ value: 'RENT', label: 'Rent' }, { value: 'DEPOSIT', label: 'Deposit' }, { value: 'MAINTENANCE', label: 'Maintenance' }, { value: 'UTILITY', label: 'Utility' }, { value: 'LATE_FEE', label: 'Late Fee' }] },
        ]}
        activeFilters={{ status: statusFilter, type: typeFilter }}
        onFilterChange={(k, v) => { k === 'status' ? setStatusFilter(v) : setTypeFilter(v); setPage(1) }}
        onClearFilters={() => { setStatusFilter(''); setTypeFilter(''); setPage(1) }}
        actions={(item: any) => item.status === 'PENDING' ? (
          <Button variant="ghost" size="sm" className="text-emerald-600" onClick={() => handleMarkPaid(item.id)} title="Mark as Paid">
            <CheckCircle className="h-4 w-4" />
          </Button>
        ) : undefined}
        emptyMessage="No payments found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Amount (₹) *</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Payment Type</Label><Select value={form.paymentType} onValueChange={v => setForm(f => ({ ...f, paymentType: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="RENT">Rent</SelectItem><SelectItem value="DEPOSIT">Deposit</SelectItem><SelectItem value="MAINTENANCE">Maintenance</SelectItem><SelectItem value="UTILITY">Utility</SelectItem><SelectItem value="LATE_FEE">Late Fee</SelectItem><SelectItem value="OTHER">Other</SelectItem></SelectContent></Select></div>
              <div className="space-y-2"><Label>Method</Label><Select value={form.paymentMethod} onValueChange={v => setForm(f => ({ ...f, paymentMethod: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="CASH">Cash</SelectItem><SelectItem value="UPI">UPI</SelectItem><SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem><SelectItem value="CARD">Card</SelectItem></SelectContent></Select></div>
            </div>
            <div className="space-y-2"><Label>User ID</Label><Input value={form.userId} onChange={e => setForm(f => ({ ...f, userId: e.target.value }))} placeholder="Tenant user ID" /></div>
            <div className="space-y-2"><Label>Booking ID (optional)</Label><Input value={form.bookingId} onChange={e => setForm(f => ({ ...f, bookingId: e.target.value }))} /></div>
            <div className="space-y-2"><Label>Due Date</Label><Input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} /></div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
              <Button onClick={async () => { await post('/payments', form); setDialogOpen(false); load() }} className="flex-1 bg-orange-600 hover:bg-orange-700" disabled={form.amount <= 0 || !form.userId}>Record</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
