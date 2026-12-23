import type { AlertResult } from "./brotherAlerts";

export type AlertNote = { ok: boolean; text: string };

/** What to tell the admin after saving an assignment. */
export function alertNote(results: AlertResult[] | undefined): AlertNote | null {
  if (!results?.length) return null;
  if (results.some((r) => r.reason === "not-set-up")) {
    return { ok: false, text: "Saved. No email was sent, because email is not set up yet." };
  }
  const text = results.map((r) => {
    if (r.sent) return `Email sent to ${r.brother}.`;
    if (r.reason === "no-address") return `No email address for ${r.brother}. Please tell them yourself.`;
    return `The email to ${r.brother} did not send. Please tell them yourself.`;
  });
  return { ok: results.every((r) => r.sent), text: `Saved. ${text.join(" ")}` };
}
