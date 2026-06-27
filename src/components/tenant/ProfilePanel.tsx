import { useState, useEffect } from 'react'
import { get, patch } from '@/lib/api'
import { getUser, setAuth } from '@/lib/api'
import { PageHeader } from '@/components/shared/DataTable'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { UserCircle, CheckCircle } from 'lucide-react'

export function ProfilePanel() {
  const user = getUser()
  const [form, setForm] = useState({ name: '', phone: '', email: '' })
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) setForm({ name: user.name || '', phone: user.phone || '', email: user.email || '' })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    await patch(`/users/${user.id}`, { name: form.name, phone: form.phone })
    setAuth(user.token || '', { ...user, ...form })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const roleColor: Record<string, string> = { ADMIN: 'bg-red-100 text-red-700', OWNER: 'bg-blue-100 text-blue-700', TENANT: 'bg-emerald-100 text-emerald-700' }

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="My Profile" />

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4 mb-6">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-orange-100 text-orange-700 text-xl font-bold">{user?.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-xl font-bold">{user?.name}</h2>
              <p className="text-muted-foreground">{user?.email}</p>
              <Badge className={`mt-1 ${roleColor[user?.role || 'TENANT']}`}>{user?.role}</Badge>
            </div>
          </div>

          <Separator className="mb-6" />

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={form.email} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone number" />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Button onClick={handleSave} className="bg-orange-600 hover:bg-orange-700" disabled={saving}>
                {saved ? <><CheckCircle className="h-4 w-4 mr-1" /> Saved!</> : 'Save Changes'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
