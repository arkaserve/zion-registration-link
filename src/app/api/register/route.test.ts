// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

let existing = 0;
let missingColumn = "";
const insert = vi.fn();

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({ neq: async () => ({ count: existing, error: null }) }),
      insert: (row: unknown) => {
        insert(row);
        const error = missingColumn && missingColumn in (row as object)
          ? { code: "PGRST204", message: `Could not find the '${missingColumn}' column` }
          : null;
        return { select: () => ({ single: async () => ({ data: error ? null : { id: "1", cancel_token: "t" }, error }) }) };
      },
    }),
  }),
}));

const FORM = {
  full_name: "Test Person", email: "test@example.com", phone: "+1 555 000 0000",
  city: "Allen", state_province: "TX", postal_code: "75002",
  arrival_date: "2027-05-27", departure_date: "2027-05-31",
  registration_type: "single", attendee_count: 1, needs_transport: false,
};

// The route allows 5 requests a minute from one address, so each gets its own.
let visitor = 0;

async function register(changes: Record<string, unknown> = {}) {
  const res = await POST(new NextRequest("http://localhost/api/register", { method: "POST", headers: { "x-real-ip": `10.0.0.${++visitor}` }, body: JSON.stringify({ ...FORM, ...changes }) }));
  return { status: res.status, body: await res.json() };
}

describe("registration limit", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test";
    delete process.env.RESEND_API_KEY;
    delete process.env.LARK_WEBHOOK_URL;
    delete process.env.REGISTRATION_LIMIT;
    delete process.env.MAX_REGISTRATIONS;
    insert.mockReset();
    missingColumn = "";
  });

  it("confirms up to 20 until a number is confirmed, then waitlists", async () => {
    process.env.MAX_REGISTRATIONS = "300"; // the old setting no longer applies
    existing = 19;
    expect((await register()).body).toMatchObject({ status: "confirmed", capacity: { max: 20 } });
    existing = 20;
    expect((await register()).body.status).toBe("waitlisted");
  });

  it("saves the two-letter state code", async () => {
    existing = 0;
    await register({ state_province: "Texas" });
    expect(insert.mock.calls[0][0].state_province).toBe("TX");
  });

  it("saves ride details and children", async () => {
    await register({
      registration_type: "family", attendee_count: 3, kid_names: [" Asha "], kid_ages: ["6"], kid_genders: ["Girl"],
      needs_transport: true,
      arrival_time: "10:00", departure_time: "14:00", arrival_airport: "DFW (Dallas/Fort Worth)",
      arrival_flight: "United 123", bags: 4, car_seats: 1,
    });
    expect(insert.mock.calls[0][0]).toMatchObject({
      address_line1: "", kid_names: ["Asha"], kid_ages: [6], kid_genders: ["Girl"], departure_time: "14:00", arrival_flight: "United 123",
      departure_airport: "DFW (Dallas/Fort Worth)", bags: 4, car_seats: 1,
    });
  });

  it("still registers, keeping the details, before the new columns exist", async () => {
    missingColumn = "bags";
    const { status } = await register({
      registration_type: "family", attendee_count: 2, kid_names: ["Asha"], kid_ages: ["6"], kid_genders: ["Girl"],
    });
    expect(status).toBe(201);
    const saved = insert.mock.calls.at(-1)![0];
    expect(saved).not.toHaveProperty("kid_names");
    expect(saved.comments).toContain("kid names: Asha");
  });

  it("keeps ride and name columns when only age and gender are not there yet", async () => {
    missingColumn = "kid_ages";
    const { status } = await register({
      registration_type: "family", attendee_count: 2, kid_names: ["Asha"], kid_ages: ["6"], kid_genders: ["Girl"],
    });
    expect(status).toBe(201);
    const saved = insert.mock.calls.at(-1)![0];
    expect(saved.kid_names).toEqual(["Asha"]);
    expect(saved).not.toHaveProperty("kid_ages");
    expect(saved.comments).toContain("kid ages: 6; kid genders: Girl");
  });

  it("waitlists past a limit once one is set", async () => {
    existing = 10;
    process.env.REGISTRATION_LIMIT = "10";
    const { body } = await register();
    expect(body.status).toBe("waitlisted");
  });
});
