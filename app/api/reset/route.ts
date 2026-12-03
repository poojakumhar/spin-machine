import { sql, assertDb } from "@/lib/db";
import { guard } from "@/lib/api";
export const dynamic = "force-dynamic";

// Public, called by the kiosk when Esc is pressed 3 times in 10 seconds. Does the same as the admin's
// "Restart script at spin 1" (history and script are kept), so the script restarts and the splash shows again.
export const POST = () =>
  guard(async () => {
    assertDb();
    const [{ c }] = await sql`SELECT count(*)::int AS c FROM spins`;
    await sql.transaction([
      sql`INSERT INTO settings (key, value) VALUES ('spin_offset', ${String(c)}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      sql`INSERT INTO settings (key, value) VALUES ('reset_epoch', ${String(Date.now())}) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    ]);
    return Response.json({ ok: true });
  });
