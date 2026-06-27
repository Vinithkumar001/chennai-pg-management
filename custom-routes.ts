import { Hono } from 'hono'
import { prisma } from './src/lib/db'
import { createHash, randomBytes } from 'crypto'

const app = new Hono()

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = createHash('sha256').update(salt + password).digest('hex')
  return `${salt}:${hash}`
}
function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  return createHash('sha256').update(salt + password).digest('hex') === hash
}
function createToken(userId: string): string {
  const payload = `${userId}:${Date.now()}`
  const sig = createHash('sha256').update(payload + 'pgm-secret').digest('hex')
  return Buffer.from(`${payload}:${sig}`).toString('base64url')
}
function decodeToken(token: string): string | null {
  try {
    const parts = Buffer.from(token, 'base64url').toString().split(':')
    if (parts.length !== 3) return null
    const [userId, ts, sig] = parts
    return createHash('sha256').update(`${userId}:${ts}` + 'pgm-secret').digest('hex') === sig ? userId : null
  } catch { return null }
}
function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
async function getUser(c: any) {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  const userId = decodeToken(auth.slice(7))
  return userId ? prisma.user.findUnique({ where: { id: userId } }) : null
}
function jsonOk(c: any, data: any) { return c.json({ ok: true, data }) }
function jsonErr(c: any, msg: string, status = 400) { return c.json({ ok: false, error: msg }, status as any) }

async function audit(userId: string | null, action: string, entity: string, entityId: string, details?: string) {
  try { await prisma.auditLog.create({ data: { userId, action, entity, entityId, details } }) } catch {}
}
async function notify(userId: string, title: string, message: string, type: string, link?: string) {
  try { await prisma.notification.create({ data: { userId, title, message, type, link } }) } catch {}
}

// ─── Auth ──────────────────────────────────────────────────────────────
app.post('/auth/register', async (c) => {
  const { email, password, name, phone, role } = await c.req.json()
  if (!email || !password) return jsonErr(c, 'Email and password required')
  if (await prisma.user.findUnique({ where: { email } })) return jsonErr(c, 'Email already registered')
  const user = await prisma.user.create({ data: { email, passwordHash: hashPassword(password), name: name || email.split('@')[0], phone: phone || null, role: role || 'TENANT' } })
  await audit(user.id, 'REGISTER', 'User', user.id)
  return jsonOk(c, { user: { id: user.id, email: user.email, name: user.name, role: user.role }, token: createToken(user.id) })
})

app.post('/auth/login', async (c) => {
  const { email, password } = await c.req.json()
  if (!email || !password) return jsonErr(c, 'Email and password required')
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !verifyPassword(password, user.passwordHash)) return jsonErr(c, 'Invalid credentials', 401)
  if (!user.isActive) return jsonErr(c, 'Account disabled', 403)
  await audit(user.id, 'LOGIN', 'User', user.id)
  return jsonOk(c, { user: { id: user.id, email: user.email, name: user.name, role: user.role, avatar: user.avatar }, token: createToken(user.id) })
})

app.get('/auth/me', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  return jsonOk(c, { id: user.id, email: user.email, name: user.name, role: user.role, phone: user.phone, avatar: user.avatar })
})

