import { useState, useEffect, useCallback } from 'react'
import { get, patch } from '@/lib/api'
import { DataTable, StatusBadge, PageHeader } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Users } from 'lucide-react'

export function UsersPanel() {
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '15' })
    if (search) params.set('search', search)
    if (roleFilter) params.set('role', roleFilter)
    const res = await get(`/users?${params}`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page, search, roleFilter])

  useEffect(() => { load() }, [load])

  const toggleActive = async (id: string, isActive: boolean) => {
    await patch(`/users/${id}`, { isActive })
    load()
  }

  const roleColor = (r: string) => {
    const m: Record<string, string> = { ADMIN: 'bg-red-100 text-red-700', OWNER: 'bg-blue-100 text-blue-700', TENANT: 'bg-emerald-100 text-emerald-700' }
    return m[r] || ''
  }

  const columns = [
    { key: 'name', label: 'User', render: (item: any) => (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 font-bold text-xs">{item.name?.charAt(0) || '?'}</div>
        <div><p className="font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{item.email}</p></div>
      </div>
    )},
    { key: 'phone', label: 'Phone', render: (item: any) => <span>{item.phone || '—'}</span> },
    { key: 'role', label: 'Role', render: (item: any) => <Badge className={roleColor(item.role)}>{item.role}</Badge> },
    { key: 'active', label: 'Active', render: (item: any) => <Switch checked={item.isActive} onCheckedChange={(v) => toggleActive(item.id, v)} /> },
    { key: 'joined', label: 'Joined', render: (item: any) => <span className="text-sm">{new Date(item.createdAt).toLocaleDateString('en-IN')}</span> },
  ]

  return (
    <div>
      <PageHeader title="User Management" subtitle={`${data.total} registered users`} />
      <DataTable
        columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading}
        onPageChange={setPage} search={search} onSearchChange={(s) => { setSearch(s); setPage(1) }} searchPlaceholder="Search users..."
        filters={[{ key: 'role', label: 'Role', options: [{ value: 'ADMIN', label: 'Admin' }, { value: 'OWNER', label: 'Owner' }, { value: 'TENANT', label: 'Tenant' }] }]}
        activeFilters={{ role: roleFilter }}
        onFilterChange={(k, v) => { setRoleFilter(v); setPage(1) }}
        onClearFilters={() => { setRoleFilter(''); setSearch(''); setPage(1) }}
        emptyMessage="No users found"
      />
    </div>
  )
}
