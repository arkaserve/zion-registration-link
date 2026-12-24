"use client";
import { useState } from "react";
import { PICKUP_VOLUNTEERS } from "@/lib/volunteers";
import { downloadCsv } from "@/lib/csv";
import { isComing } from "@/lib/attendance";
import type { AlertNote } from "@/lib/alertNote";
import { viewRows, type Show, type Sort, type SortKey, type TravelRow } from "@/lib/travelTable";
import { EVENT_CONFIG } from "@/types/registration";
import styles from "./travel.module.css";

type Props = {
  registrations: TravelRow[];
  ready: boolean;
  savingId: string | null;
  error: string;
  note: AlertNote | null;
  onNoteClose: () => void;
  groupEdits: Record<string, string>;
  onGroupChange: (id: string, value: string) => void;
  onGroupSave: (id: string) => void;
  onAssign: (id: string, field: "pickupBy" | "dropBy", name: string) => void;
};

function dayLabel(iso: string) {
  if (!iso) return "";
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function timeLabel(time: string) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const outsideEvent = (iso: string) =>
  iso !== "" && (iso < EVENT_CONFIG.earliestArrival || iso > EVENT_CONFIG.latestDeparture);

const peopleIn = (rows: TravelRow[]) => rows.reduce((sum, r) => sum + r.pax, 0);

/** "DFW (Dallas/Fort Worth)" -> "DFW" */
const airportCode = (airport: string) => airport.split(" (")[0];
const counted = (n: number, word: string) => (n ? `${n} ${word}${n === 1 ? "" : "s"}` : "");

export default function TravelBoard(props: Props) {
  const { registrations, ready, savingId, error, note } = props;
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<Show>("rides");
  const [includeAll, setIncludeAll] = useState(false);
  const [sort, setSort] = useState<Sort>({ key: "arrival", ascending: true });

  const active = registrations.filter((r) => isComing(r.status));
  const needRide = active.filter((r) => r.needsTransport);
  const rows = viewRows(registrations, { search, show, includeAll, sort });

  const totals = (["pickupBy", "dropBy"] as const).map((field) => {
    const done = needRide.filter((r) => r[field]).length;
    return { field, done, total: needRide.length, pct: needRide.length ? Math.round((done / needRide.length) * 100) : 0 };
  });

  function heading(label: string, key: SortKey, className?: string) {
    const on = sort.key === key;
    return (
      <th className={className} aria-sort={on ? (sort.ascending ? "ascending" : "descending") : undefined}>
        <button type="button" onClick={() => setSort({ key, ascending: on ? !sort.ascending : true })}>
          {label}
          <span aria-hidden="true">{on ? (sort.ascending ? " ▲" : " ▼") : " ↕"}</span>
        </button>
      </th>
    );
  }

  function brotherCell(r: TravelRow, field: "pickupBy" | "dropBy") {
    const value = r[field];
    return (
      <td className={value ? styles.assigned : r.needsTransport ? styles.open : undefined}>
        <select
          aria-label={`${field === "pickupBy" ? "Pickup" : "Drop"} by, for ${r.name}`}
          value={value}
          disabled={!ready || savingId === r.id}
          onChange={(e) => props.onAssign(r.id, field, e.target.value)}
        >
          <option value="">Choose…</option>
          {PICKUP_VOLUNTEERS.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </td>
    );
  }

  function dateCell(iso: string, time = "", extra = "") {
    const outside = outsideEvent(iso);
    return (
      <td
        className={outside ? styles.outside : undefined}
        title={outside ? "Outside the event dates. Please check." : undefined}
      >
        {outside && "⚠ "}
        {dayLabel(iso)}
        {(time || extra) && <small>{[timeLabel(time), extra].filter(Boolean).join(" \u00b7 ")}</small>}
      </td>
    );
  }

  function download() {
    downloadCsv(`hc2027-transportation-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Name", "Phone", "City", "State", "People", "Kids under 15", "Kids (name, age, gender)", "Bags", "Car seats",
        "Arrival date", "Arrival time", "Arrival airport", "Arrival flight", "Pickup notes", "Pickup by",
        "Departure date", "Departure time", "Departure airport", "Departure flight", "Drop by",
        "Travel group", "Asked for ride"],
      ...rows.map((r) => [
        r.name, r.phone, r.city, r.state, r.pax, r.kids.length, r.kids.join("; "), r.bags, r.carSeats,
        r.arrivalIso, timeLabel(r.arrivalTime), r.arrivalAirport, r.arrivalFlight, r.pickupDetails, r.pickupBy,
        r.departureIso, timeLabel(r.departureTime), r.departureAirport, r.departureFlight, r.dropBy,
        r.travelGroup, r.needsTransport ? "Yes" : "No",
      ]),
    ]);
  }

  return (
    <div className={styles.board}>
      <div className={styles.hero}>
        <div>
          <h2 className={styles.title}>Transportation</h2>
          <p className={styles.subtitle}>One row per guest. Choose who picks up and who drops off.</p>
        </div>
        <div className={styles.stats}>
          {totals.map((t) => (
            <div key={t.field} className={styles.stat}>
              <span className={styles.statLabel}>{t.field === "pickupBy" ? "Pickups assigned" : "Drops assigned"}</span>
              <span className={styles.statValue}>
                {t.done}
                <small> of {t.total}</small>
              </span>
              <span className={styles.bar}><span style={{ width: `${t.pct}%` }} /></span>
            </div>
          ))}
          <div className={styles.stat}>
            <span className={styles.statLabel}>People needing rides</span>
            <span className={styles.statValue}>{peopleIn(needRide)}</span>
          </div>
        </div>
      </div>

      {!ready && (
        <div role="alert" className={`${styles.notice} ${styles.warning}`}>
          Pickup and drop can&apos;t be saved yet. Run <strong>supabase/migrations/005_travel_columns.sql</strong> in the
          Supabase SQL Editor, then refresh.
        </div>
      )}
      {error && <div role="alert" className={`${styles.notice} ${styles.danger}`}>{error}</div>}

      <div className={styles.toolbar}>
        <input
          type="search"
          className={styles.search}
          aria-label="Search guests"
          placeholder="🔍 Search name, phone or city"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="rides">All guests</option>
          <option value="noPickup">Still needs pickup</option>
          <option value="noDrop">Still needs drop</option>
          <optgroup label="One Brother's guests">
            {PICKUP_VOLUNTEERS.map((name) => <option key={name} value={name}>{name}</option>)}
          </optgroup>
        </select>
        <label className={styles.check}>
          <input type="checkbox" checked={includeAll} onChange={(e) => setIncludeAll(e.target.checked)} />
          Include guests who did not ask for a ride
        </label>
        <button type="button" className={styles.download} disabled={rows.length === 0} onClick={download}>
          📥 Download for Excel
        </button>
      </div>

      <p className={styles.swipe}>Swipe the table sideways to see more columns →</p>
      <div className={styles.sheet}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.num}>#</th>
              {heading("Name", "name", styles.nameCol)}
              <th>Phone</th>
              {heading("City", "city")}
              {heading("People", "pax")}
              {heading("Arrives", "arrival")}
              <th>Airport</th>
              {heading("Pickup by", "pickupBy", styles.brotherCol)}
              {heading("Leaves", "departure")}
              {heading("Drop by", "dropBy", styles.brotherCol)}
              <th className={styles.groupCol}>Group</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td className={styles.num}>{i + 1}</td>
                <th scope="row" className={styles.nameCol}>
                  {r.name}
                  {!r.needsTransport && <small>No ride asked</small>}
                </th>
                <td><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a></td>
                <td>{[r.city, r.state].filter(Boolean).join(", ")}</td>
                <td className={styles.center} title={r.kids.join(", ") || undefined}>
                  {r.pax}
                  {[counted(r.kids.length, "kid"), counted(r.bags, "bag"), counted(r.carSeats, "car seat")]
                    .filter(Boolean)
                    .map((line) => <small key={line}>{line}</small>)}
                </td>
                {dateCell(r.arrivalIso, r.arrivalTime, r.arrivalFlight)}
                <td className={styles.place} title={r.pickupDetails || undefined}>
                  {airportCode(r.arrivalAirport)}
                  {r.pickupDetails && <small>{r.pickupDetails}</small>}
                </td>
                {brotherCell(r, "pickupBy")}
                {dateCell(
                  r.departureIso,
                  r.departureTime,
                  [r.departureFlight, r.departureAirport !== r.arrivalAirport && airportCode(r.departureAirport)]
                    .filter(Boolean)
                    .join(" \u00b7 "),
                )}
                {brotherCell(r, "dropBy")}
                <td>
                  <input
                    type="text"
                    aria-label={`Travel group for ${r.name}`}
                    value={props.groupEdits[r.id] ?? r.travelGroup}
                    onChange={(e) => props.onGroupChange(r.id, e.target.value)}
                    // As in Excel: leaving the cell (or Enter) saves it.
                    onBlur={() => {
                      const edit = props.groupEdits[r.id];
                      if (edit !== undefined && edit !== r.travelGroup) props.onGroupSave(r.id);
                    }}
                    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={11} className={styles.empty}>No guests match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className={styles.count}>
        {rows.length} {rows.length === 1 ? "registration" : "registrations"} · {peopleIn(rows)} people.
        Changes save right away, and the Brother is emailed.
      </p>

      {note && (
        <div role="status" className={`${styles.toast} ${note.ok ? styles.success : styles.warning}`}>
          <span>{note.text}</span>
          <button type="button" aria-label="Close message" onClick={props.onNoteClose}>✕</button>
        </div>
      )}

      <h3 className={styles.sectionTitle}>Trips per Brother</h3>
      <div className={styles.brothers}>
        {PICKUP_VOLUNTEERS.map((name) => {
          const trips = active.filter((r) => r.pickupBy === name).length + active.filter((r) => r.dropBy === name).length;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={show === name}
              onClick={() => setShow(show === name ? "rides" : name)}
            >
              {name} <b>{trips}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}
