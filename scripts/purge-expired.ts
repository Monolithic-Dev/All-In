import { lt } from "drizzle-orm";
import { getDb, closeDb } from "@/server/db";
import { occasion } from "@/server/db/schema";

/** Returns true when an occasion is past its hard expiry boundary. */
export function isExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/** Deletes expired occasions; dependent rows are removed by the database cascades. */
export async function purgeExpired(now = new Date()): Promise<number> {
  const deleted = await getDb()
    .delete(occasion)
    .where(lt(occasion.expiresAt, now))
    .returning({ id: occasion.id });
  return deleted.length;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}`) {
  try {
    const count = await purgeExpired();
    console.log(`Purged ${count} expired occasion(s).`);
  } finally {
    await closeDb();
  }
}
