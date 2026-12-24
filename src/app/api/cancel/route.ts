import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { tellBrothersOfCancellation } from "@/lib/trips";
import { promoteFromWaitlist } from "@/lib/waitlist";

export async function POST(req: NextRequest) {
  const { token } = await req.json().catch(() => ({})) as { token?: string };

  if (!token || typeof token !== "string" || token.length < 10) {
    return NextResponse.json({ message: "Invalid cancellation token." }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );

  const { data, error } = await supabase
    .from("hc2027_registrations")
    .update({ status: "cancelled", status_updated_at: new Date().toISOString() })
    .eq("cancel_token", token)
    .neq("status", "cancelled")
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { message: "Token not found or registration is already cancelled." },
      { status: 404 }
    );
  }

  // Only a first cancellation gets this far, so each Brother is told once.
  await tellBrothersOfCancellation(data);
  await promoteFromWaitlist(supabase);

  return NextResponse.json({ ok: true, name: data.full_name, email: data.email });
}
