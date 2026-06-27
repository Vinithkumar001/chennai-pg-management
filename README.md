# 🏠 Chennai PG Management System

A full-stack **Paying Guest (PG) Management System** built for Chennai — managing properties, tenants, bookings, payments, complaints, and analytics across 7 major Chennai areas.

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vite + React + TypeScript + Tailwind CSS + shadcn/ui |
| Backend | Hono (Node.js) REST API |
| Database | SQLite (dev) / PostgreSQL (production) |
| Auth | JWT + role-based access control |
| Charts | Recharts |
| Icons | Lucide React |
| ORM | Prisma 7 |

## 📦 Features

### Public Website
- Hero section with Chennai area search (T. Nagar, Adyar, Velachery, Anna Nagar, Porur, OMR, Nungambakkam)
- Property cards with pricing, amenities, and availability
- Responsive mobile-first design

### Admin Dashboard
- 8 stat cards (Properties, Rooms, Beds, Tenants, Bookings, Payments, Revenue, Complaints)
- Revenue trend chart (6-month)
- Complaint distribution pie chart
- Occupancy rate bar chart
- Quick action buttons

### Property & Room Management
- CRUD operations for properties with search and filters (area, gender, type, featured)
- Room management with capacity tracking, AC/bathroom features
- Auto bed creation on room setup
- Occupancy percentage tracking

### Booking Management
- Full booking workflow: Pending → Confirmed → Active → Completed → Cancelled
- Tenant/property/room nested data
- Auto bed status sync
- Date range filtering

### Payment Tracking
- Record and manage payments with receipt numbers
- Payment method tracking (Cash, UPI, Bank Transfer, Card)
- Payment type categorization (Advance, Monthly, Security, Maintenance)
- Due date tracking with overdue alerts

### Complaints Management
- Priority-based system (Low, Medium, High, Urgent)
- Category filtering (Maintenance, WiFi, Water, Noise, Safety, Other)
- Assign & resolve workflow with admin/owner notes
- Tenant-submitted complaints

### Notifications System
- Real-time notification bell with unread count
- Mark individual/all as read
- Type-colored icons (Booking, Payment, Complaint, System)

### Reports & Analytics
- 12-month revenue stacked area chart
- Booking status distribution
- Payment collection statistics
- Complaint resolution metrics

### Tenant Portal
- Personal dashboard with quick stats
- My bookings, payments, complaints
- Profile management

### Admin-Only Features
- User management with role filtering
- Audit log viewer with entity/action filters
- Full pagination across all tables

## 🗂️ Project Structure

```
├── prisma/
│   └── schema.prisma          # Database schema (11 models)
├── src/
│   ├── components/
│   │   ├── admin/              # Admin panels (9 components)
│   │   ├── auth/               # Login/Register
│   │   ├── layout/             # App shell, sidebar, topbar
│   │   ├── public/             # Public website
│   │   ├── shared/             # DataTable, Notifications
│   │   ├── tenant/             # Tenant portal (5 components)
│   │   └── ui/                 # shadcn/ui components (23)
│   ├── lib/
│   │   ├── api.ts              # API client with auth
│   │   └── cn.ts               # Classname utility
│   ├── generated/              # Prisma client (auto-generated)
│   └── App.tsx                 # Main app with routing
├── custom-routes.ts            # Backend API routes (50+ endpoints)
├── server.tsx                  # Hono server (auto-generated)
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 🗄️ Database Schema (11 Models)

| Model | Description |
|-------|------------|
| User | Admin, Owner, Tenant accounts with RBAC |
| Property | PG properties with area, pricing, amenities |
| PropertyAmenity | Linked amenities per property |
| Room | Rooms with type, capacity, features |
| Bed | Individual beds with occupancy tracking |
| TenantProfile | Extended tenant info |
| Booking | Booking lifecycle management |
| Payment | Payment records with receipts |
| Complaint | Complaints with priority/status |
| Notification | Per-user notifications |
| AuditLog | Full audit trail |

## 🔐 Role-Based Access Control

| Role | Permissions |
|------|-------------|
| **ADMIN** | Full access — all properties, all users, audit logs, reports |
| **OWNER** | Manage own properties, rooms, bookings, view own reports |
| **TENANT** | View own bookings, payments, submit complaints, profile |

## 🏘️ Demo Data (Chennai Areas)

The seed script populates 7 properties across Chennai:
- **T. Nagar** — Premium ladies PG with WiFi, food
- **Adyar** — Budget co-ed PG near IIT
- **Velachery** — IT corridor men's PG
- **Anna Nagar** — Premium unisex with AC rooms
- **Porur** — Budget-friendly with parking
- **OMR (Sholinganallur)** — Tech park adjacent
- **Nungambakkam** — Central location with metro access

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or Bun
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/chennai-pg-management.git
cd chennai-pg-management

# Install dependencies
npm install
# or
bun install

# Setup database
npx prisma generate
npx prisma db push

# Seed demo data
npx tsx scripts/seed.ts

# Start development
npm run dev
```