// ─── Dashboard Stats ───────────────────────────────────────────────────
app.get('/dashboard/stats', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const isAdmin = user.role === 'ADMIN'
  const ownerFilter = isAdmin ? {} : { property: { ownerId: user.id } }
  const userFilter = isAdmin ? {} : { userId: user.id }

  const [totalProperties, totalRooms, totalBeds, occupiedBeds, totalBookings, activeBookings, totalUsers, totalComplaints, openComplaints] = await Promise.all([
    prisma.property.count({ where: isAdmin ? {} : { ownerId: user.id } }),
    prisma.room.count({ where: ownerFilter }),
    prisma.bed.count({ where: ownerFilter }),
    prisma.bed.count({ where: { status: 'OCCUPIED', ...ownerFilter } }),
    prisma.booking.count({ where: isAdmin ? {} : { property: { ownerId: user.id } } }),
    prisma.booking.count({ where: { status: 'ACTIVE', ...(isAdmin ? {} : { property: { ownerId: user.id } }) } }),
    prisma.user.count(),
    prisma.complaint.count({ where: userFilter }),
    prisma.complaint.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] }, ...userFilter } }),
  ])

  const [totalRev, pendingPay] = await Promise.all([
    prisma.payment.aggregate({ where: { status: 'COMPLETED', ...(isAdmin ? {} : { userId: user.id }) }, _sum: { amount: true } }),
    prisma.payment.aggregate({ where: { status: 'PENDING', ...(isAdmin ? {} : { userId: user.id }) }, _sum: { amount: true }, _count: true }),
  ])

  return jsonOk(c, {
    totalProperties, totalRooms, totalBeds, occupiedBeds,
    vacancyRate: totalBeds > 0 ? Math.round(((totalBeds - occupiedBeds) / totalBeds) * 100) : 100,
    occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
    totalBookings, activeBookings, totalUsers, totalComplaints, openComplaints,
    totalRevenue: totalRev._sum.amount || 0,
    pendingAmount: pendingPay._sum.amount || 0,
    pendingCount: pendingPay._count || 0,
  })
})

app.get('/dashboard/revenue-chart', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const isAdmin = user.role === 'ADMIN'
  const months = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
    const where: any = { status: 'COMPLETED', paidDate: { gte: d, lte: end } }
    if (!isAdmin) where.userId = user.id
    const r = await prisma.payment.aggregate({ where, _sum: { amount: true } })
    months.push({ month: d.toLocaleString('default', { month: 'short' }), year: d.getFullYear(), revenue: r._sum.amount || 0 })
  }
  return jsonOk(c, months)
})

app.get('/dashboard/complaints-chart', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const where = user.role === 'ADMIN' ? {} : { userId: user.id }
  const [open, ip, resolved, closed] = await Promise.all([
    prisma.complaint.count({ where: { ...where, status: 'OPEN' } }),
    prisma.complaint.count({ where: { ...where, status: 'IN_PROGRESS' } }),
    prisma.complaint.count({ where: { ...where, status: 'RESOLVED' } }),
    prisma.complaint.count({ where: { ...where, status: 'CLOSED' } }),
  ])
  return jsonOk(c, [
    { name: 'Open', value: open, fill: '#f97316' },
    { name: 'In Progress', value: ip, fill: '#3b82f6' },
    { name: 'Resolved', value: resolved, fill: '#22c55e' },
    { name: 'Closed', value: closed, fill: '#6b7280' },
  ])
})

app.get('/dashboard/occupancy-chart', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const properties = await prisma.property.findMany({
    where: user.role === 'ADMIN' ? { isActive: true } : { ownerId: user.id, isActive: true },
    select: { name: true, totalBeds: true, occupiedBeds: true }, take: 10,
  })
  return jsonOk(c, properties.map(p => ({ name: p.name.length > 15 ? p.name.slice(0, 15) + '…' : p.name, total: p.totalBeds, occupied: p.occupiedBeds, vacancy: p.totalBeds - p.occupiedBeds })))
})

// ─── Properties ────────────────────────────────────────────────────────
app.get('/properties', async (c) => {
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const search = c.req.query('search') || ''
  const area = c.req.query('area') || ''
  const gender = c.req.query('gender') || ''
  const type = c.req.query('type') || ''
  const featured = c.req.query('featured')
  const where: any = { isActive: true }
  if (search) where.OR = [{ name: { contains: search } }, { area: { contains: search } }, { address: { contains: search } }]
  if (area) where.area = area
  if (gender) where.gender = gender
  if (type) where.propertyType = type
  if (featured === 'true') where.isFeatured = true
  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.property.findMany({ where, include: { amenities: true, _count: { select: { rooms: true, bookings: true } } }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.property.count({ where }),
  ])
  return jsonOk(c, { items, total, page, limit, pages: Math.ceil(total / limit) })
})

