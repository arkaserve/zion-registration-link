"use client";
import { useState, useRef, useCallback } from "react";
import { RegistrationFormData, EVENT_CONFIG } from "@/types/registration";
import { validateRegistration, hasErrors, ValidationErrors } from "@/lib/validation";

const US_STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut",
  "Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan",
  "Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire",
  "New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio",
  "Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota",
  "Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia",
  "Wisconsin","Wyoming","District of Columbia",
];

const EMPTY: RegistrationFormData = {
  full_name: "",
  email: "",
  phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state_province: "",
  postal_code: "",
  country: "United States",
  arrival_date: "",
  arrival_time: "",
  departure_date: "",
  registration_type: "",
  attendee_count: 1,
  needs_transport: false,
  pickup_details: "",
  comments: "",
  consent_email: false,
};

type Status = "idle" | "submitting" | "success" | "duplicate" | "error";

export default function RegistrationForm() {
  const [data, setData] = useState<RegistrationFormData>(EMPTY);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [submittedName, setSubmittedName] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const submittingRef = useRef(false);
  const firstErrorRef = useRef<HTMLElement | null>(null);
  const formTopRef = useRef<HTMLDivElement | null>(null);

  const set = useCallback(
    <K extends keyof RegistrationFormData>(key: K, value: RegistrationFormData[K]) => {
      setData((d) => ({ ...d, [key]: value }));
      setTouched((t) => ({ ...t, [key]: true }));
    },
    []
  );

  // Single is always 1 person; a family is at least 2.
  const chooseType = (type: RegistrationFormData["registration_type"]) => {
    setData((d) => ({
      ...d,
      registration_type: type,
      attendee_count: type === "single" ? 1 : type ? Math.max(2, d.attendee_count) : d.attendee_count,
    }));
    setTouched((t) => ({ ...t, registration_type: true }));
  };

  const handleBlur = (field: string) => {
    setTouched((t) => ({ ...t, [field]: true }));
    const e = validateRegistration(data);
    setErrors(e);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;

    // Full validation
    const e2 = validateRegistration(data);
    // Mark all touched
    const allTouched: Record<string, boolean> = {};
    Object.keys(EMPTY).forEach((k) => { allTouched[k] = true; });
    setTouched(allTouched);
    setErrors(e2);

    if (hasErrors(e2)) {
      setSubmitAttempted(true);
      // Scroll to top of form so the error banner and first error are visible
      setTimeout(() => {
        formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        const firstField = document.querySelector("[aria-invalid='true']") as HTMLElement;
        firstField?.focus();
      }, 50);
      return;
    }

    submittingRef.current = true;
    setStatus("submitting");
    setErrorMessage("");

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.status === 409) {
        setStatus("duplicate");
        submittingRef.current = false;
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setErrorMessage(body?.message || "An unexpected error occurred. Please try again.");
        setStatus("error");
        submittingRef.current = false;
        return;
      }

      // Show popup modal, then reset form for a new entry
      setSubmittedName(data.full_name);
      setSubmittedEmail(data.email);
      setData(EMPTY);
      setTouched({});
      setErrors({});
      setSubmitAttempted(false);
      submittingRef.current = false;
      setStatus("idle");
      setShowModal(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMessage("Could not reach the server. Please check your connection and try again.");
      setStatus("error");
      submittingRef.current = false;
    }
  }

  const showError = (field: keyof RegistrationFormData) =>
    touched[field] && errors[field] ? errors[field] : undefined;

  const errorCount = submitAttempted ? Object.keys(errors).length : 0;

  return (
    <>
      {showModal && (
        <SuccessModal
          name={submittedName}
          email={submittedEmail}
          onClose={() => setShowModal(false)}
        />
      )}
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="HOLY CONVOCATION 2027 Registration Form"
      style={{ maxWidth: 760, margin: "0 auto" }}
    >
      {/* ── Scroll anchor + validation error banner ───── */}
      <div ref={formTopRef} />
      {errorCount > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            background: "#fef2f2",
            border: "2px solid #f87171",
            borderRadius: 6,
            padding: "14px 20px",
            marginBottom: 24,
            color: "#b91c1c",
            fontWeight: 600,
            fontSize: 15,
          }}
        >
          ⚠️ Please fix {errorCount} error{errorCount !== 1 ? "s" : ""} highlighted below before submitting.
        </div>
      )}

      {/* ── Personal details ─────────────────────────── */}
      <Fieldset legend="Personal Details">
        <Field
          id="full_name"
          label="Full Name"
          required
          error={showError("full_name")}
        >
          <input
            id="full_name"
            type="text"
            autoComplete="name"
            value={data.full_name}
            onChange={(e) => set("full_name", e.target.value)}
            onBlur={() => handleBlur("full_name")}
            aria-required
            aria-invalid={!!showError("full_name")}
            aria-describedby={showError("full_name") ? "full_name-err" : undefined}
            style={inputStyle}
          />
        </Field>

        <TwoCol>
          <Field id="email" label="Email Address" required error={showError("email")}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={data.email}
              onChange={(e) => set("email", e.target.value)}
              onBlur={() => handleBlur("email")}
              aria-required
              aria-invalid={!!showError("email")}
              style={inputStyle}
            />
          </Field>
          <Field
            id="phone"
            label="Phone (with country code)"
            required
            error={showError("phone")}
          >
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={data.phone}
              onChange={(e) => set("phone", e.target.value)}
              onBlur={() => handleBlur("phone")}
              aria-required
              aria-invalid={!!showError("phone")}
              style={inputStyle}
              placeholder="+1 555 555 5555"
            />
          </Field>
        </TwoCol>
      </Fieldset>

      {/* ── Home address ─────────────────────────────── */}
      <Fieldset legend="Home Address">
        <Field id="address_line1" label="Street Address" required error={showError("address_line1")}>
          <input
            id="address_line1"
            type="text"
            autoComplete="address-line1"
            value={data.address_line1}
            onChange={(e) => set("address_line1", e.target.value)}
            onBlur={() => handleBlur("address_line1")}
            aria-required
            aria-invalid={!!showError("address_line1")}
            style={inputStyle}
          />
        </Field>
        <Field id="address_line2" label="Apartment / Suite (optional)">
          <input
            id="address_line2"
            type="text"
            autoComplete="address-line2"
            value={data.address_line2}
            onChange={(e) => set("address_line2", e.target.value)}
            style={inputStyle}
          />
        </Field>
        <Field id="city" label="City" required error={showError("city")}>
          <input
            id="city"
            type="text"
            autoComplete="address-level2"
            value={data.city}
            onChange={(e) => set("city", e.target.value)}
            onBlur={() => handleBlur("city")}
            aria-required
            aria-invalid={!!showError("city")}
            style={inputStyle}
          />
        </Field>
        <TwoCol>
          <Field id="postal_code" label="Postal Code" required error={showError("postal_code")}>
            <input
              id="postal_code"
              type="text"
              autoComplete="postal-code"
              value={data.postal_code}
              onChange={(e) => set("postal_code", e.target.value)}
              onBlur={() => handleBlur("postal_code")}
              aria-required
              aria-invalid={!!showError("postal_code")}
              style={inputStyle}
            />
          </Field>
          <Field id="state_province" label="State" required error={showError("state_province")}>
            <select
              id="state_province"
              value={data.state_province}
              onChange={(e) => { set("state_province", e.target.value); handleBlur("state_province"); }}
              aria-required
              aria-invalid={!!showError("state_province")}
              style={{ ...inputStyle, appearance: "auto" }}
            >
              <option value="">— Select State —</option>
              {US_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
        </TwoCol>
      </Fieldset>

      {/* ── Attendance ───────────────────────────────── */}
      <Fieldset legend="Attendance">
        <p
          style={{
            fontSize: 13,
            color: "#777",
            marginTop: 0,
            marginBottom: 16,
            fontStyle: "italic",
          }}
        >
          The event runs <strong>May 27–31, 2027</strong>. Arrivals from May 26
          and departures through June 1 are accepted to allow travel flexibility.
        </p>
        <Field id="registration_type" label="Registration Type" required error={showError("registration_type")}>
          <select
            id="registration_type"
            value={data.registration_type}
            onChange={(e) => chooseType(e.target.value as RegistrationFormData["registration_type"])}
            onBlur={() => handleBlur("registration_type")}
            aria-required
            aria-invalid={!!showError("registration_type")}
            style={inputStyle}
          >
            <option value="">— Select —</option>
            <option value="single">Single</option>
            <option value="family">Family</option>
          </select>
        </Field>
        <TwoCol>
          <Field id="arrival_date" label="Arrival Date" required error={showError("arrival_date")}>
            <input
              id="arrival_date"
              type="date"
              value={data.arrival_date}
              min={EVENT_CONFIG.earliestArrival}
              max={EVENT_CONFIG.latestDeparture}
              onChange={(e) => set("arrival_date", e.target.value)}
              onBlur={() => handleBlur("arrival_date")}
              aria-required
              aria-invalid={!!showError("arrival_date")}
              style={inputStyle}
            />
          </Field>
          <Field id="arrival_time" label="Arrival Time">
            <input
              id="arrival_time"
              type="time"
              value={data.arrival_time}
              onChange={(e) => set("arrival_time", e.target.value)}
              style={inputStyle}
            />
          </Field>
        </TwoCol>
        <TwoCol>
          <Field id="departure_date" label="Departure Date" required error={showError("departure_date")}>
            <input
              id="departure_date"
              type="date"
              value={data.departure_date}
              min={data.arrival_date || EVENT_CONFIG.earliestArrival}
              max={EVENT_CONFIG.latestDeparture}
              onChange={(e) => set("departure_date", e.target.value)}
              onBlur={() => handleBlur("departure_date")}
              aria-required
              aria-invalid={!!showError("departure_date")}
              style={inputStyle}
            />
          </Field>
          <Field
            id="attendee_count"
            label="Number of Attendees (including yourself)"
            required
            error={showError("attendee_count")}
          >
            <input
              id="attendee_count"
              type="number"
              min={data.registration_type === "family" ? 2 : 1}
              max={99}
              value={data.attendee_count || ""}
              readOnly={data.registration_type === "single"}
              onChange={(e) => set("attendee_count", parseInt(e.target.value, 10) || 0)}
              onBlur={() => handleBlur("attendee_count")}
              aria-required
              aria-invalid={!!showError("attendee_count")}
              style={data.registration_type === "single" ? { ...inputStyle, background: "#f3f4f6" } : inputStyle}
            />
          </Field>
        </TwoCol>
      </Fieldset>

      {/* ── Transportation ───────────────────────────── */}
      <Fieldset legend="Transportation">
        <label
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            cursor: "pointer",
            marginBottom: 16,
            minHeight: 44,
          }}
        >
          <input
            type="checkbox"
            id="needs_transport"
            checked={data.needs_transport}
            onChange={(e) => set("needs_transport", e.target.checked)}
            style={{ marginTop: 3, width: 20, height: 20, flexShrink: 0 }}
          />
          <span>
            <strong>Transportation needed</strong>
            <br />
            <span style={{ fontSize: 14, color: "#777" }}>
              Check this if you need a pickup from the airport or hotel.
            </span>
          </span>
        </label>

        {data.needs_transport && (
          <Field
            id="pickup_details"
            label="Pickup location / details"
            required
            error={showError("pickup_details")}
            hint="e.g. 'DFW Terminal D, arriving May 26 at 3 pm on United 123'"
          >
            <textarea
              id="pickup_details"
              rows={3}
              value={data.pickup_details}
              onChange={(e) => set("pickup_details", e.target.value)}
              onBlur={() => handleBlur("pickup_details")}
              aria-required
              aria-invalid={!!showError("pickup_details")}
              aria-describedby="pickup_details-hint"
              style={{ ...inputStyle, resize: "vertical" }}
              placeholder="Flight number, terminal, arrival time, hotel name…"
            />
          </Field>
        )}
      </Fieldset>

      {/* ── Comments ─────────────────────────────────── */}
      <Fieldset legend="Comments (optional)">
        <Field id="comments" label="Anything else you would like us to know">
          <textarea
            id="comments"
            rows={3}
            value={data.comments}
            onChange={(e) => set("comments", e.target.value)}
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </Field>
      </Fieldset>

      {/* ── Consent ──────────────────────────────────── */}
      <Fieldset legend="Event Updates (optional)">
        <p style={{ fontSize: 14, color: "#777", marginTop: 0 }}>
          We will only contact you about this event. You may unsubscribe at any time.
        </p>
        <ConsentCheckbox
          id="consent_email"
          checked={data.consent_email}
          onChange={(v) => set("consent_email", v)}
          label="I agree to receive event updates by email"
        />
      </Fieldset>

      {/* ── Privacy notice link ──────────────────────── */}
      <p style={{ fontSize: 13, color: "#777", marginBottom: 24 }}>
        Your information is used only to organise this event. See our{" "}
        <a href="/privacy" style={{ color: "var(--zph-crimson)" }}>
          Privacy Notice
        </a>{" "}
        for details on storage, access, and deletion.
      </p>

      {/* ── Error banner ─────────────────────────────── */}
      {status === "error" && (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            background: "#fef2f2",
            border: "1px solid #fca5a5",
            borderRadius: 6,
            padding: "16px 20px",
            marginBottom: 24,
            color: "#b91c1c",
          }}
        >
          <strong>Submission failed.</strong> {errorMessage}{" "}
          <button
            type="button"
            onClick={() => setStatus("idle")}
            style={{
              background: "none",
              border: "none",
              color: "var(--zph-crimson)",
              cursor: "pointer",
              textDecoration: "underline",
              padding: 0,
              fontSize: "inherit",
            }}
          >
            Try again
          </button>
        </div>
      )}

      {status === "duplicate" && (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            background: "#fffbeb",
            border: "1px solid #fcd34d",
            borderRadius: 6,
            padding: "16px 20px",
            marginBottom: 24,
            color: "#92400e",
          }}
        >
          <strong>Already registered.</strong> An entry with this email address
          already exists. If you need to make changes, please contact the organiser.
        </div>
      )}

      {/* ── Submit ───────────────────────────────────── */}
      <button
        type="submit"
        disabled={status === "submitting"}
        aria-disabled={status === "submitting"}
        style={{
          display: "block",
          width: "100%",
          background:
            status === "submitting" ? "#999" : "var(--zph-crimson)",
          color: "#fff",
          border: "none",
          borderRadius: 4,
          padding: "16px 24px",
          fontSize: 18,
          fontWeight: 700,
          cursor: status === "submitting" ? "not-allowed" : "pointer",
          letterSpacing: "0.04em",
          transition: "background 0.2s",
        }}
      >
        {status === "submitting" ? "Submitting…" : "Submit Registration"}
      </button>
    </form>
    </>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Fieldset({
  legend,
  children,
}: {
  legend: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset
      style={{
        border: "none",
        padding: 0,
        margin: "0 0 32px",
      }}
    >
      <legend
        style={{
          fontWeight: 700,
          fontSize: 18,
          color: "var(--zph-heading)",
          borderBottom: "2px solid var(--zph-crimson)",
          paddingBottom: 8,
          marginBottom: 20,
          width: "100%",
        }}
      >
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  id,
  label,
  required,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label
        htmlFor={id}
        style={{
          display: "block",
          fontWeight: 600,
          marginBottom: 6,
          color: "var(--zph-heading)",
          fontSize: 15,
        }}
      >
        {label}
        {required && (
          <span aria-hidden style={{ color: "var(--zph-crimson)", marginLeft: 4 }}>
            *
          </span>
        )}
      </label>
      {hint && (
        <p
          id={`${id}-hint`}
          style={{ fontSize: 13, color: "#777", margin: "0 0 6px" }}
        >
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p
          id={`${id}-err`}
          role="alert"
          style={{ fontSize: 13, color: "#b91c1c", margin: "6px 0 0" }}
        >
          {error}
        </p>
      )}
    </div>
  );
}

