"use client";
import { useState } from "react";
import { downloadCsv } from "@/lib/csv";
import { isComing } from "@/lib/attendance";
import {
  hotelTotals, nightsBetween, roomsToRelease, viewHotelRows, NO_HOTEL,
  type HotelRow, type HotelShow, type HotelSort, type HotelSortKey,
} from "@/lib/hotelTable";
import styles from "./travel.module.css";

/** Suggested in the Hotel column; any other name can be typed. */
const VENUE_HOTEL = "Courtyard by Marriott Allen";

export type HotelChange = Partial<Pick<HotelRow, "hotel" | "rooms" | "roomNumbers">>;

type Props = {
  registrations: HotelRow[];
  ready: boolean;
  error: string;
  onSave: (id: string, change: HotelChange) => Promise<boolean>;
};

type Field = "hotel" | "rooms" | "roomNumbers";

const dayLabel = (iso: string) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : "";

const sum = (rows: HotelRow[], value: (r: HotelRow) => number) => rows.reduce((total, r) => total + value(r), 0);

export default function HotelBoard({ registrations, ready, error, onSave }: Props) {
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<HotelShow>("all");
  const [sort, setSort] = useState<HotelSort>({ key: "checkIn", ascending: true });
  // What is being typed, kept until saved so the dashboard's refresh cannot wipe it.
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const active = registrations.filter((r) => isComing(r.status));
  const allotted = active.filter((r) => r.hotel);
  const waiting = active.filter((r) => !r.hotel);
  const totals = hotelTotals(registrations);
  const toRelease = roomsToRelease(registrations);
  const hotels = [...new Set([VENUE_HOTEL, ...totals.map((t) => t.hotel)])];
  const rows = viewHotelRows(registrations, { search, show, sort });
  const pct = active.length ? Math.round((allotted.length / active.length) * 100) : 0;

  const keyOf = (r: HotelRow, field: Field) => `${r.id}:${field}`;
  const valueOf = (r: HotelRow, field: Field) =>
    drafts[keyOf(r, field)] ?? (field === "rooms" ? String(r.rooms || "") : r[field]);

  async function save(r: HotelRow, field: Field) {
    const key = keyOf(r, field);
    const draft = drafts[key];
    if (draft === undefined) return;

    let change: HotelChange;
    if (field === "rooms") {
      change = { rooms: Math.min(99, Math.max(0, parseInt(draft, 10) || 0)) };
    } else if (field === "roomNumbers") {
      change = { roomNumbers: draft.trim() };
    } else {
      // Use the spelling already in the list, so one hotel is not counted twice.
      const typed = draft.trim();
      const hotel = [...hotels, NO_HOTEL].find((h) => h.toLowerCase() === typed.toLowerCase()) ?? typed;
      change = hotel === NO_HOTEL || hotel === "" ? { hotel, rooms: 0, roomNumbers: "" } : { hotel };
    }

    const unchanged = Object.entries(change).every(([k, v]) => r[k as Field] === v);
    if (unchanged || (await onSave(r.id, change))) {
      setDrafts((all) => {
        if (all[key] !== draft) return all; // typed again while saving
        const rest = { ...all };
        delete rest[key];
        return rest;
      });
    }
  }

  function released(r: HotelRow) {
    if (window.confirm(`Have you told ${r.hotel} that ${r.name} is not coming? This removes the line.`)) {
      onSave(r.id, { hotel: "", rooms: 0, roomNumbers: "" });
    }
  }

  function cell(r: HotelRow, field: Field, label: string, extra: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
      <input
        aria-label={`${label} for ${r.name}`}
        value={valueOf(r, field)}
        disabled={!ready || (field !== "hotel" && r.hotel === NO_HOTEL)}
        onChange={(e) => setDrafts((all) => ({ ...all, [keyOf(r, field)]: e.target.value }))}
        // As in Excel: leaving the cell (or Enter) saves it.
        onBlur={() => save(r, field)}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        {...extra}
      />
    );
  }

  function heading(label: string, key: HotelSortKey, className?: string) {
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

  function download() {
    downloadCsv(`hc2027-hotels-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Name", "Phone", "City", "State", "People", "Kids under 15", "Check-in", "Check-out", "Nights",
        "Hotel", "Rooms", "Room numbers"],
      ...rows.map((r) => [
        r.name, r.phone, r.city, r.state, r.pax, r.kids.length, r.arrivalIso, r.departureIso,
        nightsBetween(r.arrivalIso, r.departureIso), r.hotel, r.rooms || "", r.roomNumbers,
      ]),
    ]);
  }

  return (
    <div className={styles.board}>
      <div className={styles.hero}>
        <div>
          <h2 className={styles.title}>Hotels</h2>
          <p className={styles.subtitle}>One row per guest. Choose the hotel, then add rooms and room numbers.</p>
        </div>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Guests allotted</span>
            <span className={styles.statValue}>
              {allotted.length}
              <small> of {active.length}</small>
            </span>
            <span className={styles.bar}><span style={{ width: `${pct}%` }} /></span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Rooms booked</span>
            <span className={styles.statValue}>{sum(allotted, (r) => r.rooms)}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>People still waiting</span>
            <span className={styles.statValue}>{sum(waiting, (r) => r.pax)}</span>
          </div>
        </div>
      </div>

      {!ready && (
        <div role="alert" className={`${styles.notice} ${styles.warning}`}>
          Hotels can&apos;t be saved yet. Run <strong>supabase/migrations/008_hotel_allotment.sql</strong> in the
          Supabase SQL Editor, then refresh.
        </div>
      )}
      {error && <div role="alert" className={`${styles.notice} ${styles.danger}`}>{error}</div>}

      {toRelease.length > 0 && (
        <section className={styles.release}>
          <h3>Rooms to release ({toRelease.length})</h3>
          <p>These guests cancelled. Tell the hotel, then press Released.</p>
          <ul>
            {toRelease.map((r) => (
              <li key={r.id}>
                <span>
                  <b>{r.name}</b>
                  {[
                    r.hotel,
                    r.rooms > 0 && `${r.rooms} ${r.rooms === 1 ? "room" : "rooms"}`,
                    r.roomNumbers && `no. ${r.roomNumbers}`,
                    `${dayLabel(r.arrivalIso)} to ${dayLabel(r.departureIso)}`,
                    r.phone,
                  ].filter(Boolean).map((part) => ` \u00b7 ${part}`).join("")}
                </span>
                <button type="button" disabled={!ready} onClick={() => released(r)}>Released</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.toolbar}>
        <input
          type="search"
          className={styles.search}
          aria-label="Search guests"
          placeholder="🔍 Search name, hotel or room"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="all">All guests</option>
          <option value="open">Still needs a hotel</option>
          <option value={NO_HOTEL}>{NO_HOTEL}</option>
          <optgroup label="One hotel's guests">
            {hotels.map((name) => <option key={name} value={name}>{name}</option>)}
          </optgroup>
        </select>
        <button type="button" className={styles.download} disabled={rows.length === 0} onClick={download}>
          📥 Download for Excel
        </button>
      </div>

      <datalist id="hc-hotels">
        {[...hotels, NO_HOTEL].map((name) => <option key={name} value={name} />)}
      </datalist>

      <p className={styles.swipe}>Swipe the table sideways to see more columns →</p>
      <div className={styles.sheet}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.num}>#</th>
              {heading("Name", "name", styles.nameCol)}
              <th>Phone</th>
              {heading("People", "pax")}
              {heading("Check-in", "checkIn")}
              {heading("Check-out", "checkOut")}
              <th>Nights</th>
              {heading("Hotel", "hotel", styles.hotelCol)}
              <th className={styles.roomsCol}>Rooms</th>
              <th className={styles.groupCol}>Room numbers</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td className={styles.num}>{i + 1}</td>
                <th scope="row" className={styles.nameCol}>
                  {r.name}
                  <small>{[r.city, r.state].filter(Boolean).join(", ")}</small>
                </th>
                <td><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a></td>
                <td className={styles.center} title={r.kids.join(", ") || undefined}>
                  {r.pax}
                  {r.kids.length > 0 && <small>{r.kids.length} {r.kids.length === 1 ? "kid" : "kids"}</small>}
                </td>
                <td>{dayLabel(r.arrivalIso)}</td>
                <td>{dayLabel(r.departureIso)}</td>
                <td className={styles.center}>{nightsBetween(r.arrivalIso, r.departureIso)}</td>
                <td className={r.hotel ? styles.assigned : styles.open}>
                  {cell(r, "hotel", "Hotel", { type: "text", list: "hc-hotels", placeholder: "Choose or type…", maxLength: 120 })}
                </td>
                <td>{cell(r, "rooms", "Rooms", { type: "number", min: 0, max: 99 })}</td>
                <td>{cell(r, "roomNumbers", "Room numbers", { type: "text", maxLength: 120 })}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={10} className={styles.empty}>No guests match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className={styles.count}>
        {rows.length} {rows.length === 1 ? "registration" : "registrations"} · {sum(rows, (r) => r.pax)} people.
        Changes save when you leave a box.
      </p>

      {totals.length > 0 && (
        <>
          <h3 className={styles.sectionTitle}>Rooms per hotel</h3>
          <div className={styles.brothers}>
            {totals.map((t) => (
              <button
                key={t.hotel}
                type="button"
                aria-pressed={show === t.hotel}
                onClick={() => setShow(show === t.hotel ? "all" : t.hotel)}
              >
                {t.hotel} <b>{t.rooms} {t.rooms === 1 ? "room" : "rooms"} · {t.people} {t.people === 1 ? "person" : "people"}</b>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