app.get('/properties/:slug', async (c) => {
  const item = await prisma.property.findUnique({
    where: { slug: c.req.param('slug') },
    include: { amenities: true, rooms: { include: { beds: true } }, owner: { select: { name: true, email: true } } },
  })
  return item ? jsonOk(c, item) : jsonErr(c, 'Not found', 404)
})

app.post('/properties', async (c) => {
  const user = await getUser(c)
  if (!user || (user.role !== 'ADMIN' && user.role !== 'OWNER')) return jsonErr(c, 'Unauthorized', 401)
  const body = await c.req.json()
  const property = await prisma.property.create({ data: { ...body, slug: slugify(body.name) + '-' + randomBytes(3).toString('hex'), ownerId: user.id } })
  await audit(user.id, 'CREATE', 'Property', property.id)
  return jsonOk(c, property)
})

app.patch('/properties/:id', async (c) => {
  const user = await getUser(c)
  if (!user || (user.role !== 'ADMIN' && user.role !== 'OWNER')) return jsonErr(c, 'Unauthorized', 401)
  const body = await c.req.json()
  const property = await prisma.property.update({ where: { id: c.req.param('id') }, data: body })
  await audit(user.id, 'UPDATE', 'Property', property.id, JSON.stringify(body))
  return jsonOk(c, property)
})

app.delete('/properties/:id', async (c) => {
  const user = await getUser(c)
  if (!user || user.role !== 'ADMIN') return jsonErr(c, 'Unauthorized', 401)
  await prisma.property.update({ where: { id: c.req.param('id') }, data: { isActive: false } })
  await audit(user.id, 'DELETE', 'Property', c.req.param('id'))
  return jsonOk(c, { success: true })
})

// ─── Rooms ─────────────────────────────────────────────────────────────
app.get('/rooms', async (c) => {
  const propertyId = c.req.query('propertyId')
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const search = c.req.query('search') || ''
  const roomType = c.req.query('roomType') || ''
  const where: any = { isActive: true }
  if (propertyId) where.propertyId = propertyId
  if (search) where.OR = [{ roomNumber: { contains: search } }]
  if (roomType) where.roomType = roomType
  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.room.findMany({ where, include: { beds: true, property: { select: { name: true } }, _count: { select: { bookings: true } } }, orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }], skip, take: limit }),
    prisma.room.count({ where }),
  ])
  return jsonOk(c, { items, total, page, limit, pages: Math.ceil(total / limit) })
})

app.post('/rooms', async (c) => {
  const user = await getUser(c)
  if (!user || user.role === 'TENANT') return jsonErr(c, 'Unauthorized', 401)
  const body = await c.req.json()
  const room = await prisma.room.create({ data: body })
  await prisma.bed.createMany({ data: Array.from({ length: body.capacity || 1 }, (_, i) => ({ bedNumber: `B${i + 1}`, roomId: room.id })) })
  await prisma.property.update({ where: { id: body.propertyId }, data: { totalRooms: { increment: 1 }, totalBeds: { increment: body.capacity || 1 } } })
  await audit(user.id, 'CREATE', 'Room', room.id)
  return jsonOk(c, room)
})

app.patch('/rooms/:id', async (c) => {
  const user = await getUser(c)
  if (!user || user.role === 'TENANT') return jsonErr(c, 'Unauthorized', 401)
  const room = await prisma.room.update({ where: { id: c.req.param('id') }, data: await c.req.json() })
  await audit(user.id, 'UPDATE', 'Room', room.id)
  return jsonOk(c, room)
})

