// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { PATCH } from "./route";

const update = vi.fn();
let result: { data: unknown; error: { code: string } | null };

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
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
