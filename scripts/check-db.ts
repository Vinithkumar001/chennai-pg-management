import { Database } from "bun:sqlite";

try {
  const db = new Database("prisma/dev.db");
  const tables = db.query("SELECT name FROM sqlite_master WHERE type='table'").all() as any[];
  console.log("Tables:", tables.map(t => t.name).join(", "));
  
  for (const t of tables) {
    try {
      const count = db.query(`SELECT count(*) as c FROM ${t.name}`).get() as any;
      console.log(`  ${t.name}: ${count.c} rows`);
    } catch (e: any) {
      console.log(`  ${t.name}: ERROR - ${e.message}`);
    }
  }
  db.close();
} catch (e: any) {
  console.error("Failed to open dev.db:", e.message);
}
