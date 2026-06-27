import { useState } from 'react'
import { post, setAuth } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Building2, Loader2 } from 'lucide-react'

interface AuthPageProps { onAuth: () => void }

export function AuthPage({ onAuth }: AuthPageProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [registerForm, setRegisterForm] = useState({ email: '', password: '', name: '', phone: '', role: 'TENANT' })

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    const res = await post('/auth/login', loginForm)
    setLoading(false)
    if (!res.ok) { setError(res.error || 'Login failed'); return }
    setAuth(res.data.token, res.data.user)
    onAuth()
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    const res = await post('/auth/register', registerForm)
    setLoading(false)
    if (!res.ok) { setError(res.error || 'Registration failed'); return }
    setAuth(res.data.token, res.data.user)
    onAuth()
  }

  const handleSeed = async () => {
    setLoading(true); setError('')
    const res = await post('/seed', {})
    setLoading(false)
    if (res.ok) {
      setLoginForm({ email: 'admin@chennaipg.com', password: 'admin123' })
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white font-bold text-2xl mx-auto shadow-lg">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold">Chennai PG Management</h1>
          <p className="text-muted-foreground">Find your perfect paying guest accommodation</p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Sign In</TabsTrigger>
            <TabsTrigger value="register">Sign Up</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card>
              <CardHeader>
                <CardTitle>Welcome back</CardTitle>
                <CardDescription>Sign in to your account</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" required value={loginForm.email} onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input type="password" required value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))} placeholder="••••••••" />
                  </div>
                  {error && <p className="text-sm text-red-500">{error}</p>}
                  <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Sign In
                  </Button>
                </form>
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs text-center text-muted-foreground mb-2">Demo accounts (click Seed first if empty)</p>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <button onClick={() => setLoginForm({ email: 'admin@chennaipg.com', password: 'admin123' })} className="p-2 rounded bg-red-50 hover:bg-red-100 text-red-700 font-medium">Admin</button>
                    <button onClick={() => setLoginForm({ email: 'owner@chennaipg.com', password: 'owner123' })} className="p-2 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium">Owner</button>
                    <button onClick={() => setLoginForm({ email: 'tenant@chennaipg.com', password: 'tenant123' })} className="p-2 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium">Tenant</button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card>
              <CardHeader>
                <CardTitle>Create account</CardTitle>
                <CardDescription>Join Chennai PG today</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input required value={registerForm.name} onChange={e => setRegisterForm(f => ({ ...f, name: e.target.value }))} placeholder="John Doe" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" required value={registerForm.email} onChange={e => setRegisterForm(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input value={registerForm.phone} onChange={e => setRegisterForm(f => ({ ...f, phone: e.target.value }))} placeholder="9876543210" />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input type="password" required value={registerForm.password} onChange={e => setRegisterForm(f => ({ ...f, password: e.target.value }))} placeholder="••••••••" />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={registerForm.role} onValueChange={v => setRegisterForm(f => ({ ...f, role: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TENANT">Tenant</SelectItem>
                        <SelectItem value="OWNER">Property Owner</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {error && <p className="text-sm text-red-500">{error}</p>}
                  <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create Account
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Button variant="outline" className="w-full" onClick={handleSeed} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Load Demo Data
        </Button>
      </div>
    </div>
  )
}
