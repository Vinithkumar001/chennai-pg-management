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
import { Plus, MessageSquare, ArrowRight } from 'lucide-react'

export function ComplaintsPanel() {
  const user = getUser()
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState<any>(null)
  const [form, setForm] = useState({ subject: '', description: '', category: 'MAINTENANCE', priority: 'MEDIUM', propertyId: '' })

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '15' })
    if (statusFilter) params.set('status', statusFilter)
    if (categoryFilter) params.set('category', categoryFilter)
    if (priorityFilter) params.set('priority', priorityFilter)
    const res = await get(`/complaints?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, statusFilter, categoryFilter, priorityFilter])

  useEffect(() => { load() }, [load])

  const priorityColor = (p: string) => {
    const m: Record<string, string> = { LOW: 'bg-gray-100 text-gray-700', MEDIUM: 'bg-amber-100 text-amber-700', HIGH: 'bg-orange-100 text-orange-700', URGENT: 'bg-red-100 text-red-700' }
    return m[p] || ''
  }

  const columns = [
    { key: 'subject', label: 'Subject', render: (item: any) => (
      <div className="max-w-xs">
        <p className="font-medium truncate">{item.subject}</p>
        <p className="text-xs text-muted-foreground">{item.user?.name}</p>
      </div>
    )},
    { key: 'category', label: 'Category', render: (item: any) => <Badge variant="outline">{item.category}</Badge> },
    { key: 'priority', label: 'Priority', render: (item: any) => <Badge className={priorityColor(item.priority)}>{item.priority}</Badge> },
    { key: 'status', label: 'Status', render: (item: any) => <StatusBadge status={item.status} /> },
    { key: 'assignee', label: 'Assigned To', render: (item: any) => <span>{item.assignee?.name || <span className="text-muted-foreground">Unassigned</span>}</span> },
    { key: 'date', label: 'Created', render: (item: any) => <span className="text-sm">{new Date(item.createdAt).toLocaleDateString('en-IN')}</span> },
  ]

  return (
    <div>
      <PageHeader title="Complaints Management" subtitle={`${data.total} total complaints`}>
        <Button onClick={() => setDialogOpen(true)} className="bg-orange-600 hover:bg-orange-700"><Plus className="h-4 w-4 mr-1" /> New Complaint</Button>
      </PageHeader>
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading}
        onPageChange={setPage}
        filters={[
          { key: 'status', label: 'Status', options: [{ value: 'OPEN', label: 'Open' }, { value: 'IN_PROGRESS', label: 'In Progress' }, { value: 'RESOLVED', label: 'Resolved' }, { value: 'CLOSED', label: 'Closed' }] },
          { key: 'category', label: 'Category', options: [{ value: 'MAINTENANCE', label: 'Maintenance' }, { value: 'CLEANING', label: 'Cleaning' }, { value: 'ELECTRICAL', label: 'Electrical' }, { value: 'PLUMBING', label: 'Plumbing' }, { value: 'SECURITY', label: 'Security' }, { value: 'NOISE', label: 'Noise' }, { value: 'FOOD', label: 'Food' }] },
          { key: 'priority', label: 'Priority', options: [{ value: 'LOW', label: 'Low' }, { value: 'MEDIUM', label: 'Medium' }, { value: 'HIGH', label: 'High' }, { value: 'URGENT', label: 'Urgent' }] },
        ]}
        activeFilters={{ status: statusFilter, category: categoryFilter, priority: priorityFilter }}
        onFilterChange={(k, v) => { if (k === 'status') setStatusFilter(v); else if (k === 'category') setCategoryFilter(v); else setPriorityFilter(v); setPage(1) }}
        onClearFilters={() => { setStatusFilter(''); setCategoryFilter(''); setPriorityFilter(''); setPage(1) }}
        actions={(item: any) => (
          <Button variant="ghost" size="sm" onClick={() => setDetailOpen(item)}><MessageSquare className="h-4 w-4" /></Button>
        )}
        emptyMessage="No complaints found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Log Complaint</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Subject *</Label><Input value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="Brief description" /></div>
            <div className="space-y-2"><Label>Description *</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Category</Label><Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MAINTENANCE">Maintenance</SelectItem><SelectItem value="CLEANING">Cleaning</SelectItem><SelectItem value="ELECTRICAL">Electrical</SelectItem><SelectItem value="PLUMBING">Plumbing</SelectItem><SelectItem value="SECURITY">Security</SelectItem><SelectItem value="NOISE">Noise</SelectItem><SelectItem value="FOOD">Food</SelectItem><SelectItem value="OTHER">Other</SelectItem></SelectContent></Select></div>
              <div className="space-y-2"><Label>Priority</Label><Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="LOW">Low</SelectItem><SelectItem value="MEDIUM">Medium</SelectItem><SelectItem value="HIGH">High</SelectItem><SelectItem value="URGENT">Urgent</SelectItem></SelectContent></Select></div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
              <Button onClick={async () => { await post('/complaints', form); setDialogOpen(false); load() }} className="flex-1 bg-orange-600 hover:bg-orange-700" disabled={!form.subject || !form.description}>Submit</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Detail dialog */}
      <Dialog open={!!detailOpen} onOpenChange={() => setDetailOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{detailOpen?.subject}</DialogTitle></DialogHeader>
          {detailOpen && (
            <div className="space-y-4 py-2">
              <div className="flex gap-2">
                <Badge variant="outline">{detailOpen.category}</Badge>
                <Badge className={priorityColor(detailOpen.priority)}>{detailOpen.priority}</Badge>
                <StatusBadge status={detailOpen.status} />
              </div>
              <p className="text-sm text-gray-700">{detailOpen.description}</p>
              <div className="text-sm text-muted-foreground">
                <p>Reported by: {detailOpen.user?.name}</p>
                <p>Date: {new Date(detailOpen.createdAt).toLocaleString('en-IN')}</p>
                {detailOpen.assignee && <p>Assigned to: {detailOpen.assignee.name}</p>}
                {detailOpen.resolution && <div className="mt-2 p-3 bg-emerald-50 rounded-lg"><p className="text-sm font-medium text-emerald-700">Resolution:</p><p className="text-sm text-emerald-800">{detailOpen.resolution}</p></div>}
              </div>
              {user?.role !== 'TENANT' && (
                <div className="flex gap-2 pt-2 border-t">
                  {detailOpen.status === 'OPEN' && <Button size="sm" onClick={() => { patch(`/complaints/${detailOpen.id}`, { status: 'IN_PROGRESS' }).then(load); setDetailOpen(null) }}>Start Working</Button>}
                  {detailOpen.status === 'IN_PROGRESS' && <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => { patch(`/complaints/${detailOpen.id}`, { status: 'RESOLVED', resolution: detailOpen.resolution || 'Resolved' }).then(load); setDetailOpen(null) }}>Mark Resolved</Button>}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