### Access
- **Frontend**: http://localhost:5173
- **API**: http://localhost:3001/api

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| 👑 Admin | admin@chennaipg.com | admin123 |
| 🏢 Owner | owner@chennaipg.com | owner123 |
| 🏠 Tenant | tenant@chennaipg.com | tenant123 |

## 🔧 Production Deployment

### Environment Variables

```bash
DATABASE_URL="postgresql://user:password@host:5432/chennai_pg_prod"
JWT_SECRET="your-super-secret-key"
SESSION_SECRET="another-random-secret"
PORT=3000
NODE_ENV=production
```

### Deploy to Railway

```bash
npm install -g @railway/cli
railway login
railway init
railway add postgresql
railway up
```

### Deploy to Vercel

```bash
npm i -g vercel
vercel --prod
```

### Pre-Production Checklist

- [ ] Switch SQLite → PostgreSQL
- [ ] Replace SHA-256 hashing with bcrypt
- [ ] Use proper JWT (jsonwebtoken library)
- [ ] Add CORS restrictions
- [ ] Add rate limiting
- [ ] Set up Sentry error tracking
- [ ] Configure SSL (Cloudflare free tier)
- [ ] Set up automated backups
- [ ] Remove demo data
- [ ] Force admin password reset

## 📊 API Endpoints

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Sign in
- `GET /api/auth/me` — Current user

### Dashboard
- `GET /api/dashboard/stats` — Overview statistics
- `GET /api/dashboard/revenue-chart` — 6-month revenue
- `GET /api/dashboard/complaints-chart` — Complaint distribution
- `GET /api/dashboard/occupancy-chart` — Property occupancy

### Properties
- `GET /api/properties` — List (search, filter, paginate)
- `POST /api/properties` — Create
- `PATCH /api/properties/:id` — Update
- `DELETE /api/properties/:id` — Delete

### Rooms
- `GET /api/rooms` — List (property filter, type filter)
- `POST /api/rooms` — Create (auto-creates beds)
- `PATCH /api/rooms/:id` — Update
- `DELETE /api/rooms/:id` — Delete

### Bookings
- `GET /api/bookings` — List (status, date, search)
- `POST /api/bookings` — Create (auto-updates bed status)
- `PATCH /api/bookings/:id` — Update status

### Payments
- `GET /api/payments` — List (type, method, date)
- `POST /api/payments` — Record payment
- `PATCH /api/payments/:id` — Update

### Complaints
- `GET /api/complaints` — List (status, priority, category)
- `POST /api/complaints` — Submit
- `PATCH /api/complaints/:id` — Assign/resolve

### Notifications
- `GET /api/notifications` — List with unread count
- `POST /api/notifications/:id/read` — Mark read
- `POST /api/notifications/read-all` — Mark all read

### Reports
- `GET /api/reports/summary` — Business summary
- `GET /api/reports/monthly-revenue` — 12-month breakdown

### Admin
- `GET /api/users` — List users (admin only)
- `GET /api/audit-logs` — Audit trail (admin only)
- `POST /api/seed` — Seed demo data

## 📄 License

MIT
