import { RegistrationRow } from "@/types/registration";

export interface DayAttendance {
  date: string;   // ISO YYYY-MM-DD
  adults: number;
  kids: number;   // under 15
}

const EVENT_DAYS = ["2027-05-27", "2027-05-28", "2027-05-29", "2027-05-30", "2027-05-31"];

/**
 * Who is at the event on each day, from the day they arrive to the day they
 * leave (both included: the last meeting ends at noon on May 31).
 */
export function buildDailyAttendance(rows: RegistrationRow[]): DayAttendance[] {
  return EVENT_DAYS.map((date) => {
    const present = rows.filter((r) => r.arrival_date <= date && r.departure_date >= date);
    const kids = present.reduce((sum, r) => sum + (r.kid_names?.length ?? 0), 0);
    const everyone = present.reduce((sum, r) => sum + r.attendee_count, 0);
    return { date, adults: everyone - kids, kids };
  });
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
}
