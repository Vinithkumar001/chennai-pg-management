import { useState, useEffect, useCallback } from 'react'
import { get, post, patch } from '@/lib/api'
import { getUser } from '@/lib/api'
import { DataTable, StatusBadge, PageHeader } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, CheckCircle, XCircle, Pause } from 'lucide-react'

export function BookingsPanel() {
  const user = getUser()
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ propertyId: '', roomId: '', bedId: '', tenantId: '', checkInDate: '', monthlyRent: 0, securityDeposit: 0, notes: '' })

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '15' })
    if (statusFilter) params.set('status', statusFilter)
    if (search) params.set('search', search)
    const res = await get(`/bookings?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, statusFilter, search])

  useEffect(() => { load() }, [load])

  const handleStatus = async (id: string, status: string) => {
    await patch(`/bookings/${id}`, { status })
    load()
  }

  const columns = [
    { key: 'tenant', label: 'Tenant', render: (item: any) => (
      <div><p className="font-medium">{item.tenant?.name}</p><p className="text-xs text-muted-foreground">{item.tenant?.email}</p></div>
    )},
    { key: 'property', label: 'Property', render: (item: any) => (
      <div><p>{item.property?.name}</p><p className="text-xs text-muted-foreground">{item.property?.area}</p></div>
    )},
    { key: 'room', label: 'Room', render: (item: any) => <span>{item.room?.roomNumber} <Badge variant="outline" className="text-[10px] ml-1">{item.room?.roomType}</Badge></span> },
    { key: 'rent', label: 'Rent', render: (item: any) => <span className="font-medium">₹{item.monthlyRent?.toLocaleString('en-IN')}/mo</span> },
    { key: 'checkIn', label: 'Check-in', render: (item: any) => <span>{item.checkInDate ? new Date(item.checkInDate).toLocaleDateString('en-IN') : '—'}</span> },
    { key: 'status', label: 'Status', render: (item: any) => <StatusBadge status={item.status} /> },
  ]

  return (
    <div>
      <PageHeader title="Booking Management" subtitle={`${data.total} total bookings`}>
        {user?.role !== 'TENANT' && <Button onClick={() => setDialogOpen(true)} className="bg-orange-600 hover:bg-orange-700"><Plus className="h-4 w-4 mr-1" /> New Booking</Button>}
      </PageHeader>
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading}
        onPageChange={setPage} search={search} onSearchChange={(s) => { setSearch(s); setPage(1) }} searchPlaceholder="Search bookings..."
        filters={[{ key: 'status', label: 'Status', options: [{ value: 'PENDING', label: 'Pending' }, { value: 'CONFIRMED', label: 'Confirmed' }, { value: 'ACTIVE', label: 'Active' }, { value: 'COMPLETED', label: 'Completed' }, { value: 'CANCELLED', label: 'Cancelled' }] }]}
        activeFilters={{ status: statusFilter }}
        onFilterChange={(k, v) => { setStatusFilter(v); setPage(1) }}
        onClearFilters={() => { setStatusFilter(''); setSearch(''); setPage(1) }}
        actions={(item: any) => user?.role !== 'TENANT' ? (
          <div className="flex gap-1 justify-end">
            {item.status === 'PENDING' && <Button variant="ghost" size="sm" className="text-emerald-600" onClick={() => handleStatus(item.id, 'CONFIRMED')} title="Approve"><CheckCircle className="h-4 w-4" /></Button>}
            {item.status === 'CONFIRMED' && <Button variant="ghost" size="sm" className="text-blue-600" onClick={() => handleStatus(item.id, 'ACTIVE')} title="Activate"><CheckCircle className="h-4 w-4" /></Button>}
            {(item.status === 'PENDING' || item.status === 'CONFIRMED') && <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleStatus(item.id, 'CANCELLED')} title="Cancel"><XCircle className="h-4 w-4" /></Button>}
            {item.status === 'ACTIVE' && <Button variant="ghost" size="sm" className="text-gray-600" onClick={() => handleStatus(item.id, 'COMPLETED')} title="Complete"><Pause className="h-4 w-4" /></Button>}
          </div>
        ) : undefined}
        emptyMessage="No bookings found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>New Booking</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Tenant ID</Label><Input value={form.tenantId} onChange={e => setForm(f => ({ ...f, tenantId: e.target.value }))} placeholder="Tenant user ID" /></div>
            <div className="space-y-2"><Label>Property ID</Label><Input value={form.propertyId} onChange={e => setForm(f => ({ ...f, propertyId: e.target.value }))} /></div>
            <div className="space-y-2"><Label>Room ID</Label><Input value={form.roomId} onChange={e => setForm(f => ({ ...f, roomId: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Monthly Rent (₹)</Label><Input type="number" value={form.monthlyRent} onChange={e => setForm(f => ({ ...f, monthlyRent: Number(e.target.value) }))} /></div>
              <div className="space-y-2"><Label>Security Deposit (₹)</Label><Input type="number" value={form.securityDeposit} onChange={e => setForm(f => ({ ...f, securityDeposit: Number(e.target.value) }))} /></div>
            </div>
            <div className="space-y-2"><Label>Check-in Date</Label><Input type="date" value={form.checkInDate} onChange={e => setForm(f => ({ ...f, checkInDate: e.target.value }))} /></div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
              <Button onClick={async () => { await post('/bookings', form); setDialogOpen(false); load() }} className="flex-1 bg-orange-600 hover:bg-orange-700">Create Booking</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
