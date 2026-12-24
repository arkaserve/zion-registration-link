/**
 * Emails a Brother when a pickup or drop is given to them or taken away.
 * Needs BROTHER_EMAILS and a way to send mail (see mailer.ts and .env.local.example).
 * Server only.
 */
import { mailReady, sendMail } from "./mailer";

export type Alert = { brother: string; leg: "pickup" | "drop"; change: "assigned" | "removed" | "cancelled" };
export type AlertResult = Alert & { sent: boolean; reason?: "not-set-up" | "no-address" | "failed" };
export type Trip = {
  guest: string; phone: string; city: string; people: number;
  date: string; time: string; pickupAt: string;
  flight?: string; bags?: number; carSeats?: number; kids?: number;
};

const nameKey = (name: string) => name.replace(/^\s*bro(\.|\s)/i, "").trim().toLowerCase();

/** Reads "Bro. Anil=anil@example.com, Bro. Koti=koti@example.com". */
export function brotherEmail(brother: string, list = process.env.BROTHER_EMAILS ?? ""): string | null {
  for (const entry of list.split(/[,;\n]/)) {
    const [name, address] = entry.split("=").map((part) => part.trim());
    if (address?.includes("@") && nameKey(name) === nameKey(brother)) return address;
  }
  return null;
}

function when({ date, time }: Trip): string {
  if (!date) return "date not given";
  const day = new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  if (!time) return day;
  const [h, m] = time.split(":").map(Number);
  return `${day} at ${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function alertMessage({ brother, leg, change }: Alert, trip: Trip) {
  const job = leg === "pickup" ? "pick up" : "drop off";
  if (change === "cancelled") {
    return {
      subject: `HC 2027: ${trip.guest} has cancelled`,
      text: `Dear ${brother},\n\n${trip.guest} has cancelled their registration, so there is no ${leg === "pickup" ? "pickup" : "drop-off"} to do (${when(trip)}). No action is needed.\n\nZion Prayer House`,
    };
  }
  if (change === "removed") {
    return {
      subject: `HC 2027: you no longer need to ${job} ${trip.guest}`,
      text: `Dear ${brother},\n\nYou are no longer assigned to ${job} ${trip.guest} (${when(trip)}). No action is needed.\n\nZion Prayer House`,
    };
  }
  const lines = [
    `Guest: ${trip.guest}`,
    `People: ${trip.people}${trip.kids ? ` (${trip.kids} under 15)` : ""}`,
    `Phone: ${trip.phone}`,
    trip.city && `City: ${trip.city}`,
    `${leg === "pickup" ? "Arrives" : "Leaves"}: ${when(trip)}`,
    trip.pickupAt && `${leg === "pickup" ? "Pick up at" : "Drop off at"}: ${trip.pickupAt}`,
    trip.flight && `Flight: ${trip.flight}`,
    !!trip.bags && `Bags: ${trip.bags}`,
    !!trip.carSeats && `Child car seats needed: ${trip.carSeats}`,
  ].filter(Boolean);
  return {
    subject: `HC 2027: ${job} ${trip.guest}, ${when(trip)}`,
    text: `Dear ${brother},\n\nYou have been assigned to ${job} a guest for Holy Convocation 2027.\n\n${lines.join("\n")}\n\nThank you,\nZion Prayer House`,
  };
}

/** Never throws: the assignment is already saved, so a mail problem is only reported. */
export async function sendAlert(alert: Alert, trip: Trip): Promise<AlertResult> {
  if (!mailReady()) return { ...alert, sent: false, reason: "not-set-up" };

  const to = brotherEmail(alert.brother);
  if (!to) return { ...alert, sent: false, reason: "no-address" };

  try {
    await sendMail({ to, ...alertMessage(alert, trip) });
    return { ...alert, sent: true };
  } catch (error) {
    console.error("Brother alert failed:", error instanceof Error ? error.message : error);
    return { ...alert, sent: false, reason: "failed" };
  }
}
