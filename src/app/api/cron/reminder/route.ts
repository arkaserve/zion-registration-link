/**
 * GET /api/cron/reminder
 *
 * Sends the 5-day reminder email to every registrant who:
 *  - has consent_email = true
 *  - has status != 'cancelled'
 *
 * Call this endpoint on May 22, 2027 (5 days before the event).
 *
 * Protected by CRON_SECRET environment variable.
 *
 * To schedule automatically:
 *   - Vercel Cron: add to vercel.json (see DEPLOYMENT.md)
 *   - GitHub Actions cron job
 *   - Supabase pg_cron extension calling this via HTTP
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendReminderEmail } from "@/lib/email";
import { mailReady } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  // ── Auth ─────────────────────────────────────────────────────────
  const auth = req.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  if (!mailReady()) {
    return NextResponse.json({ message: "Email provider not configured." }, { status: 503 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey  = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ message: "Supabase not configured." }, { status: 503 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const { data, error } = await supabase
    .from("hc2027_registrations")
    .select("full_name, email, arrival_date, needs_transport, consent_email, status")
    .neq("status", "cancelled")
    .eq("consent_email", true);

  if (error) {
    console.error("Reminder fetch error:", error);
    return NextResponse.json({ message: "DB error." }, { status: 500 });
  }

  const rows = data ?? [];
  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    try {
      await sendReminderEmail({
        to: row.email,
        name: row.full_name,
        arrivalDate: row.arrival_date,
        needsTransport: row.needs_transport,
      });
      sent++;
    } catch (err) {
      console.error(`Reminder failed for ${row.email}:`, err);
      failed++;
    }
  }

  return NextResponse.json({ ok: true, sent, failed, total: rows.length });
}
