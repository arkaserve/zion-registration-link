import { sendMail } from "./mailer";
import { EVENT_CONFIG } from "@/types/registration";

// Names come from a public form, so they must not be read as HTML.
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ─── Confirmation email ───────────────────────────────────────────────────────
export async function sendConfirmationEmail(params: {
  to: string;
  name: string;
  attendeeCount: number;
  arrivalDate: string;
  departureDate: string;
  needsTransport: boolean;
  status: "pending" | "confirmed" | "waitlisted";
  cancelUrl?: string;
}) {
  const { to, name, attendeeCount, arrivalDate, departureDate, needsTransport, status, cancelUrl } = params;

  const statusNote =
    status === "waitlisted"
      ? `<p style="background:#fef9c3;border:1px solid #fcd34d;border-radius:6px;padding:12px 16px;color:#92400e;">
           <strong>You are currently on the waitlist.</strong> We will email you as soon as a confirmed spot becomes available.
         </p>`
      : `<p style="background:#dcfce7;border:1px solid #86efac;border-radius:6px;padding:12px 16px;color:#166534;">
           <strong>Your spot is recorded.</strong> The organiser team will follow up with further details.
         </p>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:'Source Sans Pro',Helvetica,Arial,sans-serif;background:#f5f5f5;color:#333;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.1);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1a1a2e 60%,#CE0F3D 100%);padding:36px 32px;text-align:center;">
            <p style="color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">Zion Prayer House, Dallas</p>
            <h1 style="color:#fff;font-size:28px;margin:0;letter-spacing:0.06em;text-transform:uppercase;">HOLY CONVOCATION</h1>
            <h2 style="color:#ffd700;font-size:32px;margin:4px 0 0;font-weight:800;">2027</h2>
            <p style="color:rgba(255,255,255,0.8);margin:16px 0 0;font-size:16px;">May 27–31, 2027 &nbsp;·&nbsp; Allen, Texas, USA</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px;">
            <p style="font-size:18px;margin:0 0 20px;">Dear <strong>${escapeHtml(name)}</strong>,</p>
            <p style="margin:0 0 20px;line-height:1.7;">
              Thank you for registering for <strong>HOLY CONVOCATION 2027</strong>. We are excited to have you join us!
            </p>

            ${statusNote}

            <!-- Details table -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;border:1px solid #e5e7eb;border-radius:6px;overflow:hidden;">
              <tr style="background:#f9f9f9;">
                <td style="padding:10px 16px;font-weight:700;font-size:14px;width:40%;">Event</td>
                <td style="padding:10px 16px;font-size:14px;">HOLY CONVOCATION 2027</td>
              </tr>
              <tr>
                <td style="padding:10px 16px;font-weight:700;font-size:14px;">Dates</td>
                <td style="padding:10px 16px;font-size:14px;">May 27–31, 2027</td>
              </tr>
              <tr style="background:#f9f9f9;">
                <td style="padding:10px 16px;font-weight:700;font-size:14px;">Location</td>
                <td style="padding:10px 16px;font-size:14px;">${EVENT_CONFIG.venue}<br>${EVENT_CONFIG.venueAddress}</td>
              </tr>
              <tr>
                <td style="padding:10px 16px;font-weight:700;font-size:14px;">Your arrival</td>
                <td style="padding:10px 16px;font-size:14px;">${arrivalDate}</td>
              </tr>
              <tr style="background:#f9f9f9;">
                <td style="padding:10px 16px;font-weight:700;font-size:14px;">Your departure</td>
                <td style="padding:10px 16px;font-size:14px;">${departureDate}</td>
              </tr>
              <tr>
                <td style="padding:10px 16px;font-weight:700;font-size:14px;">Attendees</td>
                <td style="padding:10px 16px;font-size:14px;">${attendeeCount} person${attendeeCount > 1 ? "s" : ""}</td>
              </tr>
              ${needsTransport ? `<tr style="background:#f9f9f9;"><td style="padding:10px 16px;font-weight:700;font-size:14px;">Transport</td><td style="padding:10px 16px;font-size:14px;">Requested ✓</td></tr>` : ""}
            </table>

            <p style="margin:20px 0;line-height:1.7;font-size:14px;color:#666;">
              Further details about the schedule and accommodation will be shared as they are finalised.
              Please keep this email as your registration record.
            </p>
            ${cancelUrl ? `<p style="margin:0 0 20px;line-height:1.7;font-size:14px;color:#666;">
              Unable to come after all? <a href="${escapeHtml(cancelUrl)}" style="color:#CE0F3D;">Cancel your registration</a>,
              so that your place, room and ride can be given to others.
            </p>` : ""}

            <p style="margin:0;line-height:1.7;font-size:14px;color:#666;">
              Blessings,<br>
              <strong>The Zion Prayer House Team</strong><br>
              <a href="https://www.zionprayerhouse.org" style="color:#CE0F3D;">zionprayerhouse.org</a>
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#1a1a2e;padding:20px 32px;text-align:center;">
            <p style="color:#aaa;font-size:12px;margin:0;">
              You are receiving this email because you registered for HOLY CONVOCATION 2027.<br>
              Zion Prayer House, Dallas &nbsp;·&nbsp; Allen, Texas, USA
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return sendMail({
    to,
    subject: `Registration Received — HOLY CONVOCATION 2027${status === "waitlisted" ? " (Waitlist)" : ""}`,
    html,
  });
}

// ─── 5-day reminder email ─────────────────────────────────────────────────────
export async function sendReminderEmail(params: {
  to: string;
  name: string;
  arrivalDate: string;
  needsTransport: boolean;
}) {
  const { to, name, arrivalDate, needsTransport } = params;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:'Source Sans Pro',Helvetica,Arial,sans-serif;background:#f5f5f5;color:#333;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.1);">

        <tr>
          <td style="background:linear-gradient(135deg,#CE0F3D,#a80c31);padding:36px 32px;text-align:center;">
            <p style="color:rgba(255,255,255,0.8);font-size:14px;margin:0 0 8px;">5 Days to Go!</p>
            <h1 style="color:#fff;font-size:28px;margin:0;text-transform:uppercase;letter-spacing:0.06em;">HOLY CONVOCATION 2027</h1>
            <p style="color:rgba(255,255,255,0.9);margin:12px 0 0;font-size:16px;">May 27–31, 2027 &nbsp;·&nbsp; Allen, Texas, USA</p>
          </td>
        </tr>

        <tr>
          <td style="padding:32px;">
            <p style="font-size:18px;margin:0 0 20px;">Dear <strong>${escapeHtml(name)}</strong>,</p>
            <p style="font-size:18px;font-weight:700;color:#CE0F3D;margin:0 0 16px;">HOLY CONVOCATION 2027 begins in just 5 days!</p>
            <p style="margin:0 0 20px;line-height:1.7;">
              We are looking forward to welcoming you to Allen, Texas for five days of worship,
              Bible teaching, prayer, and fellowship.
            </p>

            <div style="background:#f0f9ff;border-left:4px solid #CE0F3D;padding:16px 20px;margin:0 0 24px;border-radius:0 6px 6px 0;">
              <p style="margin:0 0 8px;font-weight:700;">Your arrival: <span style="color:#CE0F3D;">${arrivalDate}</span></p>
              ${needsTransport ? '<p style="margin:0;font-size:14px;color:#555;">🚗 You requested transportation — our team will reach out shortly with pickup details.</p>' : ""}
              <p style="margin:8px 0 0;font-size:14px;">📍 ${EVENT_CONFIG.venue}, ${EVENT_CONFIG.venueAddress}</p>
            </div>

            <p style="margin:0 0 16px;line-height:1.7;font-size:14px;color:#666;">
              Further details about accommodation and the programme will be shared soon.
              If you have any urgent questions, please contact the organiser team
              (contact details to be announced).
            </p>

            <p style="margin:0;line-height:1.7;font-size:14px;color:#666;">
              See you soon!<br>
              <strong>The Zion Prayer House Team</strong>
            </p>
          </td>
        </tr>

        <tr>
          <td style="background:#1a1a2e;padding:20px 32px;text-align:center;">
            <p style="color:#aaa;font-size:12px;margin:0;">
              You are receiving this reminder because you registered for HOLY CONVOCATION 2027<br>and opted in to email updates.<br>
              Zion Prayer House, Dallas &nbsp;·&nbsp; <a href="https://www.zionprayerhouse.org" style="color:#CE0F3D;">zionprayerhouse.org</a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return sendMail({
    to,
    subject: "5 Days to Go — HOLY CONVOCATION 2027 Reminder",
    html,
  });
}

// ─── Waitlist promotion email ─────────────────────────────────────────────────
export async function sendWaitlistPromotionEmail(params: {
  to: string;
  name: string;
}) {
  const html = `<!DOCTYPE html>
<html lang="en">
<body style="font-family:Helvetica,Arial,sans-serif;background:#f5f5f5;padding:32px;">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:8px;padding:32px;">
  <h2 style="color:#166534;">Great news, ${escapeHtml(params.name)}!</h2>
  <p>A spot has opened up at <strong>HOLY CONVOCATION 2027</strong> and you have been moved from the waitlist to <strong>confirmed</strong> status.</p>
  <p>Event: May 27–31, 2027<br>Venue: ${EVENT_CONFIG.venue}, ${EVENT_CONFIG.venueAddress}</p>
  <p>No further action is required. The organiser team will follow up with event details.</p>
  <p style="margin-top:24px;color:#555;">Blessings,<br><strong>Zion Prayer House Team</strong></p>
</div>
</body>
</html>`;

  return sendMail({
    to: params.to,
    subject: "You have been confirmed — HOLY CONVOCATION 2027",
    html,
  });
}
