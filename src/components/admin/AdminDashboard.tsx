import { useState, useEffect } from 'react'
import { get } from '@/lib/api'
import { StatCard, StatusBadge } from '@/components/shared/DataTable'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, BedDouble, CalendarCheck, CreditCard, AlertCircle, Users, IndianRupee, TrendingUp, TrendingDown } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts'

interface DashboardProps { onNavigate: (page: string) => void }

export function AdminDashboard({ onNavigate }: DashboardProps) {
  const [stats, setStats] = useState<any>(null)
  const [revenueChart, setRevenueChart] = useState<any[]>([])
  const [complaintsChart, setComplaintsChart] = useState<any[]>([])
  const [occupancyChart, setOccupancyChart] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const [s, r, co, oc] = await Promise.all([
        get('/dashboard/stats'),
        get('/dashboard/revenue-chart'),
        get('/dashboard/complaints-chart'),
        get('/dashboard/occupancy-chart'),
      ])
      if (s.ok) setStats(s.data)
      if (r.ok) setRevenueChart(r.data || [])
      if (co.ok) setComplaintsChart(co.data || [])
      if (oc.ok) setOccupancyChart(oc.data || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="animate-pulse"><CardContent className="p-4"><div className="h-16 bg-muted rounded" /></CardContent></Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your PG management system</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Properties" value={stats?.totalProperties || 0} icon={Building2} color="text-orange-600" />
        <StatCard title="Total Beds" value={stats?.totalBeds || 0} icon={BedDouble} color="text-blue-600" subtitle={`${stats?.occupancyRate || 0}% occupied`} />
        <StatCard title="Active Bookings" value={stats?.activeBookings || 0} icon={CalendarCheck} color="text-emerald-600" />
        <StatCard title="Revenue" value={`₹${(stats?.totalRevenue || 0).toLocaleString('en-IN')}`} icon={IndianRupee} color="text-purple-600" />
        <StatCard title="Pending Payments" value={stats?.pendingCount || 0} icon={CreditCard} color="text-amber-600" subtitle={`₹${(stats?.pendingAmount || 0).toLocaleString('en-IN')}`} />
        <StatCard title="Open Complaints" value={stats?.openComplaints || 0} icon={AlertCircle} color="text-red-600" />
        <StatCard title="Total Users" value={stats?.totalUsers || 0} icon={Users} color="text-indigo-600" />
        <StatCard title="Vacancy Rate" value={`${stats?.vacancyRate || 0}%`} icon={TrendingUp} color="text-teal-600" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Revenue (Last 6 Months)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={revenueChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: any) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#f97316" fill="#fed7aa" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Complaints Status</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={complaintsChart} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value" nameKey="name">
                  {complaintsChart.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-2">
              {complaintsChart.map(c => (
                <div key={c.name} className="flex items-center gap-1.5 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.fill }} />
                  {c.name} ({c.value})
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Occupancy by Property</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={occupancyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="occupied" fill="#f97316" radius={[4, 4, 0, 0]} name="Occupied" />
                <Bar dataKey="vacancy" fill="#e5e7eb" radius={[4, 4, 0, 0]} name="Vacant" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
