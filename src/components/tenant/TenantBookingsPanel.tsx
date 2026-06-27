import { useState, useEffect, useCallback } from 'react'
import { get, post } from '@/lib/api'
import { DataTable, StatusBadge, PageHeader } from '@/components/shared/DataTable'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export function TenantBookingsPanel() {
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await get(`/bookings?page=${page}&limit=10`)
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [page])

  useEffect(() => { load() }, [load])

  const columns = [
    { key: 'property', label: 'Property', render: (item: any) => <div><p className="font-medium">{item.property?.name}</p><p className="text-xs text-muted-foreground">{item.property?.area}</p></div> },
    { key: 'room', label: 'Room', render: (item: any) => <span>{item.room?.roomNumber} <Badge variant="outline" className="text-[10px] ml-1">{item.room?.roomType}</Badge></span> },
    { key: 'rent', label: 'Rent', render: (item: any) => <span className="font-medium">₹{item.monthlyRent?.toLocaleString('en-IN')}/mo</span> },
    { key: 'deposit', label: 'Deposit', render: (item: any) => <span>₹{item.securityDeposit?.toLocaleString('en-IN')}</span> },
    { key: 'checkIn', label: 'Check-in', render: (item: any) => <span>{item.checkInDate ? new Date(item.checkInDate).toLocaleDateString('en-IN') : '—'}</span> },
    { key: 'status', label: 'Status', render: (item: any) => <StatusBadge status={item.status} /> },
  ]

  return (
    <div>
      <PageHeader title="My Bookings" subtitle={`${data.total} bookings`} />
      <DataTable columns={columns} data={data.items || []} total={data.total} page={data.page} pages={data.pages} loading={loading} onPageChange={setPage} emptyMessage="No bookings yet" />
    </div>
  )
}
