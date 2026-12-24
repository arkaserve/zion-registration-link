"use client";
import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import HotelBoard, { type HotelChange } from "./HotelBoard";
import { NO_HOTEL, roomsToRelease } from "@/lib/hotelTable";
import { isComing } from "@/lib/attendance";
import TravelBoard from "./TravelBoard";
import { downloadCsv } from "@/lib/csv";
import { alertNote, type AlertNote } from "@/lib/alertNote";
import dash from "./dashboard.module.css";
import { stateName } from "@/lib/states";
import PrintList from "./PrintList";
import login from "./login.module.css";
import { EVENT_CONFIG } from "@/types/registration";

// ── Types ──────────────────────────────────────────────────────────────────────
type DayItem      = { date: string; day: string; adults: number; kids: number };
type StateItem    = { state: string; count: number };
type RegItem      = { id: string; name: string; email: string; state: string; city: string; arrival: string; type: string; pax: number; status: string; needsTransport: boolean; travelGroup: string; phone: string; arrivalTime: string; departure: string; arrivalIso: string; departureIso: string; departureTime: string; arrivalAirport: string; arrivalFlight: string;
  departureAirport: string; departureFlight: string; bags: number; carSeats: number; kids: string[];
  pickupDetails: string; pickupBy: string; dropBy: string; hotel: string; rooms: number; roomNumbers: string };

type Stats = {
  total: number; active: number; confirmed: number; pending: number; waitlisted: number; cancelled: number;
  totalAttendees: number; singleReg: number; familyReg: number; transportNeeded: number; emailConsent: number;
};

type DashData = {
  stats: Stats;
  capacity: { used: number; max: number | null }; // null: no limit
  days: DayItem[];
  states: StateItem[];
  registrations: RegItem[];
  assignmentsReady: boolean; // false until the database columns exist
  detailsReady: boolean;     // the same for ride details and children
  hotelsReady: boolean;      // and for hotel allotment
};

// ── Helpers ────────────────────────────────────────────────────────────────────
const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function isoToLabel(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return { date: `${MONTHS[d.getMonth()]} ${d.getDate()}`, day: DAYS[d.getDay()] };
}

/** "Asha (6 yrs, Girl)". Earlier registrations may have the name only. */
function describeKids(r: Record<string, unknown>): string[] {
  const ages = (r.kid_ages as number[]) || [];
  const genders = (r.kid_genders as string[]) || [];
  return ((r.kid_names as string[]) || []).map((name, i) => {
    const age = ages[i] === undefined ? "" : ages[i] === 0 ? "under 1 yr" : `${ages[i]} ${ages[i] === 1 ? "yr" : "yrs"}`;
    const details = [age, genders[i]].filter(Boolean).join(", ");
    return details ? `${name} (${details})` : name;
  });
}

function buildDashData(summary: Record<string, unknown>, rawRegs: Record<string, unknown>[]): DashData {
  const byStatus = summary.by_status as Record<string, number>;
  const cap      = summary.capacity   as { used: number; max: number | null };
  const days     = (summary.daily_attendance as Array<{ date: string; adults: number; kids: number }>).map(d => ({
    adults: d.adults, kids: d.kids, ...isoToLabel(d.date),
  }));

  // Rows without a saved type fall back to the head count.
  const typeOf = (r: Record<string, unknown>) =>
    r.registration_type === "single" ? "Single"
    : r.registration_type === "family" ? "Family"
    : (r.attendee_count as number) === 1 ? "Single" : "Family";
  // Waitlisted and cancelled people are left out of the breakdowns.
  const active = rawRegs.filter(r => isComing(r.status as string));
  const singleReg = active.filter(r => typeOf(r) === "Single").length;
  const familyReg = active.filter(r => typeOf(r) === "Family").length;

  const stateMap = new Map<string, number>();
  for (const r of active) {
    const s = stateName((r.state_province as string) || "") || "Unknown";
    stateMap.set(s, (stateMap.get(s) ?? 0) + 1);
  }
  const states: StateItem[] = [...stateMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([state, count]) => ({ state, count }));

  const registrations: RegItem[] = rawRegs.map(r => ({
    id:            r.id as string,
    name:          r.full_name as string,
    email:         r.email as string,
    state:         stateName((r.state_province as string) || ""),
    city:          (r.city as string) || "",
    arrival:       isoToLabel(r.arrival_date as string).date,
    type:          typeOf(r),
    pax:           r.attendee_count as number,
    status:        r.status as string,
    needsTransport:(r.needs_transport as boolean) ?? false,
    travelGroup:   (r.travel_group as string) || "",
    phone:         (r.phone as string) || "",
    arrivalTime:   ((r.arrival_time as string) || "").slice(0, 5),
    departure:     r.departure_date ? isoToLabel(r.departure_date as string).date : "",
    arrivalIso:    (r.arrival_date as string) || "",
    departureIso:  (r.departure_date as string) || "",
    pickupDetails: (r.pickup_details as string) || "",
    departureTime:    ((r.departure_time as string) || "").slice(0, 5),
    arrivalAirport:   (r.arrival_airport as string) || "",
    arrivalFlight:    (r.arrival_flight as string) || "",
    departureAirport: (r.departure_airport as string) || "",
    departureFlight:  (r.departure_flight as string) || "",
    bags:             (r.bags as number) || 0,
    carSeats:         (r.car_seats as number) || 0,
    kids:             describeKids(r),
    pickupBy:      (r.pickup_by as string) || "",
    dropBy:        (r.drop_by as string) || "",
    hotel:         (r.hotel_name as string) || "",
    rooms:         (r.hotel_rooms as number) || 0,
    roomNumbers:   (r.hotel_room_numbers as string) || "",
  }));

  return {
    capacity: cap,
    days,
    states,
    registrations,
    assignmentsReady: rawRegs.length === 0 || "pickup_by" in rawRegs[0],
    detailsReady: rawRegs.length === 0 || ("kid_names" in rawRegs[0] && "kid_ages" in rawRegs[0]),
    hotelsReady: rawRegs.length === 0 || "hotel_name" in rawRegs[0],
    stats: {
      total:          byStatus.pending + byStatus.confirmed + byStatus.waitlisted + byStatus.cancelled,
      active:         active.length,
      confirmed:      byStatus.confirmed,
      pending:        byStatus.pending,
      waitlisted:     byStatus.waitlisted,
      cancelled:      byStatus.cancelled,
      totalAttendees: summary.total_attendees as number,
      singleReg,
      familyReg,
      transportNeeded: summary.transport_requested as number,
      emailConsent:    summary.consent_email as number,
    },
  };
}

