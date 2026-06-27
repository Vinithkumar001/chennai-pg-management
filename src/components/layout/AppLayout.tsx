import { useState, useEffect, useCallback } from 'react'
import { getUser, clearAuth, get } from '@/lib/api'
import {
  Home, Building2, BedDouble, CalendarCheck, CreditCard, AlertCircle, Users,
  Bell, FileText, LogOut, Menu, X, ChevronDown, BarChart3, ClipboardList,
  Search, Settings, UserCircle, MapPin, Star, Shield, MessageSquare
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/cn'

interface LayoutProps {
  children: React.ReactNode
  currentPage: string
  onNavigate: (page: string) => void
  onLogout: () => void
}

const adminNav = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'properties', label: 'Properties', icon: Building2 },
  { id: 'rooms', label: 'Rooms', icon: BedDouble },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'complaints', label: 'Complaints', icon: AlertCircle },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'audit', label: 'Audit Logs', icon: ClipboardList },
]

const ownerNav = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'properties', label: 'My Properties', icon: Building2 },
  { id: 'rooms', label: 'Rooms', icon: BedDouble },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'complaints', label: 'Complaints', icon: AlertCircle },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
]

const tenantNav = [
  { id: 'dashboard', label: 'My Dashboard', icon: Home },
  { id: 'my-bookings', label: 'My Bookings', icon: CalendarCheck },
  { id: 'my-payments', label: 'My Payments', icon: CreditCard },
  { id: 'my-complaints', label: 'My Complaints', icon: AlertCircle },
  { id: 'notifications-center', label: 'Notifications', icon: Bell },
  { id: 'my-profile', label: 'My Profile', icon: UserCircle },
]

export function AppLayout({ children, currentPage, onNavigate, onLogout }: LayoutProps) {
  const user = getUser()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const navItems = user?.role === 'ADMIN' ? adminNav : user?.role === 'OWNER' ? ownerNav : tenantNav

  const fetchNotifications = useCallback(async () => {
    const res = await get<{ unread: number }>('/notifications')
    if (res.ok && res.data) setUnreadCount(res.data.unread)
  }, [])

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  const roleBadge = (role: string) => {
    const map: Record<string, string> = {
      ADMIN: 'bg-red-100 text-red-700',
      OWNER: 'bg-blue-100 text-blue-700',
      TENANT: 'bg-emerald-100 text-emerald-700',
    }
    return <Badge variant="outline" className={cn("text-[10px]", map[role])}>{role}</Badge>
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={cn(
        "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r flex flex-col transition-transform lg:transition-none",
        sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="h-16 flex items-center gap-3 px-4 border-b shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white font-bold text-sm">CP</div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm truncate">Chennai PG</h1>
            <p className="text-[10px] text-muted-foreground truncate">Management System</p>
          </div>
          <Button variant="ghost" size="sm" className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1 py-3">
          <nav className="space-y-1 px-3">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => { onNavigate(item.id); setSidebarOpen(false) }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  currentPage === item.id ? "bg-orange-50 text-orange-700" : "text-gray-600 hover:bg-gray-100"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            ))}
          </nav>
        </ScrollArea>

        <div className="p-3 border-t shrink-0">
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-orange-100 text-orange-700 text-xs font-bold">
                {user?.name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              {roleBadge(user?.role || 'TENANT')}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b flex items-center px-4 gap-4 shrink-0">
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex-1" />
          <Button variant="ghost" size="sm" className="relative" onClick={() => onNavigate('notifications-center')}>
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 w-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>
          <div className="relative">
            <Button variant="ghost" size="sm" className="gap-2" onClick={() => setDropdownOpen(!dropdownOpen)}>
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-orange-100 text-orange-700 text-xs">
                  {user?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:inline text-sm font-medium">{user?.name}</span>
              <ChevronDown className="h-3 w-3" />
            </Button>
            {dropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border z-50 py-1">
                  <div className="px-3 py-2 border-b">
                    <p className="text-sm font-medium">{user?.name}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <button onClick={() => { onNavigate('my-profile'); setDropdownOpen(false) }} className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-100">
                    <UserCircle className="h-4 w-4" /> Profile
                  </button>
                  <button onClick={onLogout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
