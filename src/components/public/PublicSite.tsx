import { useState, useEffect } from 'react'
import { get } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Building2, MapPin, Star, Wifi as WifiIcon, Utensils, Car, Dumbbell, Shirt, Shield, Phone,
  Mail, Search, ChevronRight, Users, BedDouble, IndianRupee, ArrowRight, CheckCircle2
} from 'lucide-react'

interface PublicSiteProps { onNavigateToLogin: () => void }

const amenityIcons: Record<string, any> = { WIFI: WifiIcon, AC: Shield, FOOD: Utensils, LAUNDRY: Shirt, PARKING: Car, GYM: Dumbbell }

export function PublicSite({ onNavigateToLogin }: PublicSiteProps) {
  const [properties, setProperties] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [genderFilter, setGenderFilter] = useState('')
  const [areaFilter, setAreaFilter] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadProperties()
  }, [genderFilter, areaFilter])

  const loadProperties = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (genderFilter) params.set('gender', genderFilter)
    if (areaFilter) params.set('area', areaFilter)
    params.set('limit', '20')
    const res = await get(`/properties?${params}`)
    if (res.ok && res.data) setProperties(res.data.items || [])
    setLoading(false)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    loadProperties()
  }

  const areas = ['T. Nagar', 'Adyar', 'Velachery', 'Anna Nagar', 'Porur', 'OMR', 'Nungambakkam']

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-orange-600 via-red-600 to-orange-700 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-yellow-300 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 py-20 sm:py-28">
          <div className="max-w-2xl">
            <Badge className="bg-white/20 text-white border-white/30 mb-4">🏠 #1 PG Platform in Chennai</Badge>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4 leading-tight">
              Find Your Perfect <span className="text-yellow-300">Paying Guest</span> in Chennai
            </h1>
            <p className="text-lg text-orange-100 mb-8">
              Discover comfortable, affordable, and verified PG accommodations across Chennai's prime localities. From T. Nagar to OMR — your home away from home.
            </p>
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 bg-white/10 backdrop-blur-sm p-4 rounded-xl">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input placeholder="Search by name or area..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 bg-white text-gray-900" />
              </div>
              <Select value={genderFilter} onValueChange={setGenderFilter}>
                <SelectTrigger className="w-full sm:w-40 bg-white text-gray-900"><SelectValue placeholder="Gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Men's</SelectItem>
                  <SelectItem value="FEMALE">Ladies</SelectItem>
                  <SelectItem value="COED">Co-ed</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 font-semibold">
                Search PGs
              </Button>
            </form>
          </div>
          <div className="flex gap-8 mt-10 text-center">
            <div><p className="text-2xl font-bold">50+</p><p className="text-orange-200 text-sm">Properties</p></div>
            <div><p className="text-2xl font-bold">500+</p><p className="text-orange-200 text-sm">Happy Tenants</p></div>
            <div><p className="text-2xl font-bold">7+</p><p className="text-orange-200 text-sm">Locations</p></div>
            <div><p className="text-2xl font-bold">4.5★</p><p className="text-orange-200 text-sm">Rating</p></div>
          </div>
        </div>
      </section>

      {/* Area Filters */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-lg font-semibold mb-4">Browse by Area</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant={areaFilter === '' ? 'default' : 'outline'} size="sm" onClick={() => setAreaFilter('')} className="rounded-full">All Areas</Button>
          {areas.map(a => (
            <Button key={a} variant={areaFilter === a ? 'default' : 'outline'} size="sm" onClick={() => setAreaFilter(areaFilter === a ? '' : a)} className="rounded-full">
              <MapPin className="h-3 w-3 mr-1" /> {a}
            </Button>
          ))}
        </div>
      </section>

      {/* Properties Grid */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">PG Listings</h2>
          <p className="text-sm text-muted-foreground">{properties.length} properties found</p>
        </div>
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden animate-pulse">
                <div className="h-48 bg-muted" />
                <CardContent className="p-4 space-y-3">
                  <div className="h-5 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                  <div className="h-4 bg-muted rounded w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No properties found</p>
            <p className="text-sm mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map(p => (
              <Card key={p.id} className="overflow-hidden hover:shadow-lg transition-shadow group">
                <div className="relative h-48 overflow-hidden bg-muted">
                  <img src={p.coverImage || `https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=400&fit=crop`} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  {p.isFeatured && <Badge className="absolute top-3 left-3 bg-yellow-500 text-gray-900"><Star className="h-3 w-3 mr-1" /> Featured</Badge>}
                  <Badge className="absolute top-3 right-3 bg-white/90 text-gray-700">
                    {p.gender === 'MALE' ? "👨 Men's" : p.gender === 'FEMALE' ? "👩 Ladies" : "🏠 Co-ed"}
                  </Badge>
                </div>
                <CardContent className="p-4 space-y-3">
                  <div>
                    <h3 className="font-bold text-lg group-hover:text-orange-600 transition-colors">{p.name}</h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" /> {p.area}, Chennai</p>
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-2">{p.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(p.amenities || []).slice(0, 4).map((a: any) => (
                      <Badge key={a.id} variant="outline" className="text-xs">
                        {a.amenity}
                      </Badge>
                    ))}
                    {(p.amenities || []).length > 4 && <Badge variant="outline" className="text-xs">+{p.amenities.length - 4}</Badge>}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="text-sm">
                      <span className="text-muted-foreground">From </span>
                      <span className="font-bold text-orange-600">₹{p.rooms?.[0]?.rentAmount?.toLocaleString('en-IN') || '—'}</span>
                      <span className="text-muted-foreground">/mo</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="flex items-center gap-1 text-emerald-600"><BedDouble className="h-3 w-3" /> {p.totalBeds - p.occupiedBeds} vacant</span>
                    </div>
                  </div>
                  <Button onClick={onNavigateToLogin} className="w-full bg-orange-600 hover:bg-orange-700">
                    Book Now <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-10">Why Choose Chennai PG?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Shield, title: 'Verified Listings', desc: 'All properties are personally verified by our team' },
              { icon: IndianRupee, title: 'Best Prices', desc: 'Competitive rates with no hidden charges' },
              { icon: Utensils, title: 'Home Food', desc: 'Nutritious South Indian meals included' },
              { icon: Users, title: 'Community', desc: 'Join a vibrant community of working professionals' },
            ].map((f, i) => (
              <Card key={i} className="text-center p-6">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <f.icon className="h-6 w-6 text-orange-600" />
                </div>
                <h3 className="font-semibold mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid sm:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white font-bold text-sm">CP</div>
                <span className="text-white font-bold">Chennai PG</span>
              </div>
              <p className="text-sm">Your trusted partner for finding the best paying guest accommodations in Chennai.</p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-3">Locations</h4>
              <div className="space-y-1 text-sm">{areas.map(a => <p key={a}>{a}</p>)}</div>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-3">Contact</h4>
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2"><Phone className="h-3 w-3" /> +91 98765 43210</p>
                <p className="flex items-center gap-2"><Mail className="h-3 w-3" /> info@chennaipg.com</p>
                <p className="flex items-center gap-2"><MapPin className="h-3 w-3" /> Chennai, Tamil Nadu</p>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-800 text-center text-sm">
            © 2026 Chennai PG Management. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
