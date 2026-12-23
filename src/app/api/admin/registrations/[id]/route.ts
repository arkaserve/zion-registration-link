import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PICKUP_VOLUNTEERS } from "@/lib/volunteers";
import { sendAlert, type Alert } from "@/lib/brotherAlerts";
import { stateName } from "@/lib/states";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Verify admin token
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || token !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ message: "Unauthorised." }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({})) as {
    status?: string; travel_group?: string; pickup_by?: string; drop_by?: string;
  };

  const allowedStatuses = ["confirmed", "cancelled", "waitlisted", "pending"];
  const updatePayload: Record<string, unknown> = {};

  if (body.status !== undefined) {
    if (!allowedStatuses.includes(body.status)) {
      return NextResponse.json({ message: "Invalid status." }, { status: 400 });
    }
    updatePayload.status = body.status;
    updatePayload.status_updated_at = new Date().toISOString();
  }

  if (body.travel_group !== undefined) {
    updatePayload.travel_group = body.travel_group || null;
  }

  for (const field of ["pickup_by", "drop_by"] as const) {
    const name = body[field];
    if (name === undefined) continue;
    if (name !== "" && !(PICKUP_VOLUNTEERS as readonly string[]).includes(name)) {
      return NextResponse.json({ message: "Unknown volunteer name." }, { status: 400 });
    }
    updatePayload[field] = name || null;
  }

  if (Object.keys(updatePayload).length === 0) {
    return NextResponse.json({ message: "No valid fields to update." }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );

  // Who had the trip before, so that only real changes are emailed.
  const assigning = "pickup_by" in updatePayload || "drop_by" in updatePayload;
  const before = assigning
    ? (await supabase.from("hc2027_registrations").select("pickup_by, drop_by").eq("id", id).single()).data
    : null;

  // select("*") so that a column not yet added cannot break status changes.
  const { data, error } = await supabase
    .from("hc2027_registrations")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (error && ["PGRST204", "42703"].includes(error.code)) {
    return NextResponse.json(
      { message: "The database is not ready for this yet. Run supabase/migrations/005_travel_columns.sql." },
      { status: 409 }
    );
  }
  if (error || !data) {
    return NextResponse.json({ message: "Registration not found." }, { status: 404 });
  }

  const alerts: Alert[] = [];
  for (const [field, leg] of [["pickup_by", "pickup"], ["drop_by", "drop"]] as const) {
    if (!(field in updatePayload)) continue;
    const now = (updatePayload[field] as string | null) ?? "";
    const earlier: string = before?.[field] ?? "";
    if (now === earlier) continue;
    if (earlier) alerts.push({ brother: earlier, leg, change: "removed" });
    if (now) alerts.push({ brother: now, leg, change: "assigned" });
  }

  const results = await Promise.all(
    alerts.map((alert) =>
      sendAlert(alert, {
        guest: data.full_name,
        phone: data.phone,
        city: [data.city, stateName(data.state_province ?? "")].filter(Boolean).join(", "),
        people: data.attendee_count,
        date: (alert.leg === "pickup" ? data.arrival_date : data.departure_date) ?? "",
        time: alert.leg === "pickup" ? ((data.arrival_time ?? "") as string).slice(0, 5) : "",
        pickupAt: data.pickup_details ?? "",
      })
    )
  );

  return NextResponse.json({
    ok: true,
    alerts: results,
    id: data.id,
    status: data.status,
    travel_group: data.travel_group ?? null,
    pickup_by: data.pickup_by ?? null,
    drop_by: data.drop_by ?? null,
  });
}
