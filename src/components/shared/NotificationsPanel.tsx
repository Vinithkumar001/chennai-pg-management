import { useState, useEffect, useCallback } from 'react'
import { get, patch, post } from '@/lib/api'
import { PageHeader, EmptyState } from '@/components/shared/DataTable'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Bell, CheckCheck, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

export function NotificationsPanel() {
  const [data, setData] = useState<any>({ items: [], unread: 0 })
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const res = await get('/notifications')
    if (res.ok) setData(res.data)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const markRead = async (id: string) => {
    await patch(`/notifications/${id}/read`)
    load()
  }

  const markAllRead = async () => {
    await post('/notifications/read-all', {})
    load()
  }

  const typeIcon = (type: string) => {
    const m: Record<string, any> = { INFO: Info, SUCCESS: CheckCircle, WARNING: AlertTriangle, ERROR: XCircle, BOOKING: CheckCircle, PAYMENT: Bell, COMPLAINT: AlertTriangle }
    return m[type] || Info
  }

  const typeColor = (type: string) => {
    const m: Record<string, string> = { INFO: 'text-blue-500', SUCCESS: 'text-emerald-500', WARNING: 'text-amber-500', ERROR: 'text-red-500', BOOKING: 'text-indigo-500', PAYMENT: 'text-purple-500', COMPLAINT: 'text-orange-500' }
    return m[type] || 'text-gray-500'
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" subtitle={`${data.unread} unread`}>
        {data.unread > 0 && (
          <Button variant="outline" onClick={markAllRead}><CheckCheck className="h-4 w-4 mr-1" /> Mark All Read</Button>
        )}
      </PageHeader>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Card key={i} className="animate-pulse"><CardContent className="p-4"><div className="h-12 bg-muted rounded" /></CardContent></Card>)}
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" />
      ) : (
        <div className="space-y-2">
          {data.items.map((n: any) => {
            const Icon = typeIcon(n.type)
            return (
              <Card key={n.id} className={cn("transition-colors cursor-pointer", !n.isRead && "border-orange-200 bg-orange-50/50 hover:bg-orange-50")} onClick={() => !n.isRead && markRead(n.id)}>
                <CardContent className="p-4 flex items-start gap-3">
                  <div className={cn("mt-0.5", typeColor(n.type))}><Icon className="h-5 w-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{n.title}</p>
                      {!n.isRead && <Badge className="h-5 text-[10px] bg-orange-500">New</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleString('en-IN')}</p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
