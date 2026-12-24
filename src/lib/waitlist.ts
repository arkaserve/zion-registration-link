/** Fills free places from the waitlist, oldest first. Server only. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendWaitlistPromotionEmail } from "./email";
import { registrationLimit } from "./limit";
import { mailReady } from "./mailer";

export type Promoted = { name: string; emailed: boolean };

const TABLE = "hc2027_registrations";

/** Never throws: the cancellation that freed the place has already been saved. */
export async function promoteFromWaitlist(supabase: SupabaseClient): Promise<Promoted[]> {
  try {
    const limit = registrationLimit();
    const { count, error } = await supabase
      .from(TABLE)
      .select("*", { count: "exact", head: true })
      .in("status", ["confirmed", "pending"]);
    if (error) throw error;

    const free = limit === null ? 1000 : limit - (count ?? 0);
    if (free <= 0) return [];

    const { data: next, error: listError } = await supabase
      .from(TABLE)
      .select("id, full_name, email")
      .eq("status", "waitlisted")
      .order("created_at", { ascending: true })
      .limit(free);
    if (listError) throw listError;

    const promoted: Promoted[] = [];
    for (const row of next ?? []) {
      const { error: updateError } = await supabase
        .from(TABLE)
        .update({ status: "confirmed", status_updated_at: new Date().toISOString() })
        .eq("id", row.id)
        .eq("status", "waitlisted");
      if (updateError) throw updateError;

      // About their own registration, so it does not depend on the updates consent.
      let emailed = false;
      if (mailReady()) {
        try {
          await sendWaitlistPromotionEmail({ to: row.email, name: row.full_name });
          emailed = true;
        } catch (err) {
          console.error("Waitlist email failed:", err);
        }
      }
      promoted.push({ name: row.full_name, emailed });
    }
    return promoted;
  } catch (err) {
    console.error("Waitlist promotion failed:", err);
    return [];
  }
}
