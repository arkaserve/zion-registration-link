import { describe, it, expect } from "vitest";
import { buildNightSummary } from "./reportUtils";
import { RegistrationRow } from "@/types/registration";

function makeRow(overrides: Partial<RegistrationRow>): RegistrationRow {
  return {
    id: "1",
    created_at: "2027-01-01T00:00:00Z",
    full_name: "Test User",
    email: "test@example.com",
    phone: "+1 555 000 0000",
    address_line1: "1 Main St",
    address_line2: "",
    city: "Irving",
    state_province: "TX",
    postal_code: "75038",
    country: "USA",
    arrival_date: "2027-05-27",
    departure_date: "2027-05-31",
    registration_type: "family",
    attendee_count: 2,
    needs_transport: false,
    pickup_details: "",
    accessibility_needs: "",
    dietary_needs: "",
    other_needs: "",
    comments: "",
    consent_email: false,
    consent_sms: false,
    status: "pending",
    ...overrides,
  };
}

describe("buildNightSummary", () => {
  it("returns 5 night rows covering May 27–31", () => {
    const summary = buildNightSummary([]);
    expect(summary).toHaveLength(5);
    expect(summary[0].date).toBe("2027-05-27");
    expect(summary[4].date).toBe("2027-05-31");
  });

  it("counts zero attendees when no registrations", () => {
    const summary = buildNightSummary([]);
    summary.forEach((n) => {
      expect(n.registrations).toBe(0);
      expect(n.attendees).toBe(0);
    });
  });

  it("counts a registration that spans the full event (May 27–31)", () => {
    const row = makeRow({ arrival_date: "2027-05-27", departure_date: "2027-05-31", attendee_count: 3 });
    const summary = buildNightSummary([row]);
    // May 27–30 nights: present (arrived <=date, departure >date)
    expect(summary[0].registrations).toBe(1); // night of May 27
    expect(summary[0].attendees).toBe(3);
    expect(summary[3].registrations).toBe(1); // night of May 30
    // May 31 night: departure is May 31, so not present
    expect(summary[4].registrations).toBe(0);
  });

  it("counts an early arrival (May 26) from the first event night", () => {
    const row = makeRow({ arrival_date: "2027-05-26", departure_date: "2027-05-28", attendee_count: 1 });
    const summary = buildNightSummary([row]);
    expect(summary[0].registrations).toBe(1); // night of May 27
    expect(summary[1].registrations).toBe(0); // night of May 28 — departed
  });

  it("counts a late departure (June 1) on the May 31 night", () => {
    const row = makeRow({ arrival_date: "2027-05-31", departure_date: "2027-06-01", attendee_count: 2 });
    const summary = buildNightSummary([row]);
    expect(summary[4].registrations).toBe(1); // night of May 31
    expect(summary[4].attendees).toBe(2);
  });

  it("sums multiple overlapping registrations correctly", () => {
    const rows = [
      makeRow({ id: "a", arrival_date: "2027-05-27", departure_date: "2027-05-29", attendee_count: 2 }),
      makeRow({ id: "b", arrival_date: "2027-05-28", departure_date: "2027-05-31", attendee_count: 3 }),
    ];
    const summary = buildNightSummary(rows);
    // Night of May 27: only row a → 2 attendees
    expect(summary[0].registrations).toBe(1);
    expect(summary[0].attendees).toBe(2);
    // Night of May 28: both rows → 5 attendees
    expect(summary[1].registrations).toBe(2);
    expect(summary[1].attendees).toBe(5);
    // Night of May 29: only row b → 3 attendees
    expect(summary[2].registrations).toBe(1);
    expect(summary[2].attendees).toBe(3);
  });
});
