import { describe, it, expect } from "vitest";
import { buildDailyAttendance } from "./reportUtils";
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

describe("buildDailyAttendance", () => {
  it("covers May 27 to 31", () => {
    const days = buildDailyAttendance([]);
    expect(days.map((d) => d.date)).toEqual(["2027-05-27", "2027-05-28", "2027-05-29", "2027-05-30", "2027-05-31"]);
    expect(days.every((d) => d.adults === 0 && d.kids === 0)).toBe(true);
  });

  it("counts a person on the day they leave", () => {
    const days = buildDailyAttendance([makeRow({ arrival_date: "2027-05-30", departure_date: "2027-05-31" })]);
    expect(days.map((d) => d.adults)).toEqual([0, 0, 0, 2, 2]);
  });

  it("separates children from adults", () => {
    const [first] = buildDailyAttendance([
      makeRow({ attendee_count: 4, kid_names: ["Asha", "Ben"] }),
      makeRow({ id: "2", attendee_count: 1 }),
    ]);
    expect(first).toMatchObject({ adults: 3, kids: 2 });
  });
});
