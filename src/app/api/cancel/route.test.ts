// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const send = vi.fn();
let row: Record<string, unknown> | null;

vi.mock("@/lib/waitlist", () => ({ promoteFromWaitlist: async () => [] }));

vi.mock("@/lib/brotherAlerts", () => ({
  sendAlert: async (alert: object) => {
    send(alert);
    return { ...alert, sent: true };
  },
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      update: () => ({
        eq: () => ({
          neq: () => ({ select: () => ({ single: async () => ({ data: row, error: row ? null : { code: "PGRST116" } }) }) }),
        }),
      }),
    }),
  }),
}));

const cancel = () =>
  POST(new NextRequest("http://localhost/api/cancel", { method: "POST", body: JSON.stringify({ token: "0123456789abcdef" }) }));

describe("guest cancellation", () => {
  beforeEach(() => {
    send.mockReset();
    row = { full_name: "Ramesh", email: "r@example.com", phone: "555", attendee_count: 2, pickup_by: "Bro. Anil", drop_by: null };
  });

  it("tells the Brother who had the ride", async () => {
    expect((await cancel()).status).toBe(200);
    expect(send).toHaveBeenCalledExactlyOnceWith({ brother: "Bro. Anil", leg: "pickup", change: "cancelled" });
  });

  it("tells nobody when it was already cancelled", async () => {
    row = null;
    expect((await cancel()).status).toBe(404);
    expect(send).not.toHaveBeenCalled();
  });
});
