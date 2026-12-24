"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      style={{
        background: "#001427",
        position: "sticky",
        top: 0,
        zIndex: 1000,
        boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "8px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <Link href="/" aria-label="Zion Prayer House — home">
          <Image
            src="https://www.zionprayerhouse.org/wp-content/uploads/2024/04/Zion-centered.png"
            alt="Zion Prayer House"
            width={224}
            height={60}
            style={{ display: "block", width: "min(clamp(240px, 22vw, 320px), calc(100vw - 104px))", height: "auto" }}
            priority
          />
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Site navigation" style={{ display: "flex", gap: 24, alignItems: "center" }} className="hidden-mobile">
          <NavLink href="https://www.zionprayerhouse.org/">Home</NavLink>
          <NavLink href="https://www.zionprayerhouse.org/know-jesus">Know Jesus</NavLink>
          <NavLink href="https://www.zionprayerhouse.org/contact-us">Contact Us</NavLink>
        </nav>

        {/* Mobile hamburger */}
        <button
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            display: "none",
            flexDirection: "column",
            gap: 5,
            padding: "14px 10px",
            marginRight: -10,
          }}
          className="show-mobile"
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                display: "block",
                width: 24,
                height: 2,
                background: "#fff",
                borderRadius: 2,
              }}
            />
          ))}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          style={{
            background: "var(--zph-navy)",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            padding: "12px 20px 20px",
          }}
        >
          {["https://www.zionprayerhouse.org/|Home",
            "https://www.zionprayerhouse.org/know-jesus|Know Jesus",
            "https://www.zionprayerhouse.org/contact-us|Contact Us"].map((item) => {
            const [href, label] = item.split("|");
            return (
              <a
                key={href}
                href={href}
                style={{
                  display: "block",
                  color: "#ddd",
                  padding: "10px 0",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                  fontSize: 16,
                }}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            );
          })}
        </nav>
      )}

      <style>{`
        @media (max-width: 768px) {
          .hidden-mobile { display: none !important; }
          .show-mobile { display: flex !important; }
        }
      `}</style>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      style={{
        color: "#ddd",
        fontSize: 15,
        letterSpacing: "0.02em",
        textDecoration: "none",
        padding: "4px 0",
      }}
    >
      {children}
    </a>
  );
}
