import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { buildDailyAttendance } from "@/lib/reportUtils";
import { registrationLimit } from "@/lib/limit";
import { isComing } from "@/lib/attendance";
import { RegistrationRow } from "@/types/registration";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const secret = process.env.ADMIN_SECRET;
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey  = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ message: "Service not configured." }, { status: 503 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const { data, error } = await supabase
    .from("hc2027_registrations")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Admin report fetch error:", error);
    return NextResponse.json({ message: "Could not fetch registrations." }, { status: 500 });
  }

  const rows: RegistrationRow[] = data ?? [];
  const activeCount = rows.filter((r) => isComing(r.status)).length;

  const summary = {
    total_registrations: rows.length,
    total_attendees: rows.filter((r) => isComing(r.status)).reduce((s, r) => s + r.attendee_count, 0),
    transport_requested: rows.filter((r) => r.needs_transport && isComing(r.status)).length,
    consent_email: rows.filter((r) => r.consent_email).length,
    capacity: { used: activeCount, max: registrationLimit() },
    by_status: {
      pending:   rows.filter((r) => r.status === "pending").length,
      confirmed: rows.filter((r) => r.status === "confirmed").length,
      waitlisted:rows.filter((r) => r.status === "waitlisted").length,
      cancelled: rows.filter((r) => r.status === "cancelled").length,
    },
    daily_attendance: buildDailyAttendance(rows.filter((r) => isComing(r.status))),
  };

  return NextResponse.json(
    { summary, registrations: rows },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