app.delete('/rooms/:id', async (c) => {
  const user = await getUser(c)
  if (!user || user.role !== 'ADMIN') return jsonErr(c, 'Unauthorized', 401)
  const room = await prisma.room.update({ where: { id: c.req.param('id') }, data: { isActive: false } })
  await prisma.property.update({ where: { id: room.propertyId }, data: { totalRooms: { decrement: 1 }, totalBeds: { decrement: room.capacity } } })
  await audit(user.id, 'DELETE', 'Room', room.id)
  return jsonOk(c, { success: true })
})

// ─── Bookings ──────────────────────────────────────────────────────────
app.get('/bookings', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const status = c.req.query('status') || ''
  const search = c.req.query('search') || ''
  const where: any = {}
  if (user.role === 'TENANT') where.tenantId = user.id
  else if (user.role === 'OWNER') where.property = { ownerId: user.id }
  if (status) where.status = status
  if (search) where.OR = [{ tenant: { name: { contains: search } } }, { property: { name: { contains: search } } }]
  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.booking.findMany({ where, include: { tenant: { select: { id: true, name: true, email: true, phone: true } }, property: { select: { name: true, area: true } }, room: { select: { roomNumber: true, roomType: true } } }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.booking.count({ where }),
  ])
  return jsonOk(c, { items, total, page, limit, pages: Math.ceil(total / limit) })
})

app.post('/bookings', async (c) => {
  const user = await getUser(c)
  if (!user || user.role === 'TENANT') return jsonErr(c, 'Unauthorized', 401)
  const body = await c.req.json()
  const booking = await prisma.booking.create({ data: { ...body, tenantId: body.tenantId || user.id } })
  if (body.bedId) await prisma.bed.update({ where: { id: body.bedId }, data: { status: 'OCCUPIED' } })
  await audit(user.id, 'CREATE', 'Booking', booking.id)
  return jsonOk(c, booking)
})

app.patch('/bookings/:id', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const body = await c.req.json()
  const booking = await prisma.booking.update({ where: { id: c.req.param('id') }, data: body })
  if (body.status === 'ACTIVE') {
    if (booking.bedId) await prisma.bed.update({ where: { id: booking.bedId }, data: { status: 'OCCUPIED' } })
    await prisma.property.update({ where: { id: booking.propertyId }, data: { occupiedBeds: { increment: 1 } } })
  }
  if (body.status === 'COMPLETED' || body.status === 'CANCELLED') {
    if (booking.bedId) await prisma.bed.update({ where: { id: booking.bedId }, data: { status: 'VACANT' } })
    await prisma.property.update({ where: { id: booking.propertyId }, data: { occupiedBeds: { decrement: 1 } } })
  }
  await audit(user.id, 'UPDATE', 'Booking', booking.id, JSON.stringify(body))
  return jsonOk(c, booking)
})

// ─── Payments ──────────────────────────────────────────────────────────
app.get('/payments', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const status = c.req.query('status') || ''
  const type = c.req.query('type') || ''
  const where: any = {}
  if (user.role === 'TENANT') where.userId = user.id
  else if (user.role === 'OWNER') where.booking = { property: { ownerId: user.id } }
  if (status) where.status = status
  if (type) where.paymentType = type
  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.payment.findMany({ where, include: { user: { select: { name: true, email: true } }, booking: { include: { property: { select: { name: true } }, room: { select: { roomNumber: true } } } } }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.payment.count({ where }),
  ])
  return jsonOk(c, { items, total, page, limit, pages: Math.ceil(total / limit) })
})

app.post('/payments', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const body = await c.req.json()
  const receipt = 'RCP-' + Date.now().toString(36).toUpperCase()
  const payment = await prisma.payment.create({ data: { ...body, receiptNumber: receipt, userId: body.userId || user.id } })
  if (body.status === 'COMPLETED') await prisma.payment.update({ where: { id: payment.id }, data: { paidDate: new Date() } })
  await audit(user.id, 'CREATE', 'Payment', payment.id)
  return jsonOk(c, payment)
})

