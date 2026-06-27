import { PrismaLibSql } from '@prisma/adapter-libsql'
import { PrismaClient } from '../src/generated/prisma/client'
import { createHash, randomBytes } from 'crypto'

const adapter = new PrismaLibSql({ url: 'file:./prisma/dev.db' })
const prisma = new PrismaClient({ adapter })

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = createHash('sha256').update(salt + password).digest('hex')
  return `${salt}:${hash}`
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

async function main() {
  const existing = await prisma.user.count()
  if (existing > 0) {
    console.log('Database already seeded')
    return
  }

  console.log('Seeding database...')

  const admin = await prisma.user.create({ data: { email: 'admin@chennaipg.com', passwordHash: hashPassword('admin123'), name: 'Admin', role: 'ADMIN', phone: '9876543210' } })
  const owner1 = await prisma.user.create({ data: { email: 'owner@chennaipg.com', passwordHash: hashPassword('owner123'), name: 'Rajesh Kumar', role: 'OWNER', phone: '9876543211' } })
  const tenant1 = await prisma.user.create({ data: { email: 'tenant@chennaipg.com', passwordHash: hashPassword('tenant123'), name: 'Priya Sharma', role: 'TENANT', phone: '9876543212' } })
  const tenant2 = await prisma.user.create({ data: { email: 'arun@chennaipg.com', passwordHash: hashPassword('tenant123'), name: 'Arun Patel', role: 'TENANT', phone: '9876543213' } })
  const tenant3 = await prisma.user.create({ data: { email: 'meena@chennaipg.com', passwordHash: hashPassword('tenant123'), name: 'Meena Devi', role: 'TENANT', phone: '9876543214' } })
  console.log('✓ Users created')

  const propertyNames = [
    { name: 'Sri Krishna PG', area: 'T. Nagar', gender: 'MALE', type: 'PG', featured: true },
    { name: 'Lakshmi Ladies Hostel', area: 'Adyar', gender: 'FEMALE', type: 'HOSTEL', featured: true },
    { name: 'Sunshine Residency', area: 'Velachery', gender: 'COED', type: 'PG', featured: true },
    { name: 'Annai Illam', area: 'Anna Nagar', gender: 'FEMALE', type: 'PG', featured: false },
    { name: 'Metro Towers PG', area: 'Porur', gender: 'MALE', type: 'PG', featured: false },
    { name: 'IT Express Stay', area: 'OMR', gender: 'COED', type: 'PG', featured: true },
    { name: 'Garden View Ladies PG', area: 'Nungambakkam', gender: 'FEMALE', type: 'PG', featured: false },
  ]

  const amenitySets = [
    ['WIFI', 'FOOD', 'LAUNDRY', 'AC', 'PARKING'],
    ['WIFI', 'FOOD', 'LAUNDRY', 'GYM'],
    ['WIFI', 'FOOD', 'AC', 'PARKING', 'GYM'],
    ['WIFI', 'FOOD', 'LAUNDRY'],
    ['WIFI', 'FOOD', 'PARKING'],
    ['WIFI', 'FOOD', 'LAUNDRY', 'AC', 'GYM', 'PARKING'],
    ['WIFI', 'FOOD', 'LAUNDRY'],
  ]

  const allRooms: any[] = []

  for (let i = 0; i < propertyNames.length; i++) {
    const p = propertyNames[i]
    const totalRooms = 8 + Math.floor(Math.random() * 12)
    const totalBeds = totalRooms * (2 + Math.floor(Math.random() * 2))
    const occupiedBeds = Math.floor(totalBeds * (0.5 + Math.random() * 0.4))
    const slug = slugify(p.name) + '-' + randomBytes(3).toString('hex')
    const prop = await prisma.property.create({
      data: {
        name: p.name, slug,
        description: `${p.name} is a premium ${p.gender === 'MALE' ? "men's" : p.gender === 'FEMALE' ? "ladies'" : 'co-ed'} paying guest accommodation in ${p.area}, Chennai. Fully furnished rooms with modern amenities, homely food, and 24/7 security.`,
        address: `${10 + i * 5} ${p.area} Main Road`, city: 'Chennai', area: p.area, pincode: '6000' + (10 + i * 2),
        landmark: `Near ${p.area} Metro Station`, propertyType: p.type, gender: p.gender,
        totalRooms, totalBeds, occupiedBeds, isFeatured: p.featured, ownerId: owner1.id,
        coverImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=400&fit=crop',
      },
    })
    await prisma.propertyAmenity.createMany({ data: amenitySets[i].map(a => ({ propertyId: prop.id, amenity: a })) })

    for (let r = 1; r <= totalRooms; r++) {
      const roomType = ['SINGLE', 'DOUBLE', 'TRIPLE', 'SHARING'][Math.floor(Math.random() * 4)]
      const capacity = roomType === 'SINGLE' ? 1 : roomType === 'DOUBLE' ? 2 : roomType === 'TRIPLE' ? 3 : 4
      const rent = roomType === 'SINGLE' ? 12000 + Math.random() * 8000 : roomType === 'DOUBLE' ? 8000 + Math.random() * 4000 : 5000 + Math.random() * 3000
      const room = await prisma.room.create({
        data: {
          roomNumber: `${Math.floor(r / 10)}${r % 10}${String.fromCharCode(65 + Math.floor(Math.random() * 4))}`,
          roomType, floor: Math.ceil(r / 4), capacity, occupied: Math.floor(capacity * Math.random()),
          rentAmount: Math.round(rent), depositAmount: Math.round(rent * 2),
          isAC: Math.random() > 0.4, hasAttachedBathroom: Math.random() > 0.5, propertyId: prop.id,
        },
      })
      await prisma.bed.createMany({
        data: Array.from({ length: capacity }, (_, b) => ({
          bedNumber: `B${b + 1}`, roomId: room.id, status: Math.random() > 0.5 ? 'OCCUPIED' : 'VACANT',
        })),
      })
      allRooms.push(room)
    }
  }
  console.log(`✓ ${propertyNames.length} properties created`)

  const bookingStatuses = ['PENDING', 'CONFIRMED', 'ACTIVE', 'ACTIVE', 'ACTIVE', 'COMPLETED']
  const tenants = [tenant1, tenant2, tenant3]
  const usedBedIds = new Set<string>()

  for (const tenant of tenants) {
    for (let b = 0; b < 2; b++) {
      const room = allRooms[Math.floor(Math.random() * allRooms.length)]
      const availableBeds = await prisma.bed.findMany({
        where: { roomId: room.id, status: 'VACANT', id: { notIn: [...usedBedIds] } },
        take: 1,
      })
      const bed = availableBeds[0] || null
      if (bed) usedBedIds.add(bed.id)
      const status = bookingStatuses[Math.floor(Math.random() * bookingStatuses.length)]
      const checkIn = new Date(2026, Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 28))
      const booking = await prisma.booking.create({
        data: {
          tenantId: tenant.id, propertyId: room.propertyId, roomId: room.id, bedId: bed?.id || undefined,
          status, checkInDate: checkIn, monthlyRent: room.rentAmount, securityDeposit: room.depositAmount,
          moveInDate: status === 'ACTIVE' || status === 'COMPLETED' ? checkIn : null,
        },
      })

      const paymentTypes = ['RENT', 'DEPOSIT', 'MAINTENANCE']
      for (let p = 0; p < 3; p++) {
        const payStatus = Math.random() > 0.3 ? 'COMPLETED' : 'PENDING'
        await prisma.payment.create({
          data: {
            userId: tenant.id, bookingId: booking.id, amount: p === 0 ? room.rentAmount : p === 1 ? room.depositAmount : 500,
            paymentType: paymentTypes[p], paymentMethod: ['CASH', 'UPI', 'BANK_TRANSFER'][Math.floor(Math.random() * 3)],
            status: payStatus, dueDate: new Date(2026, 5 + p, 1),
            paidDate: payStatus === 'COMPLETED' ? new Date(2026, 5 + p, Math.floor(Math.random() * 28) + 1) : null,
            receiptNumber: payStatus === 'COMPLETED' ? 'RCP-' + randomBytes(4).toString('hex').toUpperCase() : null,
          },
        })
      }
    }
  }
  console.log('✓ Bookings & payments created')

  const subjects = ['Leaking tap in bathroom', 'WiFi not working', 'AC not cooling', 'Noise from room', 'Food quality issue', 'Hot water not available', 'Elevator not working', 'Parking space issue']
  const categories = ['MAINTENANCE', 'ELECTRICAL', 'PLUMBING', 'CLEANING', 'FOOD', 'MAINTENANCE', 'MAINTENANCE', 'SECURITY']

  for (let i = 0; i < 12; i++) {
    const tenant = tenants[i % 3]
    await prisma.complaint.create({
      data: {
        userId: tenant.id, subject: subjects[i % subjects.length],
        description: `Detailed description for: ${subjects[i % subjects.length]}. This issue needs immediate attention.`,
        category: categories[i % categories.length], priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'][i % 4],
        status: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'][Math.floor(Math.random() * 4)],
        assignedTo: Math.random() > 0.4 ? owner1.id : null,
      },
    })
  }
  console.log('✓ Complaints created')

  await prisma.notification.createMany({
    data: [
      { userId: tenant1.id, title: 'Welcome!', message: 'Welcome to Chennai PG Management System.', type: 'INFO' },
      { userId: tenant1.id, title: 'Payment Due', message: 'Your rent payment of ₹8,500 is due on July 1st.', type: 'PAYMENT' },
      { userId: tenant2.id, title: 'Booking Confirmed', message: 'Your booking at Sunshine Residency has been confirmed.', type: 'BOOKING' },
      { userId: admin.id, title: 'New Registration', message: 'A new tenant has registered.', type: 'INFO' },
    ],
  })

  await prisma.auditLog.createMany({
    data: [
      { userId: admin.id, action: 'REGISTER', entity: 'User', entityId: admin.id },
      { userId: owner1.id, action: 'REGISTER', entity: 'User', entityId: owner1.id },
      { userId: tenant1.id, action: 'REGISTER', entity: 'User', entityId: tenant1.id },
    ],
  })

  console.log('✓ Seed complete!')
}

main().catch(console.error).finally(() => prisma.$disconnect())
