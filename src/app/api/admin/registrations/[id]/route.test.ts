// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { PATCH } from "./route";

const update = vi.fn();
let result: { data: unknown; error: { code: string } | null };
let previous: { pickup_by: string | null; drop_by: string | null };
const send = vi.fn();

vi.mock("@/lib/brotherAlerts", () => ({
  sendAlert: async (alert: object) => {
    send(alert);
    return { ...alert, sent: true };
  },
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: previous }) }) }),
      update: (payload: unknown) => {
        update(payload);
        return { eq: () => ({ select: () => ({ single: async () => result }) }) };
      },
    }),
  }),
}));

function patch(body: unknown) {
  const req = new NextRequest("http://localhost/api/admin/registrations/abc", {
    method: "PATCH",
    headers: { Authorization: "Bearer test-secret" },
    body: JSON.stringify(body),
  });
  return PATCH(req, { params: Promise.resolve({ id: "abc" }) });
}

describe("admin PATCH \u2014 pickup and drop", () => {
  beforeEach(() => {
    process.env.ADMIN_SECRET = "test-secret";
    update.mockReset();
    send.mockReset();
    previous = { pickup_by: null, drop_by: null };
    result = { data: { id: "abc", status: "confirmed", pickup_by: "Bro. Anil" }, error: null };
  });

  it("saves a pickup volunteer", async () => {
    const res = await patch({ pickup_by: "Bro. Anil" });
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith({ pickup_by: "Bro. Anil" });
  });

  it("clears a drop assignment", async () => {
    await patch({ drop_by: "" });
    expect(update).toHaveBeenCalledWith({ drop_by: null });
  });

  it("emails the Brother who gets the trip", async () => {
    const res = await patch({ pickup_by: "Bro. Anil" });
    expect(send).toHaveBeenCalledExactlyOnceWith({ brother: "Bro. Anil", leg: "pickup", change: "assigned" });
    expect((await res.json()).alerts[0].sent).toBe(true);
  });

  it("also tells the Brother the trip was taken from", async () => {
    previous = { pickup_by: "Bro. Koti", drop_by: null };
    await patch({ pickup_by: "Bro. Anil" });
    expect(send.mock.calls.map((c) => `${c[0].brother} ${c[0].change}`)).toEqual([
      "Bro. Koti removed",
      "Bro. Anil assigned",
    ]);
  });

  it("sends nothing when the same name is saved again", async () => {
    previous = { pickup_by: "Bro. Anil", drop_by: null };
    await patch({ pickup_by: "Bro. Anil" });
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects a name that is not on the list", async () => {
    const res = await patch({ pickup_by: "Someone else" });
    expect(res.status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it("says so when the database columns are missing", async () => {
    result = { data: null, error: { code: "PGRST204" } };
    const res = await patch({ pickup_by: "Bro. Koti" });
    expect(res.status).toBe(409);
  });
});