app.patch('/payments/:id', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const body = await c.req.json()
  if (body.status === 'COMPLETED' && !body.paidDate) body.paidDate = new Date().toISOString()
  const payment = await prisma.payment.update({ where: { id: c.req.param('id') }, data: body })
  await audit(user.id, 'UPDATE', 'Payment', payment.id, JSON.stringify(body))
  return jsonOk(c, payment)
})

// ─── Complaints ────────────────────────────────────────────────────────
app.get('/complaints', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const status = c.req.query('status') || ''
  const category = c.req.query('category') || ''
  const priority = c.req.query('priority') || ''
  const where: any = {}
  if (user.role === 'TENANT') where.userId = user.id
  if (status) where.status = status
  if (category) where.category = category
  if (priority) where.priority = priority
  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.complaint.findMany({ where, include: { user: { select: { name: true, email: true, phone: true } }, assignee: { select: { name: true } } }, orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }], skip, take: limit }),
    prisma.complaint.count({ where }),
  ])
  return jsonOk(c, { items, total, page, limit, pages: Math.ceil(total / limit) })
})

app.post('/complaints', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const body = await c.req.json()
  const complaint = await prisma.complaint.create({ data: { ...body, userId: user.id } })
  await notify(user.id, 'Complaint Submitted', `Your complaint "${body.subject}" has been submitted.`, 'COMPLAINT', '/complaints')
  await audit(user.id, 'CREATE', 'Complaint', complaint.id)
  return jsonOk(c, complaint)
})

app.patch('/complaints/:id', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const body = await c.req.json()
  if (body.status === 'RESOLVED') body.resolvedAt = new Date().toISOString()
  const complaint = await prisma.complaint.update({ where: { id: c.req.param('id') }, data: body })
  if (body.status) await notify(complaint.userId, 'Complaint Updated', `Your complaint "${complaint.subject}" is now ${body.status.toLowerCase().replace('_', ' ')}.`, 'COMPLAINT', '/complaints')
  await audit(user.id, 'UPDATE', 'Complaint', complaint.id, JSON.stringify(body))
  return jsonOk(c, complaint)
})

// ─── Notifications ─────────────────────────────────────────────────────
app.get('/notifications', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const items = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 })
  const unread = await prisma.notification.count({ where: { userId: user.id, isRead: false } })
  return jsonOk(c, { items, unread })
})

app.patch('/notifications/:id/read', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  await prisma.notification.update({ where: { id: c.req.param('id') }, data: { isRead: true } })
  return jsonOk(c, { success: true })
})

app.post('/notifications/read-all', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  await prisma.notification.updateMany({ where: { userId: user.id, isRead: false }, data: { isRead: true } })
  return jsonOk(c, { success: true })
})

// ─── Users (Admin) ────────────────────────────────────────────────────
app.get('/users', async (c) => {
  const user = await getUser(c)
  if (!user || user.role !== 'ADMIN') return jsonErr(c, 'Unauthorized', 401)
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '20')
  const search = c.req.query('search') || ''
  const role = c.req.query('role') || ''
  const where: any = {}
  if (search) where.OR = [{ name: { contains: search } }, { email: { contains: search } }, { phone: { contains: search } }]
  if (role) where.role = role
  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.user.findMany({ where, select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.user.count({ where }),
  ])
  return jsonOk(c, { items, total, page, limit, pages: Math.ceil(total / limit) })
})

app.patch('/users/:id', async (c) => {
  const user = await getUser(c)
  if (!user || user.role !== 'ADMIN') return jsonErr(c, 'Unauthorized', 401)
  const body = await c.req.json()
  const updated = await prisma.user.update({ where: { id: c.req.param('id') }, data: body, select: { id: true, name: true, email: true, role: true, isActive: true } })
  await audit(user.id, 'UPDATE', 'User', updated.id, JSON.stringify(body))
  return jsonOk(c, updated)
})

