import { Database } from "bun:sqlite";
import { createHash, randomBytes } from "crypto";

// Write directly to the old DB that the server has open via FD 51
const db = new Database("/tmp/old-dev.db");

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(salt + password).digest("hex");
  return `${salt}:${hash}`;
}

// Get existing data
const users = db.query("SELECT id, email, name, role FROM users").all() as any[];
console.log("Existing users:", users.map(u => `${u.name} (${u.role})`).join(", "));

const owner = users.find(u => u.role === "OWNER");
const tenants = users.filter(u => u.role === "TENANT");
const admin = users.find(u => u.role === "ADMIN");

if (!owner || tenants.length < 3 || !admin) {
  console.log("Missing required users, aborting");
  db.close();
  process.exit(1);
}

// Update admin password hash to make sure login works
const adminHash = hashPassword("admin123");
db.query("UPDATE users SET password_hash = ? WHERE email = 'admin@chennaipg.com'").run(adminHash);
const ownerHash = hashPassword("owner123");
db.query("UPDATE users SET password_hash = ? WHERE email = 'owner@chennaipg.com'").run(ownerHash);
const tenantHash = hashPassword("tenant123");
db.query("UPDATE users SET password_hash = ? WHERE role = 'TENANT'").run(tenantHash);
console.log("✓ Password hashes updated");

// Get rooms with beds
const rooms = db.query("SELECT id, property_id, rent_amount, deposit_amount FROM rooms LIMIT 20").all() as any[];
const beds = db.query("SELECT id, room_id, status FROM beds WHERE status = 'VACANT'").all() as any[];
console.log(`Rooms: ${rooms.length}, Vacant beds: ${beds.length}`);

// Create bookings for each tenant
const usedBedIds = new Set<string>();
const bookingStatuses = ["PENDING", "CONFIRMED", "ACTIVE", "ACTIVE", "ACTIVE", "COMPLETED"];
const insertBooking = db.prepare("INSERT INTO bookings (id, tenant_id, property_id, room_id, bed_id, status, check_in_date, monthly_rent, security_deposit, move_in_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))");
const insertPayment = db.prepare("INSERT INTO payments (id, user_id, booking_id, amount, payment_type, payment_method, status, due_date, paid_date, receipt_number, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))");

for (const tenant of tenants) {
  for (let b = 0; b < 2; b++) {
    const room = rooms[Math.floor(Math.random() * rooms.length)];
    const bed = beds.find((bed: any) => bed.room_id === room.id && !usedBedIds.has(bed.id));
    if (bed) usedBedIds.add(bed.id);
    const status = bookingStatuses[Math.floor(Math.random() * bookingStatuses.length)];
    const checkIn = `2026-0${Math.floor(Math.random() * 5) + 1}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, "0")}`;
    const bookingId = "bkg_" + randomBytes(8).toString("hex");

    insertBooking.run(bookingId, tenant.id, room.property_id, room.id, bed?.id || null, status, checkIn, room.rent_amount, room.deposit_amount, status === "ACTIVE" ? checkIn : null);

    const paymentTypes = ["RENT", "DEPOSIT", "MAINTENANCE"];
    for (let p = 0; p < 3; p++) {
      const payStatus = Math.random() > 0.3 ? "COMPLETED" : "PENDING";
      const payId = "pay_" + randomBytes(8).toString("hex");
      insertPayment.run(payId, tenant.id, bookingId, p === 0 ? room.rent_amount : p === 1 ? room.deposit_amount : 500, paymentTypes[p], ["CASH", "UPI", "BANK_TRANSFER"][Math.floor(Math.random() * 3)], payStatus, `2026-06-${String(p + 1).padStart(2, "0")}`, payStatus === "COMPLETED" ? `2026-06-${String(Math.floor(Math.random() * 28) + 1).padStart(2, "0")}` : null, payStatus === "COMPLETED" ? "RCP-" + randomBytes(4).toString("hex").toUpperCase() : null);
    }
  }
}
console.log("✓ Bookings & payments created");

// Create complaints
const subjects = ["Leaking tap in bathroom", "WiFi not working", "AC not cooling", "Noise from room", "Food quality issue", "Hot water not available", "Elevator not working", "Parking space issue"];
const categories = ["MAINTENANCE", "ELECTRICAL", "PLUMBING", "CLEANING", "FOOD", "MAINTENANCE", "MAINTENANCE", "SECURITY"];
const insertComplaint = db.prepare("INSERT INTO complaints (id, user_id, subject, description, category, priority, status, assigned_to, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))");

for (let i = 0; i < 12; i++) {
  const tenant = tenants[i % tenants.length];
  insertComplaint.run("cmp_" + randomBytes(8).toString("hex"), tenant.id, subjects[i % subjects.length], `Detailed description for: ${subjects[i % subjects.length]}. This issue needs immediate attention.`, categories[i % categories.length], ["LOW", "MEDIUM", "HIGH", "URGENT"][i % 4], ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"][Math.floor(Math.random() * 4)], Math.random() > 0.4 ? owner.id : null);
}
console.log("✓ Complaints created");

// Create notifications
const insertNotification = db.prepare("INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, datetime('now'))");
insertNotification.run("not_" + randomBytes(8).toString("hex"), tenants[0].id, "Welcome!", "Welcome to Chennai PG Management System.", "INFO");
insertNotification.run("not_" + randomBytes(8).toString("hex"), tenants[0].id, "Payment Due", "Your rent payment of ₹8,500 is due on July 1st.", "PAYMENT");
insertNotification.run("not_" + randomBytes(8).toString("hex"), tenants[1]?.id || tenants[0].id, "Booking Confirmed", "Your booking has been confirmed.", "BOOKING");
insertNotification.run("not_" + randomBytes(8).toString("hex"), admin.id, "New Registration", "A new tenant has registered.", "INFO");
console.log("✓ Notifications created");

// Create audit logs
const insertAudit = db.prepare("INSERT INTO audit_logs (id, user_id, action, entity, entity_id, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))");
insertAudit.run("aud_" + randomBytes(8).toString("hex"), admin.id, "REGISTER", "User", admin.id);
insertAudit.run("aud_" + randomBytes(8).toString("hex"), owner.id, "REGISTER", "User", owner.id);
insertAudit.run("aud_" + randomBytes(8).toString("hex"), tenants[0].id, "REGISTER", "User", tenants[0].id);
console.log("✓ Audit logs created");

// Now copy the updated old DB back
db.close();

// Verify final counts
const verify = new Database("/tmp/old-dev.db");
const counts: any = {};
for (const t of ["users", "properties", "rooms", "beds", "bookings", "payments", "complaints", "notifications", "audit_logs"]) {
  counts[t] = (verify.query(`SELECT count(*) as c FROM ${t}`).get() as any).c;
}
console.log("\nFinal counts:", counts);
verify.close();

console.log("\n✓ Old DB fully seeded! Server should now have all data.");
