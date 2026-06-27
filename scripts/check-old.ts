import { Database } from "bun:sqlite";

const db = new Database("/tmp/old-dev.db");
const tables = ["users", "properties", "rooms", "beds", "bookings", "payments", "complaints", "notifications", "audit_logs"];
for (const t of tables) {
  const count = db.query(`SELECT count(*) as c FROM ${t}`).get() as any;
  console.log(`${t}: ${count.c}`);
}

// Check admin user password hash
const admin = db.query("SELECT email, passwordHash FROM users WHERE email = 'admin@chennaipg.com'").get() as any;
if (admin) console.log("Admin hash:", admin.passwordHash.substring(0, 20) + "...");

db.close();
