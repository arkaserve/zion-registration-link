/** Turns a registration row into what a Brother is told about its pickup or drop. Server only. */
import { sendAlert, type Alert, type AlertResult, type Trip } from "./brotherAlerts";
import { stateName } from "./states";

export type TripRow = {
  full_name: string; phone: string; city?: string | null; state_province?: string | null; attendee_count: number;
  arrival_date?: string | null; arrival_time?: string | null; arrival_airport?: string | null; arrival_flight?: string | null;
  departure_date?: string | null; departure_time?: string | null; departure_airport?: string | null; departure_flight?: string | null;
  pickup_details?: string | null; bags?: number | null; car_seats?: number | null; kid_names?: string[] | null;
  pickup_by?: string | null; drop_by?: string | null;
};

export function tripFor(row: TripRow, leg: Alert["leg"]): Trip {
  const pickup = leg === "pickup";
  return {
    guest: row.full_name,
    phone: row.phone,
    city: [row.city, stateName(row.state_province ?? "")].filter(Boolean).join(", "),
    people: row.attendee_count,
    date: (pickup ? row.arrival_date : row.departure_date) ?? "",
    time: ((pickup ? row.arrival_time : row.departure_time) ?? "").slice(0, 5),
    pickupAt: (pickup ? [row.arrival_airport, row.pickup_details] : [row.departure_airport]).filter(Boolean).join(", "),
    flight: (pickup ? row.arrival_flight : row.departure_flight) ?? "",
    bags: row.bags ?? 0,
    carSeats: row.car_seats ?? 0,
    kids: row.kid_names?.length ?? 0,
  };
}

/** Emails whoever was due to collect or drop off a guest who has cancelled. */
export function tellBrothersOfCancellation(row: TripRow): Promise<AlertResult[]> {
  const legs = [["pickup", row.pickup_by], ["drop", row.drop_by]] as const;
  return Promise.all(
    legs.flatMap(([leg, brother]) =>
      brother ? [sendAlert({ brother, leg, change: "cancelled" }, tripFor(row, leg))] : [],
    ),
  );
}
