import { sql, assertDb } from "@/lib/db";
import { guard } from "@/lib/api";
export const dynamic = "force-dynamic";

// Public: the id of the latest reset (null if never reset). The kiosk shows the Musafari splash once per new id.
export const GET = () =>
  guard(async () => {
    assertDb();
    const [r] = await sql`SELECT value FROM settings WHERE key = 'reset_epoch'`;
    return Response.json({ epoch: r?.value ?? null });
  });
