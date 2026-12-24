import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PageBanner from "@/components/PageBanner";
import { EVENT_CONFIG } from "@/types/registration";

export const metadata: Metadata = {
  title: "HOLY CONVOCATION 2027",
  description:
    "Join us for HOLY CONVOCATION 2027, May 27–31, 2027 in Allen, Texas. Hosted by Zion Prayer House, Dallas. Register now.",
};

export default function HolyConvocationPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content">
        {/* ── Hero ─────────────────────────────────────────────────── */}
        <PageBanner
          eyebrow="Zion Prayer House, Dallas presents"
          title={<>Holy Convocation <span style={{ color: "#ffd700" }}>2027</span></>}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "12px 32px",
              fontSize: 18,
              margin: "16px 0 24px",
              color: "rgba(255,255,255,0.9)",
            }}
          >
            <span>📅 May 27–31, 2027</span>
            <span>📍 Allen, Texas, USA</span>
          </div>

          <Link
            href="/holy-convocation-2027/register"
            style={{
              display: "inline-block",
              background: "var(--zph-crimson)",
              color: "#fff",
              padding: "16px 40px",
              borderRadius: 4,
              fontWeight: 700,
              fontSize: 18,
              letterSpacing: "0.04em",
              textDecoration: "none",
              boxShadow: "0 4px 16px rgba(206,15,61,0.5)",
              transition: "background 0.2s",
            }}
          >
            Register Now
          </Link>
        </PageBanner>

        {/* ── Event Details ─────────────────────────────────────────── */}
        <section
          aria-labelledby="details-heading"
          style={{ maxWidth: 900, margin: "0 auto", padding: "60px 20px" }}
        >
          <h2
            id="details-heading"
            style={{
              textAlign: "center",
              fontSize: "clamp(1.4rem, 3vw, 2rem)",
              fontWeight: 700,
              marginBottom: 40,
              color: "var(--zph-heading)",
            }}
          >
            About the Event
          </h2>
          <p style={{ fontSize: 18, lineHeight: 1.8, marginBottom: 20 }}>
            HOLY CONVOCATION 2027 is an annual gathering of the body of Christ,
            organized by{" "}
            <strong>{EVENT_CONFIG.organizer}</strong>, following the pattern of
            Acts 2:42 — devoted to the apostles' teaching, to fellowship, to
            the breaking of bread and to prayer.
          </p>
          <p style={{ fontSize: 17, lineHeight: 1.8, marginBottom: 20 }}>
            All believers are warmly invited to come together for five days of
            worship, Bible teaching, prayer, and fellowship — {EVENT_CONFIG.dates}.
          </p>

          {/* Info cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 24,
              marginTop: 48,
            }}
          >
            <InfoCard icon="📅" title="Dates" value="May 27–31, 2027" />
            <InfoCard icon="📍" title="Location" value="Allen, Texas, USA" />
            <InfoCard icon="🏛️" title="Venue" value={`${EVENT_CONFIG.venue}, ${EVENT_CONFIG.venueAddress}`} />
            <InfoCard icon="📞" title="Contact" value="To be announced" />
          </div>
        </section>

        {/* ── Schedule ─────────────────────────────────────────────── */}
        <section
          aria-labelledby="schedule-heading"
          style={{
            background: "var(--zph-light)",
            padding: "60px 20px",
          }}
        >
          <div style={{ maxWidth: 900, margin: "0 auto" }}>
            <h2
              id="schedule-heading"
              style={{
                textAlign: "center",
                fontSize: "clamp(1.4rem, 3vw, 2rem)",
                fontWeight: 700,
                marginBottom: 16,
                color: "var(--zph-heading)",
              }}
            >
              Schedule
            </h2>
            <p
              style={{
                textAlign: "center",
                color: "var(--zph-text)",
                marginBottom: 36,
              }}
            >
              The detailed programme will be shared once finalised.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                gap: 16,
              }}
            >
              {[
                { day: "Thu, May 27", label: "Day 1" },
                { day: "Fri, May 28", label: "Day 2" },
                { day: "Sat, May 29", label: "Day 3" },
                { day: "Sun, May 30", label: "Day 4" },
                { day: "Mon, May 31", label: "Day 5" },
              ].map(({ day, label }) => (
                <div
                  key={day}
                  style={{
                    background: "#fff",
                    border: "1px solid var(--zph-border)",
                    borderRadius: 8,
                    padding: "20px 16px",
                    textAlign: "center",
                  }}
                >
                  <p
                    style={{
                      fontWeight: 700,
                      color: "var(--zph-crimson)",
                      margin: "0 0 4px",
                      fontSize: 13,
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    {label}
                  </p>
                  <p style={{ margin: 0, fontWeight: 600, color: "var(--zph-heading)" }}>
                    {day}
                  </p>
                  <p
                    style={{
                      margin: "8px 0 0",
                      fontSize: 13,
                      color: "#999",
                      fontStyle: "italic",
                    }}
                  >
                    Programme TBA
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Travel & Accommodation ───────────────────────────────── */}
        <section
          aria-labelledby="travel-heading"
          style={{ maxWidth: 900, margin: "0 auto", padding: "60px 20px" }}
        >
          <h2
            id="travel-heading"
            style={{
              fontSize: "clamp(1.4rem, 3vw, 2rem)",
              fontWeight: 700,
              marginBottom: 32,
              color: "var(--zph-heading)",
            }}
          >
            Travel &amp; Accommodation
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 32,
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: "var(--zph-crimson)",
                  marginBottom: 10,
                }}
              >
                ✈️ Nearest Airports
              </h3>
              <ul style={{ paddingLeft: 20, lineHeight: 2 }}>
                <li>
                  <strong>DFW</strong> — Dallas/Fort Worth International
                </li>
                <li>
                  <strong>DAL</strong> — Dallas Love Field
                </li>
              </ul>
            </div>
            <div>
              <h3
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: "var(--zph-crimson)",
                  marginBottom: 10,
                }}
              >
                🏨 Accommodation
              </h3>
              <p style={{ lineHeight: 1.8 }}>
                Hotel and housing arrangements are{" "}
                <strong>to be announced</strong>. Indicate whether you require
                transportation in the registration form and we will coordinate
                airport/hotel pickups.
              </p>
            </div>
            <div>
              <h3
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: "var(--zph-crimson)",
                  marginBottom: 10,
                }}
              >
                🚗 Transportation
              </h3>
              <p style={{ lineHeight: 1.8 }}>
                If you need a pickup from the airport or your hotel, select
                &ldquo;Transportation needed&rdquo; in the registration form and
                provide your pickup details. The organiser team will follow up.
              </p>
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────────── */}
        <section
          aria-labelledby="cta-heading"
          style={{
            background: "linear-gradient(135deg, #CE0F3D, #a80c31)",
            color: "#fff",
            textAlign: "center",
            padding: "60px 20px",
          }}
        >
          <h2
            id="cta-heading"
            style={{
              fontSize: "clamp(1.4rem, 3vw, 2rem)",
              fontWeight: 700,
              marginBottom: 16,
              color: "#fff",
            }}
          >
            Secure Your Place
          </h2>
          <p style={{ fontSize: 17, marginBottom: 32, opacity: 0.9 }}>
            Register early so we can plan well.
          </p>
          <Link
            href="/holy-convocation-2027/register"
            style={{
              display: "inline-block",
              background: "#fff",
              color: "var(--zph-crimson)",
              padding: "16px 40px",
              borderRadius: 4,
              fontWeight: 700,
              fontSize: 18,
              textDecoration: "none",
              boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
            }}
          >
            Register Now
          </Link>
          <p style={{ marginTop: 20, fontSize: 14, opacity: 0.8 }}>
            Questions? Contact information will be shared once available.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function InfoCard({
  icon,
  title,
  value,
}: {
  icon: string;
  title: string;
  value: string;
}) {
  const tba = value === "To be announced";
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid var(--zph-border)",
        borderRadius: 8,
        padding: "24px 20px",
        textAlign: "center",
        boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
      }}
    >
      <span style={{ fontSize: 28 }}>{icon}</span>
      <p
        style={{
          fontWeight: 700,
          color: "var(--zph-heading)",
          margin: "8px 0 4px",
          fontSize: 15,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {title}
      </p>
      <p
        style={{
          margin: 0,
          color: tba ? "#999" : "var(--zph-text)",
          fontStyle: tba ? "italic" : "normal",
        }}
      >
        {value}
      </p>
    </div>
  );
}
