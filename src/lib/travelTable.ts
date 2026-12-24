/** Which rows the transportation sheet shows, and in what order. */

import { isComing } from "./attendance";

export type TravelRow = {
  id: string; name: string; phone: string; city: string; state: string; pax: number; status: string;
  needsTransport: boolean; pickupDetails: string; travelGroup: string;
  arrivalIso: string; arrivalTime: string; departureIso: string; departureTime: string;
  arrivalAirport: string; arrivalFlight: string; departureAirport: string; departureFlight: string;
  bags: number; carSeats: number; kids: string[];
  pickupBy: string; dropBy: string;
};

export type SortKey = "name" | "city" | "pax" | "arrival" | "departure" | "pickupBy" | "dropBy";
export type Sort = { key: SortKey; ascending: boolean };

/** "rides" = everyone, "noPickup" / "noDrop" = still to be assigned, otherwise a Brother's name. */
export type Show = "rides" | "noPickup" | "noDrop" | (string & {});

export type View = { search: string; show: Show; includeAll: boolean; sort: Sort };

const valueOf: Record<SortKey, (r: TravelRow) => string | number> = {
  name: (r) => r.name,
  city: (r) => r.city,
  pax: (r) => r.pax,
  arrival: (r) => (r.arrivalIso ? `${r.arrivalIso} ${r.arrivalTime || "99:99"}` : ""),
  departure: (r) => (r.departureIso ? `${r.departureIso} ${r.departureTime || "99:99"}` : ""),
  pickupBy: (r) => r.pickupBy,
  dropBy: (r) => r.dropBy,
};

function compare(a: TravelRow, b: TravelRow, { key, ascending }: Sort): number {
  const x = valueOf[key](a);
  const y = valueOf[key](b);
  // As in Excel, empty cells stay at the bottom whichever way the column is sorted.
  if (x === "" || y === "") return x === y ? 0 : x === "" ? 1 : -1;
  const order =
    typeof x === "number" && typeof y === "number"
      ? x - y
      : String(x).localeCompare(String(y), undefined, { sensitivity: "base" });
  return ascending ? order : -order;
}

export function viewRows<T extends TravelRow>(rows: T[], { search, show, includeAll, sort }: View): T[] {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows
    .filter((r) => isComing(r.status))
    .filter((r) => includeAll || r.needsTransport || r.pickupBy || r.dropBy)
    .filter((r) => {
      if (show === "rides") return true;
      if (show === "noPickup") return !r.pickupBy;
      if (show === "noDrop") return !r.dropBy;
      return r.pickupBy === show || r.dropBy === show;
    })
    .filter((r) => {
      const text = [
        r.name, r.phone, r.city, r.state, r.travelGroup, r.pickupDetails,
        r.arrivalAirport, r.arrivalFlight, r.departureFlight, ...(r.kids ?? []),
      ].join(" ").toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => compare(a, b, sort) || a.name.localeCompare(b.name));
}
