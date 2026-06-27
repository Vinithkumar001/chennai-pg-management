import { useState, useEffect, useCallback } from 'react'
import { get, post, patch, del } from '@/lib/api'
import { DataTable, StatusBadge, PageHeader } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Plus, BedDouble, Pencil, Trash2 } from 'lucide-react'

export function RoomsPanel() {
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [properties, setProperties] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [propertyFilter, setPropertyFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ roomNumber: '', roomType: 'SHARING', floor: 1, capacity: 2, rentAmount: 5000, depositAmount: 10000, isAC: false, hasAttachedBathroom: false, propertyId: '' })

  const loadProps = async () => {
    const res = await get('/properties?limit=100')
    if (res.ok) setProperties(res.data?.items || [])
  }

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '15' })
    if (search) params.set('search', search)
    if (propertyFilter) params.set('propertyId', propertyFilter)
    if (typeFilter) params.set('roomType', typeFilter)
    const res = await get(`/rooms?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, search, propertyFilter, typeFilter])

  useEffect(() => { loadProps() }, [])
  useEffect(() => { load() }, [load])

  const handleSave = async () => {
    if (editing) { await patch(`/rooms/${editing.id}`, form) }
    else { await post('/rooms', form) }
    setDialogOpen(false); setEditing(null); load()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Delete this room?')) { await del(`/rooms/${id}`); load() }
  }

  const openEdit = (item: any) => {
    setEditing(item)
    setForm({ roomNumber: item.roomNumber, roomType: item.roomType, floor: item.floor, capacity: item.capacity, rentAmount: item.rentAmount, depositAmount: item.depositAmount, isAC: item.isAC, hasAttachedBathroom: item.hasAttachedBathroom, propertyId: item.propertyId })
    setDialogOpen(true)
  }

  const openNew = () => {
    setEditing(null)
    setForm({ roomNumber: '', roomType: 'SHARING', floor: 1, capacity: 2, rentAmount: 5000, depositAmount: 10000, isAC: false, hasAttachedBathroom: false, propertyId: properties[0]?.id || '' })
    setDialogOpen(true)
  }

  const columns = [
    { key: 'roomNumber', label: 'Room #', render: (item: any) => <span className="font-mono font-medium">{item.roomNumber}</span> },
    { key: 'property', label: 'Property', render: (item: any) => <span>{item.property?.name}</span> },
    { key: 'roomType', label: 'Type', render: (item: any) => <Badge variant="outline">{item.roomType}</Badge> },
    { key: 'floor', label: 'Floor', render: (item: any) => <span>F{item.floor}</span> },
    { key: 'capacity', label: 'Capacity', render: (item: any) => <span>{item.occupied}/{item.capacity} beds</span> },
    { key: 'rent', label: 'Rent', render: (item: any) => <span className="font-medium">₹{item.rentAmount?.toLocaleString('en-IN')}</span> },
    { key: 'amenities', label: 'Features', render: (item: any) => (
      <div className="flex gap-1">{item.isAC && <Badge className="text-[10px] bg-blue-100 text-blue-700">AC</Badge>}{item.hasAttachedBathroom && <Badge className="text-[10px] bg-green-100 text-green-700">Bath</Badge>}</div>
    )},
    { key: 'status', label: 'Status', render: (item: any) => {
      const available = item.capacity - item.occupied
      return available > 0 ? <Badge className="bg-emerald-100 text-emerald-700">{available} vacant</Badge> : <Badge className="bg-red-100 text-red-700">Full</Badge>
    }},
  ]

  return (
    <div>
      <PageHeader title="Room Management" subtitle={`${data.total} rooms across all properties`}>
        <Button onClick={openNew} className="bg-orange-600 hover:bg-orange-700"><Plus className="h-4 w-4 mr-1" /> Add Room</Button>
      </PageHeader>
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading}
        onPageChange={setPage} search={search} onSearchChange={(s) => { setSearch(s); setPage(1) }} searchPlaceholder="Search rooms..."
        filters={[
          { key: 'property', label: 'Property', options: properties.map(p => ({ value: p.id, label: p.name })) },
          { key: 'roomType', label: 'Type', options: [{ value: 'SINGLE', label: 'Single' }, { value: 'DOUBLE', label: 'Double' }, { value: 'TRIPLE', label: 'Triple' }, { value: 'SHARING', label: 'Sharing' }] },
        ]}
        activeFilters={{ property: propertyFilter, roomType: typeFilter }}
        onFilterChange={(k, v) => { k === 'property' ? setPropertyFilter(v) : setTypeFilter(v); setPage(1) }}
        onClearFilters={() => { setPropertyFilter(''); setTypeFilter(''); setSearch(''); setPage(1) }}
        actions={(item: any) => (
          <div className="flex gap-1 justify-end">
            <Button variant="ghost" size="sm" onClick={() => openEdit(item)}><Pencil className="h-3.5 w-3.5" /></Button>
            <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700" onClick={() => handleDelete(item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
        )}
        emptyMessage="No rooms found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Room' : 'Add Room'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Room Number *</Label><Input value={form.roomNumber} onChange={e => setForm(f => ({ ...f, roomNumber: e.target.value }))} placeholder="e.g. 101A" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Room Type</Label><Select value={form.roomType} onValueChange={v => setForm(f => ({ ...f, roomType: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="SINGLE">Single</SelectItem><SelectItem value="DOUBLE">Double</SelectItem><SelectItem value="TRIPLE">Triple</SelectItem><SelectItem value="SHARING">Sharing</SelectItem></SelectContent></Select></div>
              <div className="space-y-2"><Label>Floor</Label><Input type="number" value={form.floor} onChange={e => setForm(f => ({ ...f, floor: Number(e.target.value) }))} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Capacity</Label><Input type="number" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: Number(e.target.value) }))} min={1} /></div>
              <div className="space-y-2"><Label>Rent (₹/mo)</Label><Input type="number" value={form.rentAmount} onChange={e => setForm(f => ({ ...f, rentAmount: Number(e.target.value) }))} /></div>
              <div className="space-y-2"><Label>Deposit (₹)</Label><Input type="number" value={form.depositAmount} onChange={e => setForm(f => ({ ...f, depositAmount: Number(e.target.value) }))} /></div>
            </div>
            {properties.length > 0 && (
              <div className="space-y-2"><Label>Property</Label>
                <Select value={form.propertyId} onValueChange={v => setForm(f => ({ ...f, propertyId: v }))}><SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{properties.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="flex gap-6">
              <div className="flex items-center gap-2"><Switch checked={form.isAC} onCheckedChange={v => setForm(f => ({ ...f, isAC: v }))} /><Label>AC</Label></div>
              <div className="flex items-center gap-2"><Switch checked={form.hasAttachedBathroom} onCheckedChange={v => setForm(f => ({ ...f, hasAttachedBathroom: v }))} /><Label>Attached Bath</Label></div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
              <Button onClick={handleSave} className="flex-1 bg-orange-600 hover:bg-orange-700" disabled={!form.roomNumber || !form.propertyId}>{editing ? 'Update' : 'Create'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
