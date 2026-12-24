import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import RegistrationForm from "@/components/RegistrationForm";
import PageBanner from "@/components/PageBanner";
import InvitationGate from "@/components/InvitationGate";
import { EVENT_CONFIG } from "@/types/registration";

export const metadata: Metadata = {
  title: "Register — HOLY CONVOCATION 2027",
  description:
    "Complete your registration for HOLY CONVOCATION 2027, May 27–31, 2027, Allen, Texas, USA.",
};

export default function RegisterPage() {
  return (
    <InvitationGate>
      <SiteHeader />
      <main
        id="main-content"
        style={{ minHeight: "70vh", padding: "0 0 60px" }}
      >
        {/* Page header */}
        <div style={{ marginBottom: 48 }}>
          <PageBanner eyebrow="Zion Prayer House, Dallas" title="Holy Convocation 2027">
            <p style={{ fontSize: 17, margin: "12px 0 0" }}>
              May 27–31, 2027 &nbsp;·&nbsp; {EVENT_CONFIG.venue}
              <br />
              {EVENT_CONFIG.venueAddress}
            </p>
          </PageBanner>
        </div>

        {/* Form wrapper */}
        <div style={{ maxWidth: 820, margin: "0 auto", padding: "0 20px" }}>
          <div style={{ marginBottom: 32 }}>
            <p style={{ fontSize: 15, color: "#777", margin: 0 }}>
              Fields marked <span style={{ color: "var(--zph-crimson)" }}>*</span> are required.
            </p>
          </div>
          <RegistrationForm />
        </div>
      </main>
      <SiteFooter />
    </InvitationGate>
  );
}