type Tab = "overview" | "registrations" | "travel" | "hotels";

const TAB_LABELS: Record<Tab, string> = {
  overview: "📊 Overview",
  registrations: "📋 All Registrations",
  travel: "🚐 Transportation",
  hotels: "🏨 Hotels",
};

const LOGO = "https://www.zionprayerhouse.org/wp-content/uploads/2024/04/Zion-centered.png";

// ── Main component ─────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [tab,          setTab]          = useState<Tab>("overview");
  const [statusFilter, setStatusFilter] = useState("all");
  const [token,        setToken]        = useState<string | null>(null);
  const [username,     setUsername]     = useState("");
  const [password,     setPassword]     = useState("");
  const [loginErr,     setLoginErr]     = useState("");
  const [loggingIn,    setLoggingIn]    = useState(false);
  const [data,         setData]         = useState<DashData | null>(null);
  const [loading,      setLoading]      = useState(false);
  const [fetchErr,     setFetchErr]     = useState("");
  const [lastRefresh,  setLastRefresh]  = useState<string>("");
  const [cancelling,   setCancelling]   = useState<string | null>(null); // id being cancelled
  const [travelEdits,  setTravelEdits]   = useState<Record<string, string>>({}); // id -> travel_group text
  const [savingTravel, setSavingTravel]  = useState<string | null>(null);         // id being saved
  const [assignErr,    setAssignErr]     = useState("");
  const [assignNote,   setAssignNote]    = useState<AlertNote | null>(null);
  const [hotelErr,     setHotelErr]      = useState("");

  // Restore token from sessionStorage
  useEffect(() => {
    const stored = sessionStorage.getItem("hc2027_admin_token");
    if (stored) setToken(stored);
  }, []);

  // Fetch data whenever token changes
  const fetchData = useCallback(async (tok: string) => {
    setLoading(true); setFetchErr("");
    try {
      const res = await fetch("/api/admin/report", {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (!res.ok) {
        if (res.status === 401) { setToken(null); sessionStorage.removeItem("hc2027_admin_token"); return; }
        setFetchErr(`Error ${res.status}`);
        return;
      }
      const json = await res.json();
      setData(buildDashData(json.summary, json.registrations));
      setLastRefresh(new Date().toLocaleTimeString());
    } catch {
      setFetchErr("Network error — check connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    fetchData(token);
    // Auto-refresh every 60 seconds so new registrations appear without manual refresh
    const id = setInterval(() => fetchData(token), 60_000);
    return () => clearInterval(id);
  }, [token, fetchData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true); setLoginErr("");
    try {
      const res = await fetch("/api/admin/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) { setLoginErr("Invalid username or password."); return; }
      const { token: tok } = await res.json();
      sessionStorage.setItem("hc2027_admin_token", tok);
      setToken(tok);
    } catch {
      setLoginErr("Network error.");
    } finally {
      setLoggingIn(false);
    }
  }

  // ── Admin cancel handler ────────────────────────────────────────────────────
  async function cancelRegistration(id: string) {
    const r = data?.registrations.find(x => x.id === id);
    if (!token || !r) return;

    const warnings: string[] = [];
    if (r.hotel && r.hotel !== NO_HOTEL) {
      const rooms = r.rooms ? `${r.rooms} ${r.rooms === 1 ? "room" : "rooms"} at ` : "";
      const numbers = r.roomNumbers ? ` (${r.roomNumbers})` : "";
      warnings.push(`Hotel: ${rooms}${r.hotel}${numbers}. Please release it with the hotel. It will be listed on the Hotels tab.`);
    }
    const brothers = [r.pickupBy && `${r.pickupBy} (pickup)`, r.dropBy && `${r.dropBy} (drop)`].filter(Boolean);
    if (brothers.length) warnings.push(`Ride: ${brothers.join(", ")} will be emailed, if email is set up.`);

    if (!window.confirm([`Cancel the registration of ${r.name}? This cannot be undone.`, ...warnings].join("\n\n"))) return;
    setCancelling(id);
    try {
      const res = await fetch(`/api/admin/registrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (res.ok) {
        const saved = await res.json().catch(() => ({}));
        const moved = ((saved.promoted ?? []) as { name: string; emailed: boolean }[]).map(p =>
          `${p.name} moved up from the waitlist and is now confirmed.${p.emailed ? " They have been emailed." : " Please tell them."}`);
        const messages = [alertNote(saved.alerts)?.text, ...moved].filter(Boolean);
        if (messages.length) alert(messages.join("\n\n"));
        await fetchData(token); // the totals change too
      } else {
        alert("Failed to cancel. Please try again.");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setCancelling(null);
    }
  }

  // ── Export CSV ──────────────────────────────────────────────────────────────
  function handleExportCSV() {
    if (!data) return;
    const header = ["#", "Name", "Email", "Phone", "State", "City", "Arrival", "Arrival Time", "Departure", "Type", "Pax", "Status", "Transport", "Pickup Details", "Pickup By", "Drop By", "Travel Group", "Departure Time", "Arrival Airport", "Arrival Flight", "Departure Airport", "Departure Flight", "Bags", "Car Seats", "Kids Under 15", "Kids (name, age, gender)", "Hotel", "Rooms", "Room Numbers"];
    const rows = data.registrations.map((r, i) => [
      i + 1, r.name, r.email, r.phone, r.state, r.city, r.arrival, r.arrivalTime, r.departure, r.type, r.pax, r.status,
      r.needsTransport ? "Yes" : "No", r.pickupDetails, r.pickupBy, r.dropBy, r.travelGroup,
      r.departureTime, r.arrivalAirport, r.arrivalFlight, r.departureAirport, r.departureFlight, r.bags, r.carSeats, r.kids.length, r.kids.join("; "), r.hotel, r.rooms || "", r.roomNumbers,
    ]);
    downloadCsv(`hc2027-registrations-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows]);
  }

  // ── Pickup / drop assignment (saves as soon as a name is chosen) ─────────────
  async function assignVolunteer(id: string, field: "pickupBy" | "dropBy", name: string) {
    if (!token) return;
    setSavingTravel(id);
    setAssignErr("");
    setAssignNote(null);
    try {
      const res = await fetch(`/api/admin/registrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [field === "pickupBy" ? "pickup_by" : "drop_by"]: name }),
      });
      if (res.ok) {
        const saved = await res.json().catch(() => ({}));
        setAssignNote(alertNote(saved.alerts));
        setData(prev => prev && {
          ...prev,
          registrations: prev.registrations.map(r => (r.id === id ? { ...r, [field]: name } : r)),
        });
      } else {
        const body = await res.json().catch(() => ({}));
        setAssignErr(body?.message || "Could not save the assignment. Please try again.");
      }
    } catch {
      setAssignErr("Network error. The assignment was not saved.");
    } finally {
      setSavingTravel(null);
    }
  }

  // ── Hotel allotment save ────────────────────────────────────────────────────
  async function saveHotel(id: string, change: HotelChange) {
    if (!token) return false;
    setHotelErr("");
    try {
      const res = await fetch(`/api/admin/registrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hotel_name: change.hotel, hotel_rooms: change.rooms, hotel_room_numbers: change.roomNumbers }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setHotelErr(body?.message || "Could not save the hotel. Please try again.");
        return false;
      }
      setData(prev => prev && {
        ...prev,
        registrations: prev.registrations.map(r => (r.id === id ? { ...r, ...change } : r)),
      });
      return true;
    } catch {
      setHotelErr("Network error. The hotel was not saved.");
      return false;
    }
  }

  // ── Travel group save ───────────────────────────────────────────────────────
  async function saveTravelGroup(id: string) {
    if (!token) return;
    const group = travelEdits[id] ?? (data?.registrations.find(r => r.id === id)?.travelGroup ?? "");
    setSavingTravel(id);
    try {
      const res = await fetch(`/api/admin/registrations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ travel_group: group }),
      });
      if (res.ok) {
        setData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            registrations: prev.registrations.map(r =>
              r.id === id ? { ...r, travelGroup: group } : r
            ),
          };
        });
        // Clear the local edit since it's now saved
        setTravelEdits(prev => { const n = { ...prev }; delete n[id]; return n; });
      } else {
        alert("Failed to save travel group. Please try again.");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setSavingTravel(null);
    }
  }

  // ── Login screen ────────────────────────────────────────────────────────────
  const fieldStyle = (hasErr: boolean): React.CSSProperties => ({
    width: "100%", padding: "13px 16px", fontSize: 15, borderRadius: 10,
    border: hasErr ? "2px solid #ef4444" : "1px solid #d7dbe3",
    outline: "none", boxSizing: "border-box", marginBottom: 14,
    fontFamily: "inherit", color: "#1a1a2e", background: "rgba(255,255,255,0.88)",
  });

  if (!token) {
    return (
      <div className={login.screen}>
        <div className={login.photo} role="img" aria-label="Zion Prayer House building" />
        <div className={login.panel}>
          <figure className={login.theme}>
            <figcaption>Holy Convocation 2027 - Theme</figcaption>
            <blockquote>
              “{EVENT_CONFIG.theme}” <cite>{EVENT_CONFIG.themeReference}</cite>
            </blockquote>
            <blockquote lang="te">
              “{EVENT_CONFIG.themeTelugu}” <cite>{EVENT_CONFIG.themeTeluguReference}</cite>
            </blockquote>
          </figure>
          <div className={login.body}>
          <p className={login.church}>Zion Prayer House</p>
          <h1 className={login.title}>Organiser Sign In</h1>
          <p className={login.subtitle}>Holy Convocation 2027</p>

          <form onSubmit={handleLogin} style={{ textAlign: "left" }}>
            {/* Username */}
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 6 }}>
              Username
            </label>
            <input
              type="text"
              placeholder="Enter username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoFocus
              autoComplete="username"
              required
              style={fieldStyle(!!loginErr)}
            />

            {/* Password */}
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              style={fieldStyle(!!loginErr)}
            />

            {loginErr && (
              <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", marginBottom: 16, color: "#b91c1c", fontSize: 13, fontWeight: 600 }}>
                ⚠️ {loginErr}
              </div>
            )}

            <button type="submit" disabled={loggingIn} style={{
              width: "100%", padding: "14px", background: "#CE0F3D", color: "#fff",
              border: "none", borderRadius: 10, fontSize: 16, fontWeight: 700,
              cursor: loggingIn ? "not-allowed" : "pointer", marginTop: 4,
              letterSpacing: "0.03em",
            }}>
              {loggingIn ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <p style={{ fontSize: 12, color: "#6b6b80", marginTop: 14, marginBottom: 0 }}>
            Authorised personnel only
          </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Loading / error ─────────────────────────────────────────────────────────
  if (loading && !data) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f6fb" }}>
        <div style={{ textAlign: "center", color: "#888" }}>
          <div style={{ fontSize: 36, marginBottom: 16 }}>⏳</div>
          <div>Loading dashboard…</div>
        </div>
      </div>
    );
  }

  if (fetchErr && !data) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f6fb" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 36, marginBottom: 16 }}>⚠️</div>
          <div style={{ color: "#ef4444", marginBottom: 16 }}>{fetchErr}</div>
          <button onClick={() => fetchData(token)} style={{ padding: "10px 24px", background: "#CE0F3D", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer" }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { stats, capacity, days, states, registrations } = data;
  const limit     = capacity.max;
  const coming    = registrations.filter(r => isComing(r.status));
  const kidCount  = coming.reduce((sum, r) => sum + r.kids.length, 0);
  const adultCount = coming.reduce((sum, r) => sum + r.pax, 0) - kidCount;
  const toRelease = roomsToRelease(registrations).length;
  const pct       = limit ? Math.round((capacity.used / limit) * 100) : 0;
  const filtered  = statusFilter === "all" ? registrations : registrations.filter(r => r.status === statusFilter);

  return (
    <>
    <PrintList registrations={registrations} />
    <div className="screen-only" style={{ minHeight: "100vh", background: "#f4f6fb", fontFamily: "inherit" }}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <header className={dash.header}>
        <div className={dash.brand}>
          <div className={dash.church}>
            <div className={dash.logo}>
              <Image src={LOGO} alt="Zion Prayer House" width={224} height={60} priority />
            </div>
            <div className={dash.churchName}>
              Zion Prayer House
              <br />
              Dallas
            </div>
          </div>
          <div className={dash.titles}>
            <div className={dash.heading}>Holy Convocation 2027</div>
            <div className={dash.subheading}>Organiser Dashboard</div>
          </div>
        </div>
        <div className={dash.verse}>
          <p>“{EVENT_CONFIG.theme}” <cite>{EVENT_CONFIG.themeReference}</cite></p>
          <p lang="te">“{EVENT_CONFIG.themeTelugu}” <cite>{EVENT_CONFIG.themeTeluguReference}</cite></p>
        </div>
        <button type="button" className={dash.signOut} onClick={() => { sessionStorage.removeItem("hc2027_admin_token"); setToken(null); setData(null); }}>
          Sign out
        </button>
      </header>

      {fetchErr && (
        <div style={{ background: "#fef2f2", borderBottom: "1px solid #fecaca", padding: "10px 32px", fontSize: 13, color: "#b91c1c" }}>
          ⚠️ {fetchErr} — Showing last loaded data.
        </div>
      )}

      {/* ── Tab nav ────────────────────────────────────────────── */}
      <nav className={dash.tabs}>
        <div className={dash.tabList}>
          {(Object.keys(TAB_LABELS) as Tab[]).map(t => (
            <button key={t} type="button" className={dash.tab} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
              {TAB_LABELS[t]}
              {t === "hotels" && toRelease > 0 && ` (${toRelease} to release)`}
            </button>
          ))}
        </div>
        {lastRefresh && <span className={dash.updated}>Updated {lastRefresh}</span>}
      </nav>

      <main className={dash.main}>
        {!data.detailsReady && (
          <div role="alert" style={{ background: "#fef3c7", color: "#92400e", padding: "12px 16px", borderRadius: 10, fontSize: 13, marginBottom: 16 }}>
            Ride details and children&apos;s names are not being saved in their own columns yet. Run{" "}
            <strong>007_ride_details_and_children.sql</strong> and <strong>009_children_age_gender.sql</strong> from{" "}
            supabase/migrations in the Supabase SQL Editor.
          </div>
        )}

        {tab === "overview" && (
          <>
            {/* ── Row 2: Capacity ring + Type breakdown ───────── */}
            <div className={dash.summaryRow}>
              <Card title={limit === null ? "Registered So Far" : "Capacity"}>
                {limit === null ? (
                  <OpenCount
                    people={stats.totalAttendees} registrations={capacity.used}
                    confirmed={stats.confirmed} pending={stats.pending} cancelled={stats.cancelled}
                  />
                ) : (
                  <CapacityRing
                    used={capacity.used} max={limit} pct={pct}
                    confirmed={stats.confirmed} pending={stats.pending}
                    waitlisted={stats.waitlisted} cancelled={stats.cancelled}
                  />
                )}
              </Card>
              <Card title="Registration Breakdown">
                <RegTypeBars single={stats.singleReg} family={stats.familyReg} total={stats.active} />
                <div style={{ margin: "24px 0 0", borderTop: "1px solid #f0f0f0", paddingTop: 20 }}>
                  <StatusSegmentBar
                    confirmed={stats.confirmed} pending={stats.pending}
                    waitlisted={stats.waitlisted} cancelled={stats.cancelled}
                    total={stats.total}
                  />
                </div>
              </Card>
            </div>

            {/* ── Row 3: Night demand + Countries ─────────────── */}
            <div className={dash.chartRow}>
              <Card title="Adults and Kids by Day">
                <AttendanceChart days={days} adults={adultCount} kids={kidCount} />
              </Card>
              <Card title="Registrations by State">
                <StateList states={states} total={stats.active} />
              </Card>
            </div>

            {/* ── Quick actions ────────────────────────────────── */}
            <Card title="Quick Actions">
              <div className={dash.actions}>
                <ActionBtn icon="📧" label="Send Reminder Emails" color="#6366f1" onClick={() => alert("Email reminders — coming soon! Configure RESEND_API_KEY to enable.")} />
                <ActionBtn icon="📥" label="Export CSV"           color="#059669" onClick={handleExportCSV} />
                <ActionBtn icon="🖨️" label="Print Registered List"         color="#0891b2" onClick={() => window.print()} />
              </div>
            </Card>
          </>
        )}

        {tab === "hotels" && (
          <HotelBoard registrations={registrations} ready={data.hotelsReady} error={hotelErr} onSave={saveHotel} />
        )}

        {tab === "travel" && (
          <TravelBoard
            registrations={registrations}
            ready={data.assignmentsReady}
            savingId={savingTravel}
            error={assignErr}
            note={assignNote}
            onNoteClose={() => setAssignNote(null)}
            groupEdits={travelEdits}
            onGroupChange={(id, value) => setTravelEdits(prev => ({ ...prev, [id]: value }))}
            onGroupSave={saveTravelGroup}
            onAssign={assignVolunteer}
          />
        )}

        {tab === "registrations" && (
          <Card title="All Registrations">
            {/* Filter bar */}
            <div className={dash.filters}>
              {["all","confirmed","pending","waitlisted","cancelled"].map(s => (
                <button key={s} className={dash.filter} onClick={() => setStatusFilter(s)} style={{
                  fontWeight: statusFilter === s ? 700 : 500,
                  background: statusFilter === s ? (statusColors[s]?.bg ?? "#f0f0f0") : "#f4f6fb",
                  color: statusFilter === s ? (statusColors[s]?.fg ?? "#333") : "#777",
                  transition: "all 0.15s", outline: statusFilter === s ? `2px solid ${statusColors[s]?.fg ?? "#333"}22` : "none",
                }}>
                  {statusEmoji[s]} {s.charAt(0).toUpperCase() + s.slice(1)}{" "}
                  ({s === "all" ? registrations.length : registrations.filter(r => r.status === s).length})
                </button>
              ))}
              <span style={{ marginLeft: "auto", fontSize: 13, color: "#aaa" }}>
                {filtered.length} record{filtered.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Table */}
            <div className={dash.tableWrap}>
              <table className={dash.table}>
                <thead>
                  <tr style={{ background: "#23193f", color: "#fff" }}>
                    {["#","Name","Email","State","City","Arrival","Type","Pax","Kids","Status","Actions"].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => (
                    <tr key={r.id}>
                      <td data-label="#"><span style={{ color: "#bbb", fontSize: 12 }}>{String(i+1).padStart(2,"0")}</span></td>
                      <td data-label="Name" style={{ fontWeight: 700, color: "#1a1a2e" }}>{r.name}</td>
                      <td data-label="Email" style={{ color: "#666", fontSize: 13 }}>{r.email}</td>
                      <td data-label="State" style={{ fontSize: 12 }}>{r.state}</td>
                      <td data-label="City" style={{ fontSize: 12 }}>{r.city}</td>
                      <td data-label="Arrival">{r.arrival}</td>
                      <td data-label="Type">
                        <span style={{
                          padding: "3px 11px", borderRadius: 20, fontSize: 11, fontWeight: 700,
                          background: r.type === "Family" ? "#dbeafe" : "#f0fdf4",
                          color:      r.type === "Family" ? "#1d4ed8" : "#166534",
                        }}>{r.type}</span>
                      </td>
                      <td data-label="People" style={{ fontWeight: 700 }}>{r.pax}</td>
                      <td data-label="Kids" style={{ fontSize: 12 }}>
                        {r.kids.length ? `${r.kids.length}: ${r.kids.join("; ")}` : "–"}
                      </td>
                      <td data-label="Status"><StatusPill status={r.status} /></td>
                      <td data-label="Action">
                        {r.status !== "cancelled" && (
                          <button
                            onClick={() => cancelRegistration(r.id)}
                            disabled={cancelling === r.id}
                            style={{
                              background: cancelling === r.id ? "#fca5a5" : "#fef2f2",
                              color: "#b91c1c", border: "1px solid #fca5a5",
                              borderRadius: 6, padding: "5px 12px", fontSize: 12,
                              fontWeight: 700, cursor: cancelling === r.id ? "not-allowed" : "pointer",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {cancelling === r.id ? "Cancelling…" : "✕ Cancel"}
                          </button>
                        )}
                        {r.status === "cancelled" && (
                          <span style={{ color: "#aaa", fontSize: 12 }}>Cancelled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={11} style={{ textAlign: "center", color: "#bbb" }}>
                      {registrations.length === 0
                        ? "No registrations yet — share the registration link to get started!"
                        : "No registrations match this filter."}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </main>
    </div>
    </>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={dash.card}>
      <h2 className={dash.cardTitle}>{title}</h2>
      {children}
    </div>
  );
}

/** Shown while no registration limit has been decided. */
function OpenCount({ people, registrations, confirmed, pending, cancelled }: {
  people: number; registrations: number; confirmed: number; pending: number; cancelled: number;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div style={{
        width: 208, height: 208, borderRadius: "50%", border: "14px solid #d1fae5", boxSizing: "border-box",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      }}>
        <span style={{ fontSize: 44, fontWeight: 900, color: "#1a1a2e", lineHeight: 1 }}>{people}</span>
        <span style={{ fontSize: 14, color: "#666", marginTop: 6 }}>people coming</span>
        <span style={{ fontSize: 12, color: "#aaa" }}>{registrations} registration{registrations !== 1 ? "s" : ""}</span>
      </div>
      <p style={{ margin: 0, fontSize: 12, color: "#888" }}>Registration is open. No limit is set.</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 24px", width: "100%" }}>
        <Dot color="#10b981" label={`Confirmed: ${confirmed}`} />
        <Dot color="#3b82f6" label={`Pending: ${pending}`} />
        <Dot color="#e5e7eb" label={`Cancelled: ${cancelled}`} textColor="#aaa" />
      </div>
    </div>
  );
}

function CapacityRing({ used, max, pct, confirmed, pending, waitlisted, cancelled }: {
  used: number; max: number; pct: number;
  confirmed: number; pending: number; waitlisted: number; cancelled: number;
}) {
  const r = 82, cx = 104, circ = 2 * Math.PI * r;
  const seg = (n: number) => (n / max) * circ;
  const off = (after: number) => circ * (1 - after / max);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <svg width={208} height={208} role="img" aria-label={`${pct}% capacity used`}>
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="#f3f4f6" strokeWidth={24} />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="#3b82f6" strokeWidth={24}
          strokeDasharray={`${seg(pending)} ${circ}`} strokeDashoffset={off(confirmed+pending)}
          transform={`rotate(-90 ${cx} ${cx})`} strokeLinecap="butt" />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="#10b981" strokeWidth={24}
          strokeDasharray={`${seg(confirmed)} ${circ}`} strokeDashoffset={off(confirmed)}
          transform={`rotate(-90 ${cx} ${cx})`} strokeLinecap="butt" />
        <text x={cx} y={cx-16} textAnchor="middle" fontSize={34} fontWeight={900} fill="#1a1a2e">{pct}%</text>
        <text x={cx} y={cx+12} textAnchor="middle" fontSize={14} fill="#666">{used} of {max}</text>
        <text x={cx} y={cx+32} textAnchor="middle" fontSize={11} fill="#aaa">{used < max ? `${max - used} places left` : "full"}</text>
      </svg>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 24px", width: "100%" }}>
        <Dot color="#10b981" label={`Confirmed: ${confirmed}`} />
        <Dot color="#3b82f6" label={`Pending: ${pending}`} />
        <Dot color="#f59e0b" label={`Waitlisted: ${waitlisted}`} />
        <Dot color="#e5e7eb" label={`Cancelled: ${cancelled}`} textColor="#aaa" />
      </div>
    </div>
  );
}

function Dot({ color, label, textColor = "#555" }: { color: string; label: string; textColor?: string }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12 }}>
      <span style={{ width: 11, height: 11, borderRadius: "50%", background: color, flexShrink: 0 }} />
      <span style={{ color: textColor }}>{label}</span>
    </span>
  );
}

function RegTypeBars({ single, family, total }: { single: number; family: number; total: number }) {
  const items = [
    { label: "Single (1 person)",  count: single, color: "#10b981", emoji: "👤", sub: `${single} registrations · ${single} attendee${single !== 1 ? "s" : ""}` },
    { label: "Family (2+ people)", count: family, color: "#3b82f6", emoji: "👨‍👩‍👧", sub: `${family} registrations` },
  ];
  const safeTotal = total || 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {items.map(({ label, count, color, emoji, sub }) => {
        const p = Math.round((count / safeTotal) * 100);
        return (
          <div key={label}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <div>
                <span style={{ fontWeight: 700, fontSize: 14, color: "#1a1a2e" }}>{emoji} {label}</span>
                <div style={{ fontSize: 12, color: "#aaa", marginTop: 2 }}>{sub}</div>
              </div>
              <span style={{ color, fontWeight: 800, fontSize: 20, alignSelf: "flex-start" }}>{count}</span>
            </div>
            <div style={{ height: 10, background: "#f3f4f6", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${p}%`, background: `linear-gradient(to right,${color}99,${color})`, borderRadius: 10 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StatusSegmentBar({ confirmed, pending, waitlisted, cancelled, total }: {
  confirmed: number; pending: number; waitlisted: number; cancelled: number; total: number;
}) {
  const segs = [
    { key: "confirmed",  color: "#10b981", label: "Confirmed"  },
    { key: "pending",    color: "#3b82f6", label: "Pending"    },
    { key: "waitlisted", color: "#f59e0b", label: "Waitlisted" },
    { key: "cancelled",  color: "#ef4444", label: "Cancelled"  },
  ];
  const vals: Record<string,number> = { confirmed, pending, waitlisted, cancelled };
  const safeTotal = total || 1;
  return (
    <div>
      <div style={{ fontSize: 13, color: "#888", fontWeight: 600, marginBottom: 10 }}>Status distribution</div>
      <div style={{ display: "flex", height: 14, borderRadius: 8, overflow: "hidden", marginBottom: 14 }}>
        {total === 0
          ? <div style={{ width: "100%", background: "#f3f4f6" }} />
          : segs.map(({ key, color }) => {
              const p = (vals[key] / safeTotal) * 100;
              return p > 0 ? (
                <div key={key} style={{ width: `${p}%`, background: color }} title={`${key}: ${vals[key]} (${Math.round(p)}%)`} />
              ) : null;
            })}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 24px" }}>
        {segs.map(({ key, color, label }) => (
          <Dot key={key} color={color} label={`${label}: ${vals[key]} (${Math.round((vals[key]/safeTotal)*100)}%)`} />
        ))}
      </div>
    </div>
  );
}

const ADULTS = "#ce0f3d";
const KIDS = "#2a78d6";

/** Two bars a day, adults and children under 15, on one shared scale. */
function AttendanceChart({ days, adults, kids }: { days: DayItem[]; adults: number; kids: number }) {
  const max = Math.max(...days.flatMap(d => [d.adults, d.kids]), 1);
  const BAR = 26, GAP = 2, GROUP = 78, TOP = 22, PLOT = 140, FOOT = 44;
  const base = TOP + PLOT;
  const width = days.length * GROUP + 16;

  // Rounded at the data end, square where it meets the baseline.
  const bar = (x: number, h: number) => {
    const r = Math.min(4, h);
    return `M${x} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${BAR - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`;
  };

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${base + FOOT}`} style={{ display: "block", width: "100%", maxWidth: 520, margin: "0 auto" }}
        role="img" aria-label={days.map(d => `${d.date}: ${d.adults} adults, ${d.kids} kids`).join("; ")}>
        <line x1={8} y1={base} x2={width - 8} y2={base} stroke="#d9dce5" />
        {days.map((d, i) => {
          const left = 8 + i * GROUP + (GROUP - 2 * BAR - GAP) / 2;
          return (
            <g key={d.date}>
              {[{ n: d.adults, color: ADULTS, label: "adults" }, { n: d.kids, color: KIDS, label: "kids under 15" }].map((s, j) => {
                const x = left + j * (BAR + GAP);
                const h = s.n ? Math.max(3, (s.n / max) * PLOT) : 0;
                return (
                  <g key={s.label}>
                    {h > 0 && <path d={bar(x, h)} fill={s.color}><title>{`${d.date}: ${s.n} ${s.label}`}</title></path>}
                    <text x={x + BAR / 2} y={base - h - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill="#1a1a2e">{s.n}</text>
                  </g>
                );
              })}
              <text x={8 + i * GROUP + GROUP / 2} y={base + 19} textAnchor="middle" fontSize={12} fontWeight={700} fill="#444">{d.date}</text>
              <text x={8 + i * GROUP + GROUP / 2} y={base + 35} textAnchor="middle" fontSize={11} fill="#999">{d.day}</text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 20, marginTop: 10 }}>
        <Dot color={ADULTS} label={`Adults: ${adults} in total`} />
        <Dot color={KIDS} label={`Kids under 15: ${kids} in total`} />
      </div>
    </div>
  );
}

function StateList({ states, total }: { states: StateItem[]; total: number }) {
  const safeTotal = total || 1;
  if (states.length === 0) {
    return <p style={{ color: "#bbb", fontSize: 13, margin: 0 }}>No registrations yet.</p>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {states.map(({ state, count }) => {
        const p = Math.round((count / safeTotal) * 100);
        return (
          <div key={state}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 13 }}>
              <span style={{ fontWeight: 600, color: "#333" }}>📍 {state}</span>
              <span style={{ fontWeight: 700, color: "#6366f1" }}>{count}</span>
            </div>
            <div style={{ height: 8, background: "#f3f4f6", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${p}%`, background: "linear-gradient(to right,#818cf8,#6366f1)", borderRadius: 8 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const { bg, fg } = statusColors[status] ?? { bg: "#f0f0f0", fg: "#555" };
  return (
    <span style={{ background: bg, color: fg, padding: "4px 13px", borderRadius: 20, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
      {statusEmoji[status]} {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function ActionBtn({ icon, label, color, onClick }: {
  icon: string; label: string; color: string;
  onClick?: () => void;
}) {
  return (
    <button type="button" className={dash.action} onClick={onClick} style={{ background: color }}>
      {icon} {label}
    </button>
  );
}

const statusColors: Record<string, { bg: string; fg: string }> = {
  all:        { bg: "#f4f6fb", fg: "#555" },
  confirmed:  { bg: "#dcfce7", fg: "#166534" },
  pending:    { bg: "#dbeafe", fg: "#1e40af" },
  waitlisted: { bg: "#fef3c7", fg: "#92400e" },
  cancelled:  { bg: "#fee2e2", fg: "#991b1b" },
};
const statusEmoji: Record<string, string> = {
  all:"🗂", confirmed:"✅", pending:"⏳", waitlisted:"📌", cancelled:"❌",
};
