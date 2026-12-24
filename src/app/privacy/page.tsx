import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PageBanner from "@/components/PageBanner";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "How Zion Prayer House handles registration data for HOLY CONVOCATION 2027.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <PageBanner eyebrow="Holy Convocation 2027" title="Privacy Notice" />
      <main
        id="main-content"
        style={{ maxWidth: 760, margin: "0 auto", padding: "40px 20px 60px" }}
      >
        <p style={{ color: "#999", fontSize: 14, marginBottom: 36 }}>
          Last updated: December 2026
        </p>

        <Section title="1. Who we are">
          <p>
            This registration service is operated by{" "}
            <strong>Zion Prayer House, Dallas</strong> for the HOLY CONVOCATION
            2027 event (May 27–31, 2027, Allen, Texas, USA). Contact details
            for the organiser will be shared here once available.
          </p>
        </Section>

        <Section title="2. What we collect">
          <p>When you register, we collect:</p>
          <ul>
            <li>Your full name, email address, and phone number</li>
            <li>Your city, state and ZIP code</li>
            <li>Names, ages and gender of children under 15 coming with you</li>
            <li>Arrival and departure dates, number of attendees</li>
            <li>If you need a ride: travel times, airport, flight numbers, bags and child car seats</li>
            <li>Optional comments</li>
            <li>Your consent choices for email event updates</li>
          </ul>
        </Section>

        <Section title="3. Why we collect it">
          <p>We use your information exclusively to:</p>
          <ul>
            <li>Plan accommodation and logistics for the event</li>
            <li>Coordinate transportation if requested; the Brother giving your ride receives your name, phone number and travel details</li>
            <li>Send event updates <strong>only if you opted in</strong></li>
            <li>Allow the organiser team to follow up with attendees</li>
          </ul>
          <p>
            Your data is never sold, rented, or shared with third parties for
            marketing.
          </p>
        </Section>

        <Section title="4. Who can access your data">
          <p>
            Your registration details are stored securely in our database. Only
            authorised event organisers with the admin credential can access
            the full registrant list. The database is protected by Row-Level
            Security — anonymous visitors can submit registrations but cannot
            query or read any attendee records.
          </p>
        </Section>

        <Section title="5. Email and SMS consent">
          <p>
            We will only send you email or SMS messages about this event if you
            explicitly checked the corresponding consent box during registration.
            Neither box is pre-checked. You may withdraw consent at any time by
            contacting the organiser (contact details to be announced).
          </p>
        </Section>

        <Section title="6. Data retention">
          <p>
            Registration data will be retained for as long as needed to
            administer the event and for a reasonable period thereafter (up to
            12 months post-event). After that period, personally identifiable
            information will be deleted or anonymised. If you would like your
            data removed sooner, contact the organiser.
          </p>
        </Section>

        <Section title="7. Your rights">
          <p>
            You may request access to, correction of, or deletion of your
            personal data by contacting the organiser. Contact details will be
            published here once available.
          </p>
        </Section>

        <Section title="8. Changes to this notice">
          <p>
            This privacy notice may be updated as the event details are
            finalised. The &ldquo;Last updated&rdquo; date above indicates when
            it was last revised.
          </p>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ marginBottom: 36 }}>
      <h2
        style={{
          fontSize: 18,
          fontWeight: 700,
          color: "var(--zph-heading)",
          borderLeft: "4px solid var(--zph-crimson)",
          paddingLeft: 12,
          marginBottom: 12,
        }}
      >
        {title}
      </h2>
      <div style={{ lineHeight: 1.75 }}>{children}</div>
    </section>
  );
}
