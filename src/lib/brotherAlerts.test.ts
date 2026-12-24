// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { alertMessage, brotherEmail, sendAlert, type Trip } from "./brotherAlerts";
import { alertNote } from "./alertNote";

const sendMail = vi.fn();
const createTransport = vi.fn((_options: unknown) => ({ sendMail }));
vi.mock("nodemailer", () => ({ default: { createTransport: (o: unknown) => createTransport(o) } }));

const trip: Trip = {
  guest: "Ramesh", phone: "555 0100", city: "Plano, Texas", people: 3,
  date: "2027-05-27", time: "22:33", pickupAt: "DFW Terminal D",
};
const alert = { brother: "Bro. Koti", leg: "pickup", change: "assigned" } as const;

describe("Brother alerts", () => {
  beforeEach(() => {
    sendMail.mockReset();
    createTransport.mockClear();
    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_USER = "church@example.com";
    process.env.SMTP_PASSWORD = "abcd efgh";
    process.env.BROTHER_EMAILS = "Bro. Anil=anil@example.com, Koti = koti@example.com";
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_FROM;
    delete process.env.RESEND_API_KEY;
  });

  it("finds an address with or without Bro.", () => {
    expect(brotherEmail("Bro. Koti")).toBe("koti@example.com");
    expect(brotherEmail("Bro. Elias")).toBeNull();
  });

  it("writes who, when and where", () => {
    const { subject, text } = alertMessage(alert, trip);
    expect(subject).toBe("HC 2027: pick up Ramesh, Thu, May 27 at 10:33 PM");
    expect(text).toContain("Phone: 555 0100");
    expect(text).toContain("Pick up at: DFW Terminal D");
    expect(alertMessage({ ...alert, leg: "drop" }, trip).text).not.toContain("Pick up at");
  });

  it("says when the guest has cancelled", () => {
    const { subject, text } = alertMessage({ ...alert, change: "cancelled" }, trip);
    expect(subject).toBe("HC 2027: Ramesh has cancelled");
    expect(text).toContain("there is no pickup to do");
  });

  it("sends through the SMTP server", async () => {
    expect((await sendAlert(alert, trip)).sent).toBe(true);
    expect(createTransport.mock.calls[0][0]).toMatchObject({ port: 465, secure: true, auth: { pass: "abcdefgh" } });
    expect(sendMail.mock.calls[0][0]).toMatchObject({
      from: "church@example.com", to: "koti@example.com", replyTo: "hc2027@zionprayerhouse.org",
    });
  });

  it("reports why nothing went, without failing", async () => {
    sendMail.mockRejectedValueOnce(new Error("bad password"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect((await sendAlert(alert, trip)).reason).toBe("failed");
    expect((await sendAlert({ ...alert, brother: "Bro. Elias" }, trip)).reason).toBe("no-address");
    delete process.env.SMTP_HOST;
    const result = await sendAlert(alert, trip);
    expect(result.reason).toBe("not-set-up");
    expect(alertNote([result])?.text).toContain("not set up yet");
  });
});
