import { RegistrationRow } from "@/types/registration";

export interface NightSummary {
  date: string;        // ISO YYYY-MM-DD
  label: string;       // "Wed, May 26 → Thu, May 27"
  registrations: number; // groups (registrations) overlapping this night
  attendees: number;   // total person-nights
}

/**
 * Returns a list of nights covered by the event (May 27–31, 2027),
 * plus how many attendees are present on each night.
 *
 * "Night of DATE" means the person arrived on DATE or earlier
 * and departs after DATE (departure_date > DATE).
 */
export function buildNightSummary(rows: RegistrationRow[]): NightSummary[] {
  // Nights: May 27/28, 28/29, 29/30, 30/31, May 31/June 1
  const nights = [
    { date: "2027-05-27", label: "Night of May 27 (Thu→Fri)" },
    { date: "2027-05-28", label: "Night of May 28 (Fri→Sat)" },
    { date: "2027-05-29", label: "Night of May 29 (Sat→Sun)" },
    { date: "2027-05-30", label: "Night of May 30 (Sun→Mon)" },
    { date: "2027-05-31", label: "Night of May 31 (Mon→Tue)" },
  ];

  return nights.map(({ date, label }) => {
    const present = rows.filter(
      (r) => r.arrival_date <= date && r.departure_date > date
    );
    return {
      date,
      label,
      registrations: present.length,
      attendees: present.reduce((sum, r) => sum + r.attendee_count, 0),
    };
  });
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
}
