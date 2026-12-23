/**
 * Lark (Feishu) incoming webhook — posts admin notifications to a team channel.
 * Configure LARK_WEBHOOK_URL in your env to enable. If unset, notifications are
 * silently skipped (never breaks registration flow).
 *
 * To set up:
 *  1. In your Lark workspace → Bots → Add Bot → Incoming Webhook
 *  2. Copy the webhook URL and set it as LARK_WEBHOOK_URL
 */
export async function notifyLark(text: string): Promise<void> {
  const url = process.env.LARK_WEBHOOK_URL;
  if (!url) return; // Silently skip if not configured

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ msg_type: "text", content: { text } }),
    });
  } catch (err) {
    // Never let a Lark failure break the main request
    console.warn("Lark notification failed:", err);
  }
}

export function registrationLarkMessage(params: {
  name: string;
  email: string;
  registrationType?: string;
  attendeeCount: number;
  arrivalDate: string;
  departureDate: string;
  status: string;
  total: number;
  capacity: number | null;
}): string {
  const { name, email, registrationType, attendeeCount, arrivalDate, departureDate, status, total, capacity } = params;
  return [
    `🙏 New HC 2027 Registration`,
    `Name: ${name}`,
    `Email: ${email}`,
    `Type: ${registrationType || "-"}`,
    `Attendees: ${attendeeCount}`,
    `Arrival: ${arrivalDate}  |  Departure: ${departureDate}`,
    `Status: ${status.toUpperCase()}`,
    capacity ? `Capacity: ${total}/${capacity} (${Math.round((total / capacity) * 100)}%)` : `Registrations so far: ${total}`,
  ].join("\n");
}

export function cancellationLarkMessage(params: {
  name: string;
  email: string;
  total: number;
  capacity: number | null;
}): string {
  const { name, email, total, capacity } = params;
  return [
    `❌ HC 2027 Registration Cancelled`,
    `Name: ${name}`,
    `Email: ${email}`,
    capacity ? `Remaining: ${total}/${capacity}` : `Registrations now: ${total}`,
  ].join("\n");
}
