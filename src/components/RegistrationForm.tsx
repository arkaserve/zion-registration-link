"use client";
import { useState, useRef, useCallback } from "react";
import { RegistrationFormData, EVENT_CONFIG, AIRPORTS, OTHER_PLACE, KID_GENDERS } from "@/types/registration";
import { validateRegistration, hasErrors, ValidationErrors } from "@/lib/validation";
import { US_STATES } from "@/lib/states";

const EMPTY: RegistrationFormData = {
  full_name: "",
  email: "",
  phone: "",
  city: "",
  state_province: "",
  postal_code: "",
  country: "United States",
  arrival_date: "",
  arrival_time: "",
  departure_date: "",
  departure_time: "",
  arrival_airport: "",
  arrival_flight: "",
  departure_airport: "",
  departure_flight: "",
  bags: 0,
  car_seats: 0,
  kid_names: [],
  kid_ages: [],
  kid_genders: [],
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
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [submittedName, setSubmittedName] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [waitlisted, setWaitlisted] = useState(false);
  const submittingRef = useRef(false);
  const firstErrorRef = useRef<HTMLElement | null>(null);
  const formTopRef = useRef<HTMLDivElement | null>(null);

  const set = useCallback(
    <K extends keyof RegistrationFormData>(key: K, value: RegistrationFormData[K]) => {
      setData((d) => ({ ...d, [key]: value }));
    },
    []
  );

  const adults = data.attendee_count - data.kid_names.length;

  // Single is always 1 person; a family is at least 2.
  const chooseType = (type: RegistrationFormData["registration_type"]) => {
    setData((d) => ({
      ...d,
      registration_type: type,
      // Children go with the family choice, so they come off the total with it.
      attendee_count:
        type === "single" ? 1 : type ? Math.max(2, d.attendee_count) : d.attendee_count - d.kid_names.length,
      kid_names: type === "family" ? d.kid_names : [],
      kid_ages: type === "family" ? d.kid_ages : [],
      kid_genders: type === "family" ? d.kid_genders : [],
      car_seats: type === "family" ? d.car_seats : 0,
    }));
    setTouched((t) => ({ ...t, registration_type: true }));
  };

  // A family fills in its adults; each child added is one more on top of them.
  // attendee_count stays the total, which is what gets saved.
  const addKid = () =>
    setData((d) => ({
      ...d,
      kid_names: [...d.kid_names, ""],
      kid_ages: [...d.kid_ages, ""],
      kid_genders: [...d.kid_genders, ""],
      attendee_count: d.attendee_count + 1,
    }));

  const removeKid = (index: number) =>
    setData((d) => {
      const without = (list: string[]) => list.filter((_, i) => i !== index);
      const kid_names = without(d.kid_names);
      return {
        ...d,
        kid_names,
        kid_ages: without(d.kid_ages),
        kid_genders: without(d.kid_genders),
        attendee_count: d.attendee_count - 1,
        car_seats: Math.min(d.car_seats, kid_names.length),
      };
    });

  const setKid = (key: "kid_names" | "kid_ages" | "kid_genders", index: number, value: string) =>
    setData((d) => ({ ...d, [key]: d[key].map((old, i) => (i === index ? value : old)) }));

  const handleBlur = (field: string) => {
    setTouched((t) => ({ ...t, [field]: true }));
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

      const saved = await res.json().catch(() => ({}));
      setWaitlisted(saved?.status === "waitlisted");

      // Show popup modal, then reset form for a new entry
      setSubmittedName(data.full_name);
      setSubmittedEmail(data.email);
      setData(EMPTY);
      setTouched({});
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

  // Worked out from what is in the form now, so a message goes as soon as it is put right.
  const errors: ValidationErrors = validateRegistration(data);

  const showError = (field: keyof RegistrationFormData) =>
    touched[field] && errors[field] ? errors[field] : undefined;

  const errorCount = submitAttempted ? Object.keys(errors).length : 0;

  return (
    <>
      {showModal && (
        <SuccessModal
          waitlisted={waitlisted}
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
      <Fieldset legend="Where You Are Coming From">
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
          <Field id="postal_code" label="ZIP Code" required error={showError("postal_code")}>
            <input
              id="postal_code"
              type="text"
              autoComplete="postal-code"
              inputMode="numeric"
              maxLength={10}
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
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </select>
          </Field>
        </TwoCol>
      </Fieldset>

      {/* ── Attendance ───────────────────────────────── */}
      <Fieldset legend="Attendance">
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
        <Field
          id="attendee_count"
          label={data.registration_type === "family" ? "Number of Adults (including yourself)" : "Number of Attendees (including yourself)"}
          required
          hint={data.registration_type === "family" ? "Everyone aged 15 and over. Add children below." : undefined}
          error={showError("attendee_count") || (submitAttempted && adults < 1 ? "Please include at least one adult." : undefined)}
        >
          <input
            id="attendee_count"
            type="number"
            min={data.registration_type === "family" && data.kid_names.length === 0 ? 2 : 1}
            max={99}
            value={adults || ""}
            readOnly={data.registration_type === "single"}
            onChange={(e) => set("attendee_count", (parseInt(e.target.value, 10) || 0) + data.kid_names.length)}
            onBlur={() => handleBlur("attendee_count")}
            aria-required
            aria-invalid={!!showError("attendee_count")}
            style={data.registration_type === "single" ? { ...inputStyle, background: "#f3f4f6" } : inputStyle}
          />
        </Field>

        {data.registration_type === "family" && (
          <>
            <p style={{ fontWeight: 600, fontSize: 15, color: "var(--zph-heading)", margin: "0 0 2px" }}>
              Children under 15 coming with you
            </p>
            <p style={{ fontSize: 13, color: "#777", margin: "0 0 12px" }}>
              Do not count them in the adults above.
            </p>
            {data.kid_names.map((name, i) => {
              const age = data.kid_ages[i];
              const gender = data.kid_genders[i];
              return (
                <div key={i} style={kidStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <span style={legStyle}>Child {i + 1}</span>
                    <button type="button" onClick={() => removeKid(i)} aria-label={`Remove child ${i + 1}`} style={removeStyle}>
                      ✕ Remove
                    </button>
                  </div>
                  <Field
                    id={`kid_${i}`}
                    label={`Child ${i + 1} name`}
                    required
                    error={submitAttempted && !name.trim() ? "Please enter the child's name." : undefined}
                  >
                    <input
                      id={`kid_${i}`}
                      type="text"
                      value={name}
                      maxLength={80}
                      onChange={(e) => setKid("kid_names", i, e.target.value)}
                      aria-required
                      aria-invalid={submitAttempted && !name.trim()}
                      style={inputStyle}
                    />
                  </Field>
                  <TwoCol>
                    <Field
                      id={`kid_${i}_age`}
                      label={`Child ${i + 1} age`}
                      required
                      error={submitAttempted && !age ? "Please choose the age." : undefined}
                    >
                      <select
                        id={`kid_${i}_age`}
                        value={age}
                        onChange={(e) => setKid("kid_ages", i, e.target.value)}
                        aria-required
                        aria-invalid={submitAttempted && !age}
                        style={{ ...inputStyle, appearance: "auto" }}
                      >
                        <option value="">— Select —</option>
                        {Array.from({ length: 15 }, (_, n) => (
                          <option key={n} value={String(n)}>{n === 0 ? "Under 1 yr" : `${n} ${n === 1 ? "yr" : "yrs"}`}</option>
                        ))}
                      </select>
                    </Field>
                    <Field
                      id={`kid_${i}_gender`}
                      label={`Child ${i + 1} gender`}
                      required
                      error={submitAttempted && !gender ? "Please choose boy or girl." : undefined}
                    >
                      <select
                        id={`kid_${i}_gender`}
                        value={gender}
                        onChange={(e) => setKid("kid_genders", i, e.target.value)}
                        aria-required
                        aria-invalid={submitAttempted && !gender}
                        style={{ ...inputStyle, appearance: "auto" }}
                      >
                        <option value="">— Select —</option>
                        {KID_GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </Field>
                  </TwoCol>
                </div>
              );
            })}
            {data.kid_names.length < 15 && (
              <button type="button" onClick={addKid} style={addKidStyle}>
                + {data.kid_names.length ? "Add another child" : "Add a child"}
              </button>
            )}
            {adults > 0 && (
              <p aria-live="polite" style={totalStyle}>
                Total attending: {data.attendee_count} ({adults} {adults === 1 ? "adult" : "adults"}
                {data.kid_names.length > 0 &&
                  ` + ${data.kid_names.length} ${data.kid_names.length === 1 ? "child" : "children"}`}
                )
              </p>
            )}
          </>
        )}
      </Fieldset>

      {/* ── Arrival, departure and rides ────────────── */}
      <Fieldset legend="Arrival & Departure">
        <p
          style={{
            fontSize: 13,
            color: "#777",
            marginTop: 0,
            marginBottom: 16,
            fontStyle: "italic",
          }}
        >
          The event runs <strong>May 27–31, 2027</strong>. Arrive between May 27 and 31;
          departures through June 1 are accepted to allow travel flexibility.
        </p>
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

        {data.needs_transport ? (
          <>
            <h3 style={legStyle}>Your arrival</h3>
            <TwoCol>
              <Field id="arrival_date" label="Arrival Date" required error={showError("arrival_date")}>
                <input
                  id="arrival_date"
                  type="date"
                  value={data.arrival_date}
                  min={EVENT_CONFIG.earliestArrival}
                  max={EVENT_CONFIG.eventEnd}
                  onChange={(e) => set("arrival_date", e.target.value)}
                  onBlur={() => handleBlur("arrival_date")}
                  aria-required
                  aria-invalid={!!showError("arrival_date")}
                  style={inputStyle}
                />
              </Field>
              <Field id="arrival_time" label="Arrival Time" required error={showError("arrival_time")}>
                <input
                  id="arrival_time"
                  type="time"
                  value={data.arrival_time}
                  onChange={(e) => set("arrival_time", e.target.value)}
                  onBlur={() => handleBlur("arrival_time")}
                  aria-required
                  aria-invalid={!!showError("arrival_time")}
                  style={inputStyle}
                />
              </Field>
            </TwoCol>
            <TwoCol>
              <Field id="arrival_airport" label="Arrival Airport" required error={showError("arrival_airport")}>
                <select
                  id="arrival_airport"
                  value={data.arrival_airport}
                  onChange={(e) => set("arrival_airport", e.target.value)}
                  onBlur={() => handleBlur("arrival_airport")}
                  aria-required
                  aria-invalid={!!showError("arrival_airport")}
                  style={{ ...inputStyle, appearance: "auto" }}
                >
                  <option value="">— Select —</option>
                  {AIRPORTS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </Field>
              <Field id="arrival_flight" label="Arrival Airline & Flight Number">
                <input
                  id="arrival_flight"
                  type="text"
                  value={data.arrival_flight}
                  maxLength={60}
                  onChange={(e) => set("arrival_flight", e.target.value)}
                  placeholder="e.g. United 123"
                  style={inputStyle}
                />
              </Field>
            </TwoCol>

            <h3 style={legStyle}>Your departure</h3>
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
              <Field id="departure_time" label="Departure Time" required error={showError("departure_time")}>
                <input
                  id="departure_time"
                  type="time"
                  value={data.departure_time}
                  onChange={(e) => set("departure_time", e.target.value)}
                  onBlur={() => handleBlur("departure_time")}
                  aria-required
                  aria-invalid={!!showError("departure_time")}
                  style={inputStyle}
                />
              </Field>
            </TwoCol>
            <TwoCol>
              <Field id="departure_airport" label="Departure Airport">
                <select
                  id="departure_airport"
                  value={data.departure_airport}
                  onChange={(e) => set("departure_airport", e.target.value)}
                  style={{ ...inputStyle, appearance: "auto" }}
                >
                  <option value="">Same as arrival</option>
                  {AIRPORTS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </Field>
              <Field id="departure_flight" label="Departure Airline & Flight Number">
                <input
                  id="departure_flight"
                  type="text"
                  value={data.departure_flight}
                  maxLength={60}
                  onChange={(e) => set("departure_flight", e.target.value)}
                  placeholder="e.g. United 456"
                  style={inputStyle}
                />
              </Field>
            </TwoCol>

            <TwoCol>
              <Field id="bags" label="Number of Bags" hint="Helps us send a big enough vehicle.">
                <input
                  id="bags"
                  type="number"
                  min={0}
                  max={99}
                  value={data.bags || ""}
                  onChange={(e) => set("bags", Math.max(0, parseInt(e.target.value, 10) || 0))}
                  style={inputStyle}
                />
              </Field>
              {data.kid_names.length > 0 && (
                <Field id="car_seats" label="Child Car Seats Needed" hint="Texas requires one under age 8, unless the child is 4 ft 9 in or taller.">
                  <select
                    id="car_seats"
                    value={data.car_seats}
                    onChange={(e) => set("car_seats", Number(e.target.value))}
                    style={{ ...inputStyle, appearance: "auto" }}
                  >
                    {Array.from({ length: data.kid_names.length + 1 }, (_, n) => (
                      <option key={n} value={n}>{n === 0 ? "None" : n}</option>
                    ))}
                  </select>
                </Field>
              )}
            </TwoCol>

            <Field
              id="pickup_details"
              label={data.arrival_airport === OTHER_PLACE ? "Pickup location / details" : "Anything we should know about your pickup?"}
              required={data.arrival_airport === OTHER_PLACE}
              error={showError("pickup_details")}
            >
              <textarea
                id="pickup_details"
                rows={3}
                value={data.pickup_details}
                onChange={(e) => set("pickup_details", e.target.value)}
                onBlur={() => handleBlur("pickup_details")}
                aria-invalid={!!showError("pickup_details")}
                style={{ ...inputStyle, resize: "vertical" }}
                placeholder="e.g. Terminal C, or the name of your hotel"
              />
            </Field>
          </>
        ) : (
          <TwoCol>
            <Field id="arrival_date" label="Arrival Date" required error={showError("arrival_date")}>
              <input
                id="arrival_date"
                type="date"
                value={data.arrival_date}
                min={EVENT_CONFIG.earliestArrival}
                max={EVENT_CONFIG.eventEnd}
                onChange={(e) => set("arrival_date", e.target.value)}
                onBlur={() => handleBlur("arrival_date")}
                aria-required
                aria-invalid={!!showError("arrival_date")}
                style={inputStyle}
              />
            </Field>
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
          </TwoCol>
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
  waitlisted,
  onClose,
}: {
  name: string;
  email: string;
  waitlisted: boolean;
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
          padding: "clamp(32px, 9vw, 48px) clamp(20px, 7vw, 40px) clamp(20px, 6vw, 40px)",
          maxWidth: 480,
          maxHeight: "calc(100dvh - 32px)",
          overflowY: "auto",
          overflowWrap: "anywhere",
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
            top: 8,
            right: 8,
            background: "none",
            border: "none",
            fontSize: 22,
            cursor: "pointer",
            color: "#999",
            lineHeight: 1,
            padding: 11,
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
            background: waitlisted ? "linear-gradient(135deg,#f59e0b,#d97706)" : "linear-gradient(135deg,#22c55e,#16a34a)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
            boxShadow: "0 8px 24px rgba(34,197,94,0.35)",
          }}
        >
          <span style={{ fontSize: 40, lineHeight: 1 }}>{waitlisted ? "⏳" : "✓"}</span>
        </div>

        <h2
          id="success-title"
          style={{ color: waitlisted ? "#92400e" : "#166534", margin: "0 0 12px", fontSize: 26, fontWeight: 800 }}
        >
          {waitlisted ? "You Are on the Waitlist" : "Registration Successful!"}
        </h2>

        <p style={{ fontSize: 17, color: "#333", marginBottom: 8 }}>
          Thank you, <strong>{name}</strong>!
        </p>
        <p style={{ fontSize: 15, color: "#555", marginBottom: 24 }}>
          {waitlisted
            ? "All places are taken for now. Your details are saved, and we will email you if a place opens, at "
            : "Your registration for HOLY CONVOCATION 2027 has been recorded. A confirmation email will be sent to "}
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
          📅 {EVENT_CONFIG.dates}
          <br />
          📍 {EVENT_CONFIG.venue}, {EVENT_CONFIG.venueAddress}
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

const totalStyle: React.CSSProperties = {
  margin: "0 0 16px",
  padding: "10px 14px",
  borderRadius: 8,
  background: "#f4f6fb",
  fontSize: 15,
  fontWeight: 700,
  color: "var(--zph-heading)",
};

const addKidStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: "14px 16px",
  marginBottom: 16,
  border: "2px dashed var(--zph-crimson)",
  borderRadius: 8,
  background: "#fff7f8",
  color: "var(--zph-crimson)",
  fontSize: 15,
  fontWeight: 700,
  fontFamily: "inherit",
  cursor: "pointer",
};

const removeStyle: React.CSSProperties = {
  border: "none",
  background: "none",
  color: "#777",
  fontSize: 13,
  fontFamily: "inherit",
  cursor: "pointer",
  padding: "10px 0 10px 16px",
  margin: "-6px 0",
};

const kidStyle: React.CSSProperties = {
  border: "1px solid var(--zph-border)",
  borderRadius: 8,
  padding: "16px 16px 0",
  marginBottom: 16,
};

const legStyle: React.CSSProperties = {
  margin: "4px 0 14px",
  fontSize: 15,
  fontWeight: 700,
  color: "var(--zph-crimson)",
};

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

