// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { promoteFromWaitlist } from "./waitlist";

vi.mock("./email", () => ({ sendWaitlistPromotionEmail: vi.fn() }));
vi.mock("./mailer", () => ({ mailReady: () => true }));

const update = vi.fn();
let taken = 0;
const waiting = [{ id: "a", full_name: "First", email: "a@example.com" }, { id: "b", full_name: "Second", email: "b@example.com" }];

const supabase = {
  from: () => ({
    select: (_columns: string, options?: { head: boolean }) =>
      options?.head
        ? { in: async () => ({ count: taken, error: null }) }
        : { eq: () => ({ order: () => ({ limit: async (n: number) => ({ data: waiting.slice(0, n), error: null }) }) }) },
    update: (payload: { status: string }) => {
      update(payload.status);
      return { eq: () => ({ eq: async () => ({ error: null }) }) };
    },
  }),
} as unknown as SupabaseClient;

describe("waitlist", () => {
  beforeEach(() => {
    delete process.env.REGISTRATION_LIMIT;
    update.mockReset();
  });

  it("confirms the oldest waiting guest when a place is free", async () => {
    taken = 19;
    expect(await promoteFromWaitlist(supabase)).toEqual([{ name: "First", emailed: true }]);
    expect(update).toHaveBeenCalledExactlyOnceWith("confirmed");
  });

  it("does nothing while all 20 places are taken", async () => {
    taken = 20;
    expect(await promoteFromWaitlist(supabase)).toEqual([]);
    expect(update).not.toHaveBeenCalled();
  });
});
