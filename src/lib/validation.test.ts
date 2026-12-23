import { describe, it, expect } from "vitest";
import { validateRegistration } from "./validation";
import { EVENT_CONFIG } from "@/types/registration";

const VALID_BASE = {
  full_name: "Priya Sharma",
  email: "priya@example.com",
  phone: "+1 555 123 4567",
  address_line1: "123 Main St",
  city: "Irving",
  state_province: "TX",
  postal_code: "75038",
  country: "USA",
  arrival_date: "2027-05-27",
  departure_date: "2027-05-31",
  registration_type: "family" as const,
  attendee_count: 2,
  needs_transport: false,
  pickup_details: "",
};

describe("validateRegistration — required fields", () => {
  it("returns no errors for a fully valid submission", () => {
    expect(validateRegistration(VALID_BASE)).toEqual({});
  });

  it("requires full_name", () => {
    const e = validateRegistration({ ...VALID_BASE, full_name: "" });
    expect(e.full_name).toBeTruthy();
  });

  it("requires email", () => {
    const e = validateRegistration({ ...VALID_BASE, email: "" });
    expect(e.email).toBeTruthy();
  });

  it("requires phone", () => {
    const e = validateRegistration({ ...VALID_BASE, phone: "" });
    expect(e.phone).toBeTruthy();
  });

  it("requires address_line1", () => {
    const e = validateRegistration({ ...VALID_BASE, address_line1: "" });
    expect(e.address_line1).toBeTruthy();
  });

  it("requires city", () => {
    const e = validateRegistration({ ...VALID_BASE, city: "" });
    expect(e.city).toBeTruthy();
  });

  it("requires state_province", () => {
    const e = validateRegistration({ ...VALID_BASE, state_province: "" });
    expect(e.state_province).toBeTruthy();
  });

  it("requires postal_code", () => {
    const e = validateRegistration({ ...VALID_BASE, postal_code: "" });
    expect(e.postal_code).toBeTruthy();
  });
});

describe("validateRegistration — registration type", () => {
  it("requires a type", () => {
    expect(validateRegistration({ ...VALID_BASE, registration_type: "" }).registration_type).toBeTruthy();
  });

  it("limits a single registration to 1 person", () => {
    expect(validateRegistration({ ...VALID_BASE, registration_type: "single" }).attendee_count).toBeTruthy();
    expect(validateRegistration({ ...VALID_BASE, registration_type: "single", attendee_count: 1 })).toEqual({});
  });

  it("needs at least 2 people for a family", () => {
    expect(validateRegistration({ ...VALID_BASE, attendee_count: 1 }).attendee_count).toBeTruthy();
    expect(validateRegistration(VALID_BASE)).toEqual({});
  });
});

describe("validateRegistration — email format", () => {
  it("rejects malformed email", () => {
    const e = validateRegistration({ ...VALID_BASE, email: "notanemail" });
    expect(e.email).toBeTruthy();
  });

  it("accepts valid email", () => {
    const e = validateRegistration({ ...VALID_BASE, email: "user@example.org" });
    expect(e.email).toBeUndefined();
  });
});

describe("validateRegistration — phone format", () => {
  it("accepts +1 country-code format", () => {
    expect(validateRegistration({ ...VALID_BASE, phone: "+1 (555) 123-4567" }).phone).toBeUndefined();
  });

  it("accepts international format without +", () => {
    expect(validateRegistration({ ...VALID_BASE, phone: "91 98765 43210" }).phone).toBeUndefined();
  });

  it("rejects too-short phone", () => {
    expect(validateRegistration({ ...VALID_BASE, phone: "123" }).phone).toBeTruthy();
  });
});

describe("validateRegistration — dates", () => {
  it("accepts arrival on event start date", () => {
    const e = validateRegistration({ ...VALID_BASE, arrival_date: EVENT_CONFIG.eventStart });
    expect(e.arrival_date).toBeUndefined();
  });

  it("rejects arrival the day before the event (May 26)", () => {
    const e = validateRegistration({ ...VALID_BASE, arrival_date: "2027-05-26" });
    expect(e.arrival_date).toBeTruthy();
  });

  it("rejects arrival after the last day (June 1)", () => {
    const e = validateRegistration({ ...VALID_BASE, arrival_date: "2027-06-01", departure_date: "2027-06-01" });
    expect(e.arrival_date).toBeTruthy();
    expect(e.departure_date).toBeUndefined();
  });

  it("accepts departure one day late (June 1)", () => {
    const e = validateRegistration({
      ...VALID_BASE,
      departure_date: EVENT_CONFIG.latestDeparture,
    });
    expect(e.departure_date).toBeUndefined();
  });

  it("rejects arrival before allowed window", () => {
    const e = validateRegistration({ ...VALID_BASE, arrival_date: "2027-05-25" });
    expect(e.arrival_date).toBeTruthy();
  });

  it("rejects departure after allowed window", () => {
    const e = validateRegistration({ ...VALID_BASE, departure_date: "2027-06-02" });
    expect(e.departure_date).toBeTruthy();
  });

  it("rejects departure before arrival", () => {
    const e = validateRegistration({
      ...VALID_BASE,
      arrival_date: "2027-05-29",
      departure_date: "2027-05-28",
    });
    expect(e.departure_date).toBeTruthy();
  });

  it("requires arrival_date", () => {
    const e = validateRegistration({ ...VALID_BASE, arrival_date: "" });
    expect(e.arrival_date).toBeTruthy();
  });

  it("requires departure_date", () => {
    const e = validateRegistration({ ...VALID_BASE, departure_date: "" });
    expect(e.departure_date).toBeTruthy();
  });
});

describe("validateRegistration — attendee count", () => {
  it("accepts count of 1", () => {
    expect(validateRegistration({ ...VALID_BASE, registration_type: "single", attendee_count: 1 }).attendee_count).toBeUndefined();
  });

  it("rejects count of 0", () => {
    expect(validateRegistration({ ...VALID_BASE, attendee_count: 0 }).attendee_count).toBeTruthy();
  });

  it("rejects negative count", () => {
    expect(validateRegistration({ ...VALID_BASE, attendee_count: -1 }).attendee_count).toBeTruthy();
  });
});

describe("validateRegistration — transportation conditional", () => {
  it("requires pickup_details when needs_transport is true", () => {
    const e = validateRegistration({
      ...VALID_BASE,
      needs_transport: true,
      pickup_details: "",
    });
    expect(e.pickup_details).toBeTruthy();
  });

  it("does NOT require pickup_details when needs_transport is false", () => {
    const e = validateRegistration({
      ...VALID_BASE,
      needs_transport: false,
      pickup_details: "",
    });
    expect(e.pickup_details).toBeUndefined();
  });

  it("clears pickup error when details are provided", () => {
    const e = validateRegistration({
      ...VALID_BASE,
      needs_transport: true,
      pickup_details: "DFW Terminal D, May 26 at 2 pm",
    });
    expect(e.pickup_details).toBeUndefined();
  });
});
