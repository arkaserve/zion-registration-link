import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PICKUP_VOLUNTEERS } from "@/lib/volunteers";
import { sendAlert, type Alert } from "@/lib/brotherAlerts";
import { tellBrothersOfCancellation, tripFor } from "@/lib/trips";
import { promoteFromWaitlist, type Promoted } from "@/lib/waitlist";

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
    hotel_name?: string; hotel_rooms?: number; hotel_room_numbers?: string;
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

  for (const field of ["hotel_name", "hotel_room_numbers"] as const) {
    const value = body[field];
    if (value !== undefined) updatePayload[field] = String(value).trim().slice(0, 120) || null;
  }

  if (body.hotel_rooms !== undefined) {
    const rooms = Number(body.hotel_rooms);
    if (!Number.isInteger(rooms) || rooms < 0 || rooms > 99) {
      return NextResponse.json({ message: "Rooms must be a number from 0 to 99." }, { status: 400 });
    }
    updatePayload.hotel_rooms = rooms || null;
  }

  if (Object.keys(updatePayload).length === 0) {
    return NextResponse.json({ message: "No valid fields to update." }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );

  // What it was before, so that only real changes are emailed.
  const assigning = "pickup_by" in updatePayload || "drop_by" in updatePayload;
  const cancelling = updatePayload.status === "cancelled";
  const before = assigning || cancelling
    ? (await supabase.from("hc2027_registrations").select("status, pickup_by, drop_by").eq("id", id).single()).data
    : null;

  // select("*") so that a column not yet added cannot break status changes.
  const { data, error } = await supabase
    .from("hc2027_registrations")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (error && ["PGRST204", "42703"].includes(error.code)) {
    const migration = Object.keys(updatePayload).some((key) => key.startsWith("hotel_"))
      ? "008_hotel_allotment.sql"
      : "005_travel_columns.sql";
    return NextResponse.json(
      { message: `The database is not ready for this yet. Run supabase/migrations/${migration}.` },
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

  const results = await Promise.all(alerts.map((alert) => sendAlert(alert, tripFor(data, alert.leg))));
  let promoted: Promoted[] = [];
  if (cancelling && before?.status !== "cancelled") {
    results.push(...(await tellBrothersOfCancellation(data)));
    promoted = await promoteFromWaitlist(supabase);
  }

  return NextResponse.json({
    ok: true,
    alerts: results,
    promoted,
    id: data.id,
    status: data.status,
    travel_group: data.travel_group ?? null,
    pickup_by: data.pickup_by ?? null,
    drop_by: data.drop_by ?? null,
  });
}
