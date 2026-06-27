import { useState, useEffect, useCallback } from 'react'
import { get, post, patch, del } from '@/lib/api'
import { DataTable, StatusBadge, PageHeader, EmptyState } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Plus, Building2, MapPin, BedDouble, Pencil, Eye, Trash2 } from 'lucide-react'

export function PropertiesPanel({ onNavigate }: { onNavigate?: (p: string) => void }) {
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [genderFilter, setGenderFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ name: '', description: '', address: '', city: 'Chennai', area: '', pincode: '', landmark: '', propertyType: 'PG', gender: 'COED', isFeatured: false })

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '10' })
    if (search) params.set('search', search)
    if (genderFilter) params.set('gender', genderFilter)
    if (typeFilter) params.set('type', typeFilter)
    const res = await get(`/properties?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, search, genderFilter, typeFilter])

  useEffect(() => { load() }, [load])

  const handleSave = async () => {
    if (editing) {
      await patch(`/properties/${editing.id}`, form)
    } else {
      await post('/properties', form)
    }
    setDialogOpen(false); setEditing(null); load()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Delete this property?')) { await del(`/properties/${id}`); load() }
  }

  const openEdit = (item: any) => {
    setEditing(item)
    setForm({ name: item.name, description: item.description || '', address: item.address, city: item.city, area: item.area || '', pincode: item.pincode || '', landmark: item.landmark || '', propertyType: item.propertyType, gender: item.gender, isFeatured: item.isFeatured })
    setDialogOpen(true)
  }

  const openNew = () => { setEditing(null); setForm({ name: '', description: '', address: '', city: 'Chennai', area: '', pincode: '', landmark: '', propertyType: 'PG', gender: 'COED', isFeatured: false }); setDialogOpen(true) }

  const columns = [
    { key: 'name', label: 'Property', render: (item: any) => (
      <div className="flex items-center gap-3">
        <img src={item.coverImage || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=100&h=100&fit=crop'} alt="" className="w-10 h-10 rounded-lg object-cover" />
        <div><p className="font-medium">{item.name}</p><p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{item.area}</p></div>
      </div>
    )},
    { key: 'type', label: 'Type', render: (item: any) => <Badge variant="outline">{item.propertyType}</Badge> },
    { key: 'gender', label: 'Gender', render: (item: any) => <Badge variant="outline">{item.gender === 'MALE' ? "Men's" : item.gender === 'FEMALE' ? "Ladies" : "Co-ed"}</Badge> },
    { key: 'rooms', label: 'Rooms/Beds', render: (item: any) => <span>{item.totalRooms} rooms · <span className="text-emerald-600 font-medium">{item.totalBeds - item.occupiedBeds}</span>/{item.totalBeds} vacant</span> },
    { key: 'featured', label: 'Featured', render: (item: any) => item.isFeatured ? <Badge className="bg-yellow-100 text-yellow-700">★</Badge> : <span className="text-muted-foreground">—</span> },
  ]

  return (
    <div>
      <PageHeader title="Properties" subtitle={`${data.total} total properties`}>
        <Button onClick={openNew} className="bg-orange-600 hover:bg-orange-700"><Plus className="h-4 w-4 mr-1" /> Add Property</Button>
      </PageHeader>
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading}
        onPageChange={setPage} search={search} onSearchChange={(s) => { setSearch(s); setPage(1) }} searchPlaceholder="Search properties..."
        filters={[
          { key: 'gender', label: 'Gender', options: [{ value: 'MALE', label: "Men's" }, { value: 'FEMALE', label: "Ladies" }, { value: 'COED', label: 'Co-ed' }] },
          { key: 'type', label: 'Type', options: [{ value: 'PG', label: 'PG' }, { value: 'HOSTEL', label: 'Hostel' }, { value: 'APARTMENT', label: 'Apartment' }] },
        ]}
        activeFilters={{ gender: genderFilter, type: typeFilter }}
        onFilterChange={(k, v) => { k === 'gender' ? setGenderFilter(v) : setTypeFilter(v); setPage(1) }}
        onClearFilters={() => { setGenderFilter(''); setTypeFilter(''); setSearch(''); setPage(1) }}
        actions={(item: any) => (
          <div className="flex gap-1 justify-end">
            <Button variant="ghost" size="sm" onClick={() => openEdit(item)}><Pencil className="h-3.5 w-3.5" /></Button>
            <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700" onClick={() => handleDelete(item.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
        )}
        emptyMessage="No properties found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Property' : 'Add Property'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Property Name *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Sunshine PG" /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} /></div>
            <div className="space-y-2"><Label>Address *</Label><Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Area *</Label><Input value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} placeholder="T. Nagar" /></div>
              <div className="space-y-2"><Label>Pincode</Label><Input value={form.pincode} onChange={e => setForm(f => ({ ...f, pincode: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Landmark</Label><Input value={form.landmark} onChange={e => setForm(f => ({ ...f, landmark: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Type</Label><Select value={form.propertyType} onValueChange={v => setForm(f => ({ ...f, propertyType: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PG">PG</SelectItem><SelectItem value="HOSTEL">Hostel</SelectItem><SelectItem value="APARTMENT">Apartment</SelectItem></SelectContent></Select></div>
              <div className="space-y-2"><Label>Gender</Label><Select value={form.gender} onValueChange={v => setForm(f => ({ ...f, gender: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MALE">Men's</SelectItem><SelectItem value="FEMALE">Ladies</SelectItem><SelectItem value="COED">Co-ed</SelectItem></SelectContent></Select></div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.isFeatured} onCheckedChange={v => setForm(f => ({ ...f, isFeatured: v }))} />
              <Label>Featured Property</Label>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">Cancel</Button>
              <Button onClick={handleSave} className="flex-1 bg-orange-600 hover:bg-orange-700" disabled={!form.name || !form.address}>{editing ? 'Update' : 'Create'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
