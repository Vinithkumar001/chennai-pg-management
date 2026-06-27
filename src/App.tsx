import { useState, useEffect } from 'react'
import { getUser, clearAuth, get } from '@/lib/api'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthPage } from '@/components/auth/AuthPage'
import { PublicSite } from '@/components/public/PublicSite'
import { AdminDashboard } from '@/components/admin/AdminDashboard'
import { PropertiesPanel } from '@/components/admin/PropertiesPanel'
import { RoomsPanel } from '@/components/admin/RoomsPanel'
import { BookingsPanel } from '@/components/admin/BookingsPanel'
import { PaymentsPanel } from '@/components/admin/PaymentsPanel'
import { ComplaintsPanel } from '@/components/admin/ComplaintsPanel'
import { UsersPanel } from '@/components/admin/UsersPanel'
import { AuditLogPanel } from '@/components/admin/AuditLogPanel'
import { ReportsPanel } from '@/components/admin/ReportsPanel'
import { NotificationsPanel } from '@/components/shared/NotificationsPanel'
import { TenantDashboard } from '@/components/tenant/TenantDashboard'
import { TenantBookingsPanel } from '@/components/tenant/TenantBookingsPanel'
import { TenantPaymentsPanel } from '@/components/tenant/TenantPaymentsPanel'
import { TenantComplaintsPanel } from '@/components/tenant/TenantComplaintsPanel'
import { ProfilePanel } from '@/components/tenant/ProfilePanel'

export default function App() {
  const [user, setUser] = useState<any>(getUser())
  const [page, setPage] = useState(user ? 'dashboard' : 'public')
  const [view, setView] = useState<'app' | 'auth' | 'public'>(user ? 'app' : 'public')

  const handleAuth = () => {
    setUser(getUser())
    setView('app')
    setPage('dashboard')
  }

  const handleLogout = () => {
    clearAuth()
    setUser(null)
    setView('public')
    setPage('public')
  }

  const handleNavigate = (p: string) => setPage(p)

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return user?.role === 'TENANT' ? <TenantDashboard /> : <AdminDashboard onNavigate={handleNavigate} />
      case 'properties': return <PropertiesPanel onNavigate={handleNavigate} />
      case 'rooms': return <RoomsPanel />
      case 'bookings': return <BookingsPanel />
      case 'payments': return <PaymentsPanel />
      case 'complaints': return <ComplaintsPanel />
      case 'users': return <UsersPanel />
      case 'audit': return <AuditLogPanel />
      case 'reports': return <ReportsPanel />
      case 'notifications-center': return <NotificationsPanel />
      case 'my-bookings': return <TenantBookingsPanel />
      case 'my-payments': return <TenantPaymentsPanel />
      case 'my-complaints': return <TenantComplaintsPanel />
      case 'my-profile': return <ProfilePanel />
      default: return user?.role === 'TENANT' ? <TenantDashboard /> : <AdminDashboard onNavigate={handleNavigate} />
    }
  }

  if (view === 'public') {
    return <PublicSite onNavigateToLogin={() => setView('auth')} />
  }

  if (view === 'auth') {
    return <AuthPage onAuth={handleAuth} />
  }

  return (
    <AppLayout currentPage={page} onNavigate={handleNavigate} onLogout={handleLogout}>
      {renderPage()}
    </AppLayout>
  )
}
