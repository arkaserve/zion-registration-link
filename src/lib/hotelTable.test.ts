import { describe, it, expect } from "vitest";
import { hotelTotals, nightsBetween, roomsToRelease, viewHotelRows, NO_HOTEL, type HotelRow } from "./hotelTable";

const row = (changes: Partial<HotelRow>): HotelRow => ({
  id: "1", name: "Ramesh", phone: "555 0100", city: "Plano", state: "Texas", pax: 2, status: "confirmed",
  kids: [], arrivalIso: "2027-05-27", arrivalTime: "", departureIso: "2027-05-31",
  hotel: "", rooms: 0, roomNumbers: "", ...changes,
});

const rows = [
  row({ id: "1", name: "Asha", hotel: "Courtyard", rooms: 2, pax: 4 }),
  row({ id: "2", name: "Ben", pax: 1 }),
  row({ id: "3", name: "Chris", hotel: NO_HOTEL }),
  row({ id: "4", name: "Dan", hotel: "Courtyard", rooms: 1, status: "cancelled" }),
];
const sort = { key: "name", ascending: true } as const;
const names = (show: string, search = "") => viewHotelRows(rows, { search, show, sort }).map((r) => r.name);

describe("hotel sheet", () => {
  it("leaves out cancelled guests and filters by hotel", () => {
    expect(names("all")).toEqual(["Asha", "Ben", "Chris"]);
    expect(names("open")).toEqual(["Ben"]);
    expect(names("Courtyard")).toEqual(["Asha"]);
    expect(names("all", "court")).toEqual(["Asha"]);
  });

  it("totals rooms per hotel", () => {
    expect(hotelTotals(rows)).toEqual([{ hotel: "Courtyard", guests: 1, people: 4, rooms: 2 }]);
  });

  it("lists rooms still booked for cancelled guests", () => {
    expect(roomsToRelease(rows).map((r) => r.name)).toEqual(["Dan"]);
  });

  it("counts nights", () => {
    expect(nightsBetween("2027-05-27", "2027-05-31")).toBe(4);
    expect(nightsBetween("2027-05-27", "")).toBe(0);
  });
});
