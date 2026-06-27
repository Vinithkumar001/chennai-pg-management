import { useState, useEffect } from 'react'
import { get } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader, StatusBadge } from '@/components/shared/DataTable'
import { Badge } from '@/components/ui/badge'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell, AreaChart, Area } from 'recharts'
import { TrendingUp, IndianRupee, CalendarCheck, AlertCircle } from 'lucide-react'

export function ReportsPanel() {
  const [summary, setSummary] = useState<any>(null)
  const [monthlyRevenue, setMonthlyRevenue] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const [s, m] = await Promise.all([get('/reports/summary'), get('/reports/monthly-revenue')])
      if (s.ok) setSummary(s.data)
      if (m.ok) setMonthlyRevenue(m.data || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" /></div>

  const bookingData = (summary?.bookingStats || []).map((b: any) => ({ name: b.status, value: b._count }))
  const COLORS = { PENDING: '#f59e0b', CONFIRMED: '#6366f1', ACTIVE: '#22c55e', COMPLETED: '#3b82f6', CANCELLED: '#ef4444' }

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Analytics" subtitle="Comprehensive insights into your PG business" />

      {/* Monthly Revenue */}
      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><IndianRupee className="h-4 w-4" /> Monthly Revenue (12 Months)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: any) => [`₹${Number(v).toLocaleString('en-IN')}`, '']} />
              <Legend />
              <Area type="monotone" dataKey="rent" stackId="1" stroke="#f97316" fill="#fed7aa" name="Rent" />
              <Area type="monotone" dataKey="deposit" stackId="1" stroke="#3b82f6" fill="#bfdbfe" name="Deposit" />
              <Area type="monotone" dataKey="other" stackId="1" stroke="#8b5cf6" fill="#ddd6fe" name="Other" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Booking Status Distribution */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><CalendarCheck className="h-4 w-4" /> Booking Status</CardTitle></CardHeader>
          <CardContent>
            {bookingData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={bookingData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" nameKey="name">
                    {bookingData.map((entry: any) => <Cell key={entry.name} fill={COLORS[entry.name as keyof typeof COLORS] || '#9ca3af'} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-muted-foreground py-8">No data</p>}
          </CardContent>
        </Card>

        {/* Payment Status */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><IndianRupee className="h-4 w-4" /> Payment Status</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(summary?.paymentStats || []).map((p: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium">{p.paymentType} — {p.status}</p>
                    <p className="text-xs text-muted-foreground">{p._count} payments</p>
                  </div>
                  <p className="font-bold">₹{(p._sum.amount || 0).toLocaleString('en-IN')}</p>
                </div>
              ))}
              {(!summary?.paymentStats || summary.paymentStats.length === 0) && <p className="text-center text-muted-foreground py-8">No payment data</p>}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Recent Bookings</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(summary?.recentBookings || []).map((b: any) => (
                <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 text-xs font-bold">{b.tenant?.name?.charAt(0)}</div>
                    <div>
                      <p className="text-sm font-medium">{b.tenant?.name}</p>
                      <p className="text-xs text-muted-foreground">{b.property?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={b.status} />
                    <p className="text-xs text-muted-foreground mt-1">₹{b.monthlyRent?.toLocaleString('en-IN')}/mo</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
