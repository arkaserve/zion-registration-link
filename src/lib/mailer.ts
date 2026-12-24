/**
 * Every email goes out as the event's own address. It is sent through Resend
 * (RESEND_API_KEY), or through a mail server when SMTP_HOST, SMTP_USER and
 * SMTP_PASSWORD are all set. Server only.
 */
import nodemailer from "nodemailer";
import { Resend } from "resend";

export const MAILBOX = "hc2027@zionprayerhouse.org";
const SENDER = `Holy Convocation 2027 <${MAILBOX}>`;

export type Mail = { to: string; subject: string } & ({ text: string } | { html: string });

function smtpSettings() {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: password } = process.env;
  return host && user && password ? { host, user, password } : null;
}

export const mailReady = () => Boolean(smtpSettings() || process.env.RESEND_API_KEY);

/** Throws when the mail could not be handed over. */
export async function sendMail(mail: Mail): Promise<void> {
  const replyTo = process.env.MAIL_REPLY_TO || MAILBOX;
  const smtp = smtpSettings();

  if (!smtp) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL || SENDER;
    // Resend reports problems in the result instead of throwing.
    const { error } = await resend.emails.send({ ...mail, from, replyTo });
    if (error) throw new Error(error.message);
    return;
  }

  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    // Google shows app passwords in groups of four; the spaces are not part of it.
    auth: { user: smtp.user, pass: smtp.host.includes("gmail") ? smtp.password.replace(/\s/g, "") : smtp.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ ...mail, from: process.env.SMTP_FROM || smtp.user, replyTo });
}
