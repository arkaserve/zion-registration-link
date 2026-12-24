import { describe, it, expect } from "vitest";
import { viewRows, type TravelRow, type View } from "./travelTable";

const row = (changes: Partial<TravelRow>): TravelRow => ({
  id: changes.name ?? "1", name: "Guest", phone: "", city: "", state: "Texas", pax: 1, status: "confirmed",
  needsTransport: true, pickupDetails: "", travelGroup: "", arrivalIso: "2027-05-27", arrivalTime: "",
  departureIso: "2027-05-31", departureTime: "", arrivalAirport: "", arrivalFlight: "", departureAirport: "",
  departureFlight: "", bags: 0, carSeats: 0, kids: [], pickupBy: "", dropBy: "", ...changes,
});

const rows = [
  row({ name: "Late", arrivalTime: "22:00", pax: 2, city: "Plano" }),
  row({ name: "Early", arrivalTime: "07:00", pax: 10, pickupBy: "Bro. Koti", phone: "555 123" }),
  row({ name: "Gone", status: "cancelled" }),
  row({ name: "Own car", needsTransport: false }),
];

const view: View = { search: "", show: "rides", includeAll: false, sort: { key: "arrival", ascending: true } };
const names = (changes: Partial<View> = {}) => viewRows(rows, { ...view, ...changes }).map((r) => r.name);

describe("transportation sheet", () => {
  it("lists guests who need a ride by arrival time, without cancelled ones", () => {
    expect(names()).toEqual(["Early", "Late"]);
    expect(names({ includeAll: true })).toContain("Own car");
    expect(names({ includeAll: true })).not.toContain("Gone");
  });

  it("searches name, phone and city", () => {
    expect(names({ search: "plano" })).toEqual(["Late"]);
    expect(names({ search: "555" })).toEqual(["Early"]);
  });

  it("filters by what is still open, or by one Brother", () => {
    expect(names({ show: "noPickup" })).toEqual(["Late"]);
    expect(names({ show: "Bro. Koti" })).toEqual(["Early"]);
  });

  it("sorts numbers as numbers and keeps empty cells last", () => {
    expect(names({ sort: { key: "pax", ascending: true } })).toEqual(["Late", "Early"]);
    expect(names({ sort: { key: "pickupBy", ascending: true } })).toEqual(["Early", "Late"]);
    expect(names({ sort: { key: "pickupBy", ascending: false } })).toEqual(["Early", "Late"]);
  });
});
