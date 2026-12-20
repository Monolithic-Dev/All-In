/**
 * @file CLI and scheduled maintenance helper for purging expired AllIn occasions.
 * Usage: Run `pnpm tsx scripts/purge-expired.ts` periodically or call `purgeExpired()`
 * in tests to atomically clear circular FK references and cascade-delete expired rows.
 */
import { inArray, lte } from "drizzle-orm";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { getDb, closeDb } from "@/server/db";
import { occasion } from "@/server/db/schema";

/**
 * Returns true when an occasion has reached or passed its hard expiry timestamp.
 * Matches synchronous 410 EXPIRED boundary semantics (`expiresAt <= now`).
 */
export function isExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/**
 * Deletes expired occasions transactionally under row locks (`expiresAt <= now`).
 * Clears deferrable batchId/currentPlanId references before cascade-deleting rows.
 */
export async function purgeExpired(now = new Date()): Promise<number> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const expiredRows = await tx
      .select({ id: occasion.id })
      .from(occasion)
      .where(lte(occasion.expiresAt, now))
      .for("update");

    if (expiredRows.length === 0) {
      return 0;
    }

    const ids = expiredRows.map((row) => row.id);
    await tx
      .update(occasion)
      .set({ batchId: null, currentPlanId: null })
      .where(inArray(occasion.id, ids));

    const deleted = await tx
      .delete(occasion)
      .where(inArray(occasion.id, ids))
      .returning({ id: occasion.id });

    return deleted.length;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const count = await purgeExpired();
    console.log(`Purged ${count} expired occasion(s).`);
  } finally {
    await closeDb();
  }
}
