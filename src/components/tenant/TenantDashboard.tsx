import { useState, useEffect } from 'react'
import { get } from '@/lib/api'
import { StatCard, StatusBadge } from '@/components/shared/DataTable'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CalendarCheck, CreditCard, AlertCircle, IndianRupee, Clock } from 'lucide-react'

export function TenantDashboard() {
  const [bookings, setBookings] = useState<any[]>([])
  const [payments, setPayments] = useState<any[]>([])
  const [complaints, setComplaints] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const [b, p, c] = await Promise.all([
        get('/bookings?limit=5'),
        get('/payments?limit=5'),
        get('/complaints?limit=5'),
      ])
      if (b.ok) setBookings(b.data?.items || [])
      if (p.ok) setPayments(p.data?.items || [])
      if (c.ok) setComplaints(c.data?.items || [])
      setLoading(false)
    }
    load()
  }, [])

  const activeBookings = bookings.filter(b => b.status === 'ACTIVE')
  const pendingPayments = payments.filter(p => p.status === 'PENDING')
  const openComplaints = complaints.filter(c => c.status === 'OPEN' || c.status === 'IN_PROGRESS')

  if (loading) {
    return <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Card key={i} className="animate-pulse"><CardContent className="p-4"><div className="h-16 bg-muted rounded" /></CardContent></Card>)}</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Dashboard</h1>
        <p className="text-muted-foreground">Welcome to your tenant portal</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Bookings" value={activeBookings.length} icon={CalendarCheck} color="text-emerald-600" />
        <StatCard title="Pending Payments" value={pendingPayments.length} icon={CreditCard} color="text-amber-600" subtitle={`₹${pendingPayments.reduce((s, p) => s + (p.amount || 0), 0).toLocaleString('en-IN')}`} />
        <StatCard title="Open Complaints" value={openComplaints.length} icon={AlertCircle} color="text-red-600" />
        <StatCard title="Total Paid" value={`₹${payments.filter(p => p.status === 'COMPLETED').reduce((s, p) => s + (p.amount || 0), 0).toLocaleString('en-IN')}`} icon={IndianRupee} color="text-blue-600" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">My Bookings</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {bookings.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No bookings yet</p> : bookings.map(b => (
              <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{b.property?.name}</p>
                  <p className="text-xs text-muted-foreground">Room {b.room?.roomNumber} · ₹{b.monthlyRent?.toLocaleString('en-IN')}/mo</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent Payments</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {payments.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No payments yet</p> : payments.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">₹{p.amount?.toLocaleString('en-IN')} — {p.paymentType}</p>
                  <p className="text-xs text-muted-foreground">{p.paymentMethod} · {p.paidDate ? new Date(p.paidDate).toLocaleDateString('en-IN') : 'Not paid'}</p>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">My Complaints</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {complaints.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No complaints filed</p> : complaints.map(c => (
            <div key={c.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium">{c.subject}</p>
                <p className="text-xs text-muted-foreground">{c.category} · {new Date(c.createdAt).toLocaleDateString('en-IN')}</p>
              </div>
              <StatusBadge status={c.status} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
