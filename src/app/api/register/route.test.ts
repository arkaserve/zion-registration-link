// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

let existing = 0;
const insert = vi.fn();

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({ neq: async () => ({ count: existing, error: null }) }),
      insert: (row: unknown) => {
        insert(row);
        return { select: () => ({ single: async () => ({ data: { id: "1", cancel_token: "t" }, error: null }) }) };
      },
    }),
  }),
}));

const FORM = {
  full_name: "Test Person", email: "test@example.com", phone: "+1 555 000 0000",
  address_line1: "1 Main St", city: "Allen", state_province: "TX", postal_code: "75002",
  arrival_date: "2027-05-27", departure_date: "2027-05-31",
  registration_type: "single", attendee_count: 1, needs_transport: false,
};

async function register(changes: Record<string, unknown> = {}) {
  const res = await POST(new NextRequest("http://localhost/api/register", { method: "POST", body: JSON.stringify({ ...FORM, ...changes }) }));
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
  });

  it("confirms everyone when no limit is set, even past 300", async () => {
    existing = 5000;
    process.env.MAX_REGISTRATIONS = "300"; // the old setting no longer applies
    const { status, body } = await register();
    expect(status).toBe(201);
    expect(body.status).toBe("confirmed");
    expect(body.capacity.max).toBeNull();
  });

  it("saves the two-letter state code", async () => {
    existing = 0;
    await register({ state_province: "Texas" });
    expect(insert.mock.calls[0][0].state_province).toBe("TX");
  });

  it("waitlists past a limit once one is set", async () => {
    existing = 10;
    process.env.REGISTRATION_LIMIT = "10";
    const { body } = await register();
    expect(body.status).toBe("waitlisted");
  });
});