// ─── Audit Logs ────────────────────────────────────────────────────────
app.get('/audit-logs', async (c) => {
  const user = await getUser(c)
  if (!user || user.role !== 'ADMIN') return jsonErr(c, 'Unauthorized', 401)
  const page = parseInt(c.req.query('page') || '1')
  const limit = parseInt(c.req.query('limit') || '30')
  const entity = c.req.query('entity') || ''
  const action = c.req.query('action') || ''
  const where: any = {}
  if (entity) where.entity = entity
  if (action) where.action = action
  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({ where, include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.auditLog.count({ where }),
  ])
  return jsonOk(c, { items, total, page, limit, pages: Math.ceil(total / limit) })
})

// ─── Reports ───────────────────────────────────────────────────────────
app.get('/reports/summary', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const isAdmin = user.role === 'ADMIN'
  const baseWhere = isAdmin ? {} : { property: { ownerId: user.id } }
  const [bookingStats, paymentStats, complaintStats, recentBookings, recentPayments] = await Promise.all([
    prisma.booking.groupBy({ by: ['status'], _count: true, where: baseWhere }),
    prisma.payment.groupBy({ by: ['status', 'paymentType'], _sum: { amount: true }, _count: true, where: isAdmin ? {} : { userId: user.id } }),
    prisma.complaint.groupBy({ by: ['status', 'category'], _count: true, where: isAdmin ? {} : { userId: user.id } }),
    prisma.booking.findMany({ include: { tenant: { select: { name: true } }, property: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.payment.findMany({ include: { user: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
  ])
  return jsonOk(c, { bookingStats, paymentStats, complaintStats, recentBookings, recentPayments })
})

app.get('/reports/monthly-revenue', async (c) => {
  const user = await getUser(c)
  if (!user) return jsonErr(c, 'Not authenticated', 401)
  const months = []
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
    const base = { status: 'COMPLETED', paidDate: { gte: d, lte: end }, ...(user.role !== 'ADMIN' ? { userId: user.id } : {}) }
    const [rent, deposit, other] = await Promise.all([
      prisma.payment.aggregate({ where: { ...base, paymentType: 'RENT' }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { ...base, paymentType: 'DEPOSIT' }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { ...base, paymentType: { notIn: ['RENT', 'DEPOSIT'] } }, _sum: { amount: true } }),
    ])
    const r = rent._sum.amount || 0, dp = deposit._sum.amount || 0, ot = other._sum.amount || 0
    months.push({ month: d.toLocaleString('default', { month: 'short' }), year: d.getFullYear(), rent: r, deposit: dp, other: ot, total: r + dp + ot })
  }
  return jsonOk(c, months)
})

// ─── Seed Data ─────────────────────────────────────────────────────────
app.post('/seed', async (c) => {
  if ((await prisma.user.count()) > 0) return jsonOk(c, { message: 'Database already seeded' })

  const admin = await prisma.user.create({ data: { email: 'admin@chennaipg.com', passwordHash: hashPassword('admin123'), name: 'Admin', role: 'ADMIN', phone: '9876543210' } })
  const owner1 = await prisma.user.create({ data: { email: 'owner@chennaipg.com', passwordHash: hashPassword('owner123'), name: 'Rajesh Kumar', role: 'OWNER', phone: '9876543211' } })
  const tenant1 = await prisma.user.create({ data: { email: 'tenant@chennaipg.com', passwordHash: hashPassword('tenant123'), name: 'Priya Sharma', role: 'TENANT', phone: '9876543212' } })
  const tenant2 = await prisma.user.create({ data: { email: 'arun@chennaipg.com', passwordHash: hashPassword('tenant123'), name: 'Arun Patel', role: 'TENANT', phone: '9876543213' } })
  const tenant3 = await prisma.user.create({ data: { email: 'meena@chennaipg.com', passwordHash: hashPassword('tenant123'), name: 'Meena Devi', role: 'TENANT', phone: '9876543214' } })

  const props = [
    { name: 'Sri Krishna PG', area: 'T. Nagar', gender: 'MALE', type: 'PG', featured: true },
    { name: 'Lakshmi Ladies Hostel', area: 'Adyar', gender: 'FEMALE', type: 'HOSTEL', featured: true },
    { name: 'Sunshine Residency', area: 'Velachery', gender: 'COED', type: 'PG', featured: true },
    { name: 'Annai Illam', area: 'Anna Nagar', gender: 'FEMALE', type: 'PG', featured: false },
    { name: 'Metro Towers PG', area: 'Porur', gender: 'MALE', type: 'PG', featured: false },
    { name: 'IT Express Stay', area: 'OMR', gender: 'COED', type: 'PG', featured: true },
    { name: 'Garden View Ladies PG', area: 'Nungambakkam', gender: 'FEMALE', type: 'PG', featured: false },
  ]
  const amenitySets = [['WIFI','FOOD','LAUNDRY','AC','PARKING'],['WIFI','FOOD','LAUNDRY','GYM'],['WIFI','FOOD','AC','PARKING','GYM'],['WIFI','FOOD','LAUNDRY'],['WIFI','FOOD','PARKING'],['WIFI','FOOD','LAUNDRY','AC','GYM','PARKING'],['WIFI','FOOD','LAUNDRY']]

  const allRooms: any[] = []
  for (let i = 0; i < props.length; i++) {
    const p = props[i]
    const totalRooms = 8 + Math.floor(Math.random() * 12)
    const totalBeds = totalRooms * (2 + Math.floor(Math.random() * 2))
    const occupiedBeds = Math.floor(totalBeds * (0.5 + Math.random() * 0.4))
    const prop = await prisma.property.create({ data: {
      name: p.name, slug: slugify(p.name) + '-' + randomBytes(3).toString('hex'),
      description: `${p.name} is a premium paying guest accommodation in ${p.area}, Chennai.`,
      address: `${10 + i * 5} ${p.area} Main Road`, city: 'Chennai', area: p.area, pincode: '6000' + (10 + i * 2),
      landmark: `Near ${p.area} Metro Station`, propertyType: p.type, gender: p.gender,
      totalRooms, totalBeds, occupiedBeds, isFeatured: p.featured, ownerId: owner1.id,
      coverImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=400&fit=crop',
    }})
    await prisma.propertyAmenity.createMany({ data: amenitySets[i].map(a => ({ propertyId: prop.id, amenity: a })) })
    for (let r = 1; r <= totalRooms; r++) {
      const rt = ['SINGLE','DOUBLE','TRIPLE','SHARING'][Math.floor(Math.random() * 4)]
      const cap = rt === 'SINGLE' ? 1 : rt === 'DOUBLE' ? 2 : rt === 'TRIPLE' ? 3 : 4
      const rent = rt === 'SINGLE' ? 15000 : rt === 'DOUBLE' ? 10000 : 7000
      const room = await prisma.room.create({ data: {
        roomNumber: `${Math.floor(r/10)}${r%10}${String.fromCharCode(65+Math.floor(Math.random()*4))}`,
        roomType: rt, floor: Math.ceil(r/4), capacity: cap, occupied: Math.floor(cap * Math.random()),
        rentAmount: rent, depositAmount: rent * 2, isAC: Math.random() > 0.4, hasAttachedBathroom: Math.random() > 0.5, propertyId: prop.id,
      }})
      await prisma.bed.createMany({ data: Array.from({ length: cap }, (_, b) => ({ bedNumber: `B${b+1}`, roomId: room.id, status: Math.random() > 0.5 ? 'OCCUPIED' : 'VACANT' })) })
      allRooms.push(room)
    }
  }

  const usedBeds = new Set<string>()
  const statuses = ['PENDING','CONFIRMED','ACTIVE','ACTIVE','ACTIVE','COMPLETED']
  for (const t of [tenant1, tenant2, tenant3]) {
    for (let b = 0; b < 2; b++) {
      const room = allRooms[Math.floor(Math.random() * allRooms.length)]
      const beds = await prisma.bed.findMany({ where: { roomId: room.id, status: 'VACANT', id: { notIn: [...usedBeds] } }, take: 1 })
      const bed = beds[0] || null
      if (bed) usedBeds.add(bed.id)
      const st = statuses[Math.floor(Math.random() * statuses.length)]
      const ci = new Date(2026, Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 28))
      const bk = await prisma.booking.create({ data: {
        tenantId: t.id, propertyId: room.propertyId, roomId: room.id, bedId: bed?.id || undefined,
        status: st, checkInDate: ci, monthlyRent: room.rentAmount, securityDeposit: room.depositAmount,
        moveInDate: st === 'ACTIVE' || st === 'COMPLETED' ? ci : null,
      }})
      for (let p = 0; p < 3; p++) {
        const ps = Math.random() > 0.3 ? 'COMPLETED' : 'PENDING'
        await prisma.payment.create({ data: {
          userId: t.id, bookingId: bk.id, amount: p === 0 ? room.rentAmount : p === 1 ? room.depositAmount : 500,
          paymentType: ['RENT','DEPOSIT','MAINTENANCE'][p], paymentMethod: ['CASH','UPI','BANK_TRANSFER'][Math.floor(Math.random()*3)],
          status: ps, dueDate: new Date(2026, 5+p, 1),
          paidDate: ps === 'COMPLETED' ? new Date(2026, 5+p, Math.floor(Math.random()*28)+1) : null,
          receiptNumber: ps === 'COMPLETED' ? 'RCP-'+randomBytes(4).toString('hex').toUpperCase() : null,
        }})
      }
    }
  }

  const subs = ['Leaking tap','WiFi not working','AC not cooling','Noise from隔壁 room','Food quality issue','Hot water not available','Elevator not working','Parking space issue']
  const cats = ['MAINTENANCE','ELECTRICAL','PLUMBING','CLEANING','FOOD','MAINTENANCE','MAINTENANCE','SECURITY']
  for (let i = 0; i < 12; i++) {
    await prisma.complaint.create({ data: {
      userId: [tenant1,tenant2,tenant3][i%3].id, subject: subs[i%subs.length],
      description: `Issue: ${subs[i%subs.length]}. Needs immediate attention.`, category: cats[i%cats.length],
      priority: ['LOW','MEDIUM','HIGH','URGENT'][i%4], status: ['OPEN','IN_PROGRESS','RESOLVED','CLOSED'][Math.floor(Math.random()*4)],
      assignedTo: Math.random() > 0.4 ? owner1.id : null,
    }})
  }

  await prisma.notification.createMany({ data: [
    { userId: tenant1.id, title: 'Welcome!', message: 'Welcome to Chennai PG Management System.', type: 'INFO' },
    { userId: tenant1.id, title: 'Payment Due', message: 'Your rent payment of ₹8,500 is due on July 1st.', type: 'PAYMENT' },
    { userId: tenant2.id, title: 'Booking Confirmed', message: 'Your booking has been confirmed.', type: 'BOOKING' },
    { userId: admin.id, title: 'New Registration', message: 'A new tenant has registered.', type: 'INFO' },
  ]})
  await prisma.auditLog.createMany({ data: [
    { userId: admin.id, action: 'REGISTER', entity: 'User', entityId: admin.id },
    { userId: owner1.id, action: 'REGISTER', entity: 'User', entityId: owner1.id },
    { userId: tenant1.id, action: 'REGISTER', entity: 'User', entityId: tenant1.id },
  ]})

  return jsonOk(c, { message: 'Seeded!' })
})

export default app
