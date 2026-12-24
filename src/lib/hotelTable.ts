import { isComing } from "./attendance";
/** Which rows the hotel sheet shows, in what order, and the room totals. */

/** Chosen for guests who make their own arrangements, such as those living nearby. */
export const NO_HOTEL = "No hotel needed";

export type HotelRow = {
  id: string; name: string; phone: string; city: string; state: string; pax: number; status: string;
  kids: string[]; arrivalIso: string; arrivalTime: string; departureIso: string;
  hotel: string; rooms: number; roomNumbers: string;
};

export type HotelSortKey = "name" | "pax" | "checkIn" | "checkOut" | "hotel";
export type HotelSort = { key: HotelSortKey; ascending: boolean };

/** "all" = everyone, "open" = no hotel chosen yet, otherwise a hotel's name. */
export type HotelShow = "all" | "open" | (string & {});

const valueOf: Record<HotelSortKey, (r: HotelRow) => string | number> = {
  name: (r) => r.name,
  pax: (r) => r.pax,
  checkIn: (r) => (r.arrivalIso ? `${r.arrivalIso} ${r.arrivalTime || "99:99"}` : ""),
  checkOut: (r) => r.departureIso,
  hotel: (r) => r.hotel,
};

function compare(a: HotelRow, b: HotelRow, { key, ascending }: HotelSort): number {
  const x = valueOf[key](a);
  const y = valueOf[key](b);
  // As in Excel, empty cells stay at the bottom whichever way the column is sorted.
  if (x === "" || y === "") return x === y ? 0 : x === "" ? 1 : -1;
  const order = typeof x === "number" ? x - (y as number) : x.localeCompare(y as string);
  return ascending ? order : -order;
}

/** Guests who cancelled while a room was still booked for them. */
export function roomsToRelease<T extends HotelRow>(rows: T[]): T[] {
  return rows.filter((r) => r.status === "cancelled" && r.hotel !== "" && r.hotel !== NO_HOTEL);
}

export function viewHotelRows(
  rows: HotelRow[],
  { search, show, sort }: { search: string; show: HotelShow; sort: HotelSort },
): HotelRow[] {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return rows
    .filter((r) => isComing(r.status))
    .filter((r) => (show === "all" ? true : show === "open" ? !r.hotel : r.hotel === show))
    .filter((r) => {
      const text = [r.name, r.phone, r.city, r.state, r.hotel, r.roomNumbers].join(" ").toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => compare(a, b, sort) || a.name.localeCompare(b.name));
}

export function nightsBetween(arrivalIso: string, departureIso: string): number {
  if (!arrivalIso || !departureIso) return 0;
  return Math.max(0, Math.round((Date.parse(departureIso) - Date.parse(arrivalIso)) / 86_400_000));
}

/** One line per hotel in use, busiest first. */
export function hotelTotals(rows: HotelRow[]) {
  const totals = new Map<string, { hotel: string; guests: number; people: number; rooms: number }>();
  for (const r of rows) {
    if (!isComing(r.status) || !r.hotel || r.hotel === NO_HOTEL) continue;
    const t = totals.get(r.hotel) ?? { hotel: r.hotel, guests: 0, people: 0, rooms: 0 };
    t.guests += 1;
    t.people += r.pax;
    t.rooms += r.rooms;
    totals.set(r.hotel, t);
  }
  return [...totals.values()].sort((a, b) => b.people - a.people || a.hotel.localeCompare(b.hotel));
}
