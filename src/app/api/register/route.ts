import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { validateRegistration, hasErrors } from "@/lib/validation";
import { RegistrationFormData } from "@/types/registration";
import { sendConfirmationEmail } from "@/lib/email";
import { mailReady } from "@/lib/mailer";
import { notifyLark, registrationLarkMessage } from "@/lib/lark";
import { registrationLimit } from "@/lib/limit";
import { stateCode } from "@/lib/states";

// ── Rate limiting (in-memory per IP) ────────────────────────────────────────
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60_000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count += 1;
  return true;
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

// Columns by the migration in supabase/migrations/ that added them.
const LATER_COLUMNS = {
  "007_ride_details_and_children.sql": [
    "kid_names", "departure_time", "arrival_airport", "arrival_flight",
    "departure_airport", "departure_flight", "bags", "car_seats",
  ],
  "009_children_age_gender.sql": ["kid_ages", "kid_genders"],
} as const;

export async function POST(req: NextRequest) {
  // ── Rate limit ───────────────────────────────────────────────────
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { message: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  // ── Parse body ───────────────────────────────────────────────────
  let body: Partial<RegistrationFormData>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  // ── Server-side validation ───────────────────────────────────────
  const errors = validateRegistration(body);
  if (hasErrors(errors)) {
    return NextResponse.json({ message: "Validation failed.", errors }, { status: 422 });
  }

  // ── Supabase setup ───────────────────────────────────────────────
  const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey   = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { message: "Registration service is not yet configured. Please contact the organiser." },
      { status: 503 }
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // ── Capacity check ───────────────────────────────────────────────
  const limit = registrationLimit(); // null until a number is decided

  const { count: activeCount, error: countErr } = await supabase
    .from("hc2027_registrations")
    .select("*", { count: "exact", head: true })
    .neq("status", "cancelled");

  if (countErr) {
    console.error("Capacity count error:", countErr);
    return NextResponse.json({ message: "Could not verify capacity. Try again." }, { status: 500 });
  }

  const total = activeCount ?? 0;
  // With a limit set, people past it go on the waitlist instead of being turned away
  const registrationStatus: "confirmed" | "waitlisted" =
    limit !== null && total >= limit ? "waitlisted" : "confirmed";

  // ── Build & insert record ────────────────────────────────────────
  const ride = Boolean(body.needs_transport);
  const text = (value: unknown) => String(value ?? "").trim().slice(0, 200) || null;
  const count = (value: unknown) => Math.min(99, Math.max(0, Math.trunc(Number(value)) || 0));

  const record = {
    full_name:           String(body.full_name!).trim(),
    email:               String(body.email!).trim().toLowerCase(),
    phone:               String(body.phone!).trim(),
    address_line1:       "",   // no longer asked; the column still requires a value
    city:                String(body.city!).trim(),
    state_province:      stateCode(String(body.state_province!)),
    postal_code:         String(body.postal_code!).trim(),
    country:             "United States",
    arrival_date:        body.arrival_date,
    arrival_time:        ride ? text(body.arrival_time) : null,
    departure_date:      body.departure_date,
    departure_time:      ride ? text(body.departure_time) : null,
    arrival_airport:     ride ? text(body.arrival_airport) : null,
    arrival_flight:      ride ? text(body.arrival_flight) : null,
    departure_airport:   ride ? text(body.departure_airport) ?? text(body.arrival_airport) : null,
    departure_flight:    ride ? text(body.departure_flight) : null,
    bags:                ride ? count(body.bags) : null,
    car_seats:           ride ? count(body.car_seats) : null,
    kid_names:           (Array.isArray(body.kid_names) ? body.kid_names : []).map((name) => String(name).trim().slice(0, 80)),
    // Validated above: one age and gender for each name, or none at all.
    kid_ages:            body.kid_names?.length ? body.kid_ages!.slice(0, body.kid_names.length).map(Number) : [],
    kid_genders:         body.kid_names?.length ? body.kid_genders!.slice(0, body.kid_names.length) : [],
    registration_type:   body.registration_type,
    attendee_count:      Number(body.attendee_count),
    needs_transport:     Boolean(body.needs_transport),
    pickup_details:      body.needs_transport && body.pickup_details ? String(body.pickup_details).trim() : null,
    comments:            body.comments ? String(body.comments).trim() : null,
    consent_email:       Boolean(body.consent_email),
    status:              registrationStatus,
    status_updated_at:   new Date().toISOString(),
    // DB default (gen_random_uuid()) auto-fills this; no need to send it
  };

  const insert = (row: Partial<typeof record>) =>
    supabase.from("hc2027_registrations").insert(row).select("id, cancel_token").single();

  let { data: inserted, error: insertErr } = await insert(record);

  const columnMissing = (column: string) =>
    !!insertErr && ["PGRST204", "42703"].includes(insertErr.code) && insertErr.message.includes(column);

  // Until a migration has been run its columns do not exist. Keep what the person
  // typed in the comments rather than turning them away.
  let row: Partial<typeof record> = record;
  for (const [migration, columns] of Object.entries(LATER_COLUMNS)) {
    if (!columns.some(columnMissing)) continue;
    console.warn(`New columns are missing: run supabase/migrations/${migration}`);
    const extra = columns.filter((c) => record[c] !== null && String(record[c]) !== "")
      .map((c) => `${c.replace(/_/g, " ")}: ${[record[c]].flat().join(", ")}`)
      .join("; ");
    row = { ...row, comments: [row.comments, extra].filter(Boolean).join(" | ") || null };
    for (const column of columns) delete row[column];
    ({ data: inserted, error: insertErr } = await insert(row));
  }

  // The same for migration 005 and the registration type.
  if (columnMissing("registration_type")) {
    console.warn("registration_type column is missing: run supabase/migrations/005_travel_columns.sql");
    const withoutType = { ...row };
    delete withoutType.registration_type;
    ({ data: inserted, error: insertErr } = await insert(withoutType));
  }

  if (insertErr) {
    if (insertErr.code === "23505") {
      return NextResponse.json(
        { message: "An entry with this email already exists." },
        { status: 409 }
      );
    }
    console.error("Registration insert error:", insertErr.code, insertErr.message);
    return NextResponse.json(
      { message: "Could not save your registration. Please try again later." },
      { status: 500 }
    );
  }

  // ── Side effects (non-blocking — never fail the response) ────────
  const newTotal = total + 1;

  // The guest's own link for cancelling, sent in the confirmation email.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  const cancelUrl = `${appUrl}/cancel?token=${inserted?.cancel_token ?? ""}`;

  // Confirmation email. Waited for, because a serverless function can be frozen
  // as soon as it has answered, before the mail has left.
  if (mailReady()) {
    await sendConfirmationEmail({
      to: record.email,
      name: record.full_name,
      attendeeCount: record.attendee_count,
      arrivalDate: record.arrival_date!,
      departureDate: record.departure_date!,
      needsTransport: record.needs_transport,
      status: registrationStatus,
      cancelUrl: inserted?.cancel_token ? cancelUrl : undefined,
    }).catch((err) => console.error("Confirmation email failed:", err));
  }

  // Lark admin notification
  notifyLark(
    registrationLarkMessage({
      name: record.full_name,
      email: record.email,
      registrationType: record.registration_type,
      attendeeCount: record.attendee_count,
      arrivalDate: record.arrival_date!,
      departureDate: record.departure_date!,
      status: registrationStatus,
      total: newTotal,
      capacity: limit,
    })
  );

  return NextResponse.json(
    { ok: true, status: registrationStatus, capacity: { used: newTotal, max: limit }, cancelUrl },
    { status: 201 }
  );
}
