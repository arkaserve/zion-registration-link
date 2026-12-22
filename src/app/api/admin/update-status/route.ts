import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendWaitlistPromotionEmail } from "@/lib/email";
import { notifyLark, cancellationLarkMessage } from "@/lib/lark";

export async function PATCH(req: NextRequest) {
  // ── Auth ─────────────────────────────────────────────────────────
  const auth = req.headers.get("authorization") ?? "";
  if (!process.env.ADMIN_SECRET || auth !== `Bearer ${process.env.ADMIN_SECRET}`) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey  = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ message: "Service not configured." }, { status: 503 });
  }

  let body: { id: string; status: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid body." }, { status: 400 });
  }

  const VALID_STATUSES = ["pending", "confirmed", "waitlisted", "cancelled"];
  if (!body.id || !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json({ message: "Invalid id or status." }, { status: 422 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  // Fetch current row
  const { data: row, error: fetchErr } = await supabase
    .from("hc2027_registrations")
    .select("id, full_name, email, status, consent_email, needs_transport, arrival_date, departure_date, attendee_count")
    .eq("id", body.id)
    .single();

  if (fetchErr || !row) {
    return NextResponse.json({ message: "Registration not found." }, { status: 404 });
  }

  const prevStatus = row.status;
  const newStatus = body.status;

  // Update status
  const { error: updateErr } = await supabase
    .from("hc2027_registrations")
    .update({ status: newStatus, status_updated_at: new Date().toISOString() })
    .eq("id", body.id);

  if (updateErr) {
    console.error("Status update error:", updateErr);
    return NextResponse.json({ message: "Update failed." }, { status: 500 });
  }

  const MAX_REGISTRATIONS = parseInt(process.env.MAX_REGISTRATIONS ?? "300", 10);

  // ── When cancelling: notify Lark + auto-promote first waitlisted ──
  if (newStatus === "cancelled" && prevStatus !== "cancelled") {
    // Count remaining active
    const { count: remaining } = await supabase
      .from("hc2027_registrations")
      .select("*", { count: "exact", head: true })
      .neq("status", "cancelled");

    notifyLark(
      cancellationLarkMessage({
        name: row.full_name,
        email: row.email,
        total: remaining ?? 0,
        capacity: MAX_REGISTRATIONS,
      })
    );

    // Auto-promote the oldest waitlisted record
    const { data: waitlisted } = await supabase
      .from("hc2027_registrations")
      .select("id, full_name, email, consent_email")
      .eq("status", "waitlisted")
      .order("created_at", { ascending: true })
      .limit(1)
      .single();

    if (waitlisted) {
      await supabase
        .from("hc2027_registrations")
        .update({ status: "pending", status_updated_at: new Date().toISOString() })
        .eq("id", waitlisted.id);

      if (waitlisted.consent_email && process.env.RESEND_API_KEY) {
        sendWaitlistPromotionEmail({
          to: waitlisted.email,
          name: waitlisted.full_name,
        }).catch((err) => console.error("Waitlist promotion email failed:", err));
      }
    }
  }

  return NextResponse.json({ ok: true, id: body.id, status: newStatus });
}
