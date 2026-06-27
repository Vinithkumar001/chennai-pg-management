import { useState } from 'react'
import { ChevronLeft, ChevronRight, Search, Filter, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/cn'

interface Column<T> {
  key: string
  label: string
  render?: (item: T) => React.ReactNode
  className?: string
  hideOnMobile?: boolean
}

interface FilterOption {
  key: string
  label: string
  options: { value: string; label: string }[]
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  total?: number
  page?: number
  limit?: number
  pages?: number
  onPageChange?: (page: number) => void
  search?: string
  onSearchChange?: (s: string) => void
  searchPlaceholder?: string
  filters?: FilterOption[]
  activeFilters?: Record<string, string>
  onFilterChange?: (key: string, value: string) => void
  onClearFilters?: () => void
  emptyMessage?: string
  loading?: boolean
  actions?: (item: T) => React.ReactNode
}

export function DataTable<T extends { id?: string }>({
  columns, data, total = 0, page = 1, limit = 20, pages = 1,
  onPageChange, search = '', onSearchChange, searchPlaceholder = 'Search...',
  filters = [], activeFilters = {}, onFilterChange, onClearFilters,
  emptyMessage = 'No data found', loading, actions,
}: DataTableProps<T>) {
  const [localSearch, setLocalSearch] = useState(search)

  const handleSearch = (v: string) => {
    setLocalSearch(v)
    onSearchChange?.(v)
  }

  const hasFilters = Object.values(activeFilters).some(v => v)

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        {onSearchChange && (
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              value={localSearch}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        )}
        <div className="flex gap-2 flex-wrap">
          {filters.map(f => (
            <Select key={f.key} value={activeFilters[f.key] || ''} onValueChange={(v) => onFilterChange?.(f.key, v === 'all' ? '' : v)}>
              <SelectTrigger className="w-[140px]">
                <Filter className="h-3 w-3 mr-1" />
                <SelectValue placeholder={f.label} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All {f.label}</SelectItem>
                {f.options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          ))}
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={onClearFilters}>
              <X className="h-3 w-3 mr-1" /> Clear
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  {columns.map(col => (
                    <th key={col.key} className={cn("px-4 py-3 text-left font-medium text-muted-foreground", col.className, col.hideOnMobile && "hidden md:table-cell")}>
                      {col.label}
                    </th>
                  ))}
                  {actions && <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b animate-pulse">
                      {columns.map(col => <td key={col.key} className="px-4 py-3"><div className="h-4 bg-muted rounded w-20" /></td>)}
                      {actions && <td className="px-4 py-3"><div className="h-4 bg-muted rounded w-16 ml-auto" /></td>}
                    </tr>
                  ))
                ) : data.length === 0 ? (
                  <tr><td colSpan={columns.length + (actions ? 1 : 0)} className="px-4 py-12 text-center text-muted-foreground">{emptyMessage}</td></tr>
                ) : (
                  data.map((item, i) => (
                    <tr key={(item as any).id || i} className="border-b hover:bg-muted/30 transition-colors">
                      {columns.map(col => (
                        <td key={col.key} className={cn("px-4 py-3", col.className, col.hideOnMobile && "hidden md:table-cell")}>
                          {col.render ? col.render(item) : String((item as any)[col.key] ?? '')}
                        </td>
                      ))}
                      {actions && <td className="px-4 py-3 text-right">{actions(item)}</td>}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: Math.min(5, pages) }, (_, i) => {
              const start = Math.max(1, Math.min(page - 2, pages - 4))
              const p = start + i
              if (p > pages) return null
              return (
                <Button key={p} variant={p === page ? 'default' : 'outline'} size="sm" onClick={() => onPageChange?.(p)} className="w-9">
                  {p}
                </Button>
              )
            })}
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPageChange?.(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    COMPLETED: 'bg-blue-100 text-blue-700 border-blue-200',
    CONFIRMED: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    PENDING: 'bg-amber-100 text-amber-700 border-amber-200',
    CANCELLED: 'bg-red-100 text-red-700 border-red-200',
    OPEN: 'bg-orange-100 text-orange-700 border-orange-200',
    IN_PROGRESS: 'bg-blue-100 text-blue-700 border-blue-200',
    RESOLVED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    CLOSED: 'bg-gray-100 text-gray-700 border-gray-200',
    VACANT: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    OCCUPIED: 'bg-red-100 text-red-700 border-red-200',
    RESERVED: 'bg-amber-100 text-amber-700 border-amber-200',
    MAINTENANCE: 'bg-purple-100 text-purple-700 border-purple-200',
    FAILED: 'bg-red-100 text-red-700 border-red-200',
    REFUNDED: 'bg-gray-100 text-gray-700 border-gray-200',
  }
  return <Badge variant="outline" className={cn("text-xs font-medium", map[status] || 'bg-gray-100 text-gray-700')}>{status.replace(/_/g, ' ')}</Badge>
}

export function StatCard({ title, value, icon: Icon, color = 'text-blue-600', subtitle, trend }: {
  title: string; value: string | number; icon: any; color?: string; subtitle?: string; trend?: { value: number; positive: boolean }
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
            {trend && (
              <p className={cn("text-xs font-medium", trend.positive ? "text-emerald-600" : "text-red-600")}>
                {trend.positive ? '↑' : '↓'} {Math.abs(trend.value)}%
              </p>
            )}
          </div>
          <div className={cn("p-2.5 rounded-lg bg-muted/50", color)}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: any; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="p-4 rounded-full bg-muted mb-4"><Icon className="h-8 w-8 text-muted-foreground" /></div>
      <h3 className="text-lg font-medium mb-1">{title}</h3>
      {description && <p className="text-sm text-muted-foreground max-w-md mb-4">{description}</p>}
      {action}
    </div>
  )
}
