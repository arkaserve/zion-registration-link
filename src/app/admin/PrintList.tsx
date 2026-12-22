// What the admin gets on paper: the registered list only, never the dashboard.
// Hidden on screen; shown for printing (the Print button or Ctrl+P).
import { EVENT_CONFIG } from "@/types/registration";

type PrintRow = {
  id: string; name: string; phone: string; city: string; state: string; type: string; pax: number;
  status: string; arrival: string; arrivalTime: string; departure: string;
  needsTransport: boolean; pickupBy: string; dropBy: string;
};

const CSS = `
.print-only { display: none; }
@media print {
  @page { size: landscape; margin: 12mm; }
  .screen-only, nextjs-portal { display: none !important; }
  .print-only { display: block; color: #000; background: #fff; }
  .print-only h1 { margin: 0; font-size: 18px; }
  .print-only p { margin: 3px 0 0; font-size: 12px; }
  .print-only table { width: 100%; margin-top: 12px; border-collapse: collapse; font-size: 11px; }
  .print-only th, .print-only td { border: 1px solid #777; padding: 5px 6px; text-align: left; vertical-align: top; }
  .print-only th { background: #eee; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .print-only tr { break-inside: avoid; }
}
`;

export default function PrintList({ registrations }: { registrations: PrintRow[] }) {
  const rows = registrations
    .filter((r) => r.status !== "cancelled")
    .sort((a, b) => a.name.localeCompare(b.name));
  const people = rows.reduce((sum, r) => sum + r.pax, 0);
  const transport = rows.filter((r) => r.needsTransport).length;

  return (
    <div className="print-only">
      <style>{CSS}</style>
      <h1>Holy Convocation 2027: Registered List</h1>
      <p>
        {EVENT_CONFIG.organizer} · {EVENT_CONFIG.dates} · Courtyard by Marriott Allen
      </p>
      <p>
        <strong>{rows.length}</strong> registrations · <strong>{people}</strong> people ·{" "}
        <strong>{transport}</strong> need transport · Printed {new Date().toLocaleDateString()}
      </p>
      <table>
        <thead>
          <tr>
            {["#", "Name", "Phone", "City / State", "Type", "People", "Arrival", "Departure", "Transport", "Pickup by", "Drop by"].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td>{i + 1}</td>
              <td>{r.name}{r.status === "waitlisted" && " (waitlisted)"}</td>
              <td>{r.phone}</td>
              <td>{[r.city, r.state].filter(Boolean).join(", ")}</td>
              <td>{r.type}</td>
              <td>{r.pax}</td>
              <td>{[r.arrival, r.arrivalTime].filter(Boolean).join(", ")}</td>
              <td>{r.departure}</td>
              <td>{r.needsTransport ? "Yes" : "No"}</td>
              <td>{r.pickupBy}</td>
              <td>{r.dropBy}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={11}>No registrations yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