function TwoCol({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: 16,
      }}
    >
      {children}
    </div>
  );
}

function ConsentCheckbox({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        cursor: "pointer",
        marginBottom: 12,
        fontSize: 16,
        minHeight: 44,
      }}
    >
      <input
        type="checkbox"
        id={id}
        name={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ marginTop: 3, width: 20, height: 20, flexShrink: 0 }}
      />
      {label}
    </label>
  );
}

function SuccessModal({
  name,
  email,
  onClose,
}: {
  name: string;
  email: string;
  onClose: () => void;
}) {
  return (
    /* Backdrop */
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
        backdropFilter: "blur(3px)",
      }}
    >
      {/* Modal card */}
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          padding: "48px 40px 40px",
          maxWidth: 480,
          width: "100%",
          textAlign: "center",
          boxShadow: "0 24px 80px rgba(0,0,0,0.3)",
          position: "relative",
          animation: "zph-modal-in 0.25s ease",
        }}
      >
        {/* Close ✕ */}
        <button
          onClick={onClose}
          aria-label="Close"
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            background: "none",
            border: "none",
            fontSize: 22,
            cursor: "pointer",
            color: "#999",
            lineHeight: 1,
            padding: 4,
          }}
        >
          ✕
        </button>

        {/* Green circle tick */}
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: "50%",
            background: "linear-gradient(135deg,#22c55e,#16a34a)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
            boxShadow: "0 8px 24px rgba(34,197,94,0.35)",
          }}
        >
          <span style={{ fontSize: 40, lineHeight: 1 }}>✓</span>
        </div>

        <h2
          id="success-title"
          style={{ color: "#166534", margin: "0 0 12px", fontSize: 26, fontWeight: 800 }}
        >
          Registration Successful!
        </h2>

        <p style={{ fontSize: 17, color: "#333", marginBottom: 8 }}>
          Thank you, <strong>{name}</strong>!
        </p>
        <p style={{ fontSize: 15, color: "#555", marginBottom: 24 }}>
          Your registration for <strong>HOLY CONVOCATION 2027</strong> has been
          recorded. A confirmation email will be sent to{" "}
          <strong style={{ color: "var(--zph-crimson)" }}>{email}</strong>.
        </p>

        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #86efac",
            borderRadius: 8,
            padding: "12px 16px",
            marginBottom: 28,
            fontSize: 14,
            color: "#166534",
          }}
        >
          📅 Event: May 27–31, 2027 · Allen, Texas, USA
        </div>

        <button
          onClick={onClose}
          style={{
            background: "var(--zph-crimson)",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "14px 32px",
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
            width: "100%",
            letterSpacing: "0.03em",
          }}
        >
          Close
        </button>
        <p style={{ fontSize: 13, color: "#999", marginTop: 16 }}>
          Please screenshot this page or note your email for your records.
        </p>
      </div>

      <style>{`
        @keyframes zph-modal-in {
          from { opacity: 0; transform: scale(0.9) translateY(16px); }
          to   { opacity: 1; transform: scale(1)   translateY(0); }
        }
      `}</style>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  border: "1px solid var(--zph-border)",
  borderRadius: 4,
  padding: "10px 12px",
  /* 16px prevents iOS Safari from auto-zooming on focus */
  fontSize: 16,
  lineHeight: 1.5,
  color: "var(--zph-heading)",
  background: "#fff",
  outline: "none",
  transition: "border-color 0.15s",
  fontFamily: "inherit",
};

