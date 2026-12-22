export default function SiteFooter() {
  return (
    <footer
      style={{
        background: "var(--zph-navy)",
        color: "#aaa",
        textAlign: "center",
        padding: "32px 20px",
        fontSize: 14,
        marginTop: "auto",
      }}
    >
      <p style={{ margin: "0 0 6px", color: "#ddd", fontWeight: 600 }}>
        Zion Prayer House, Dallas
      </p>
      <p style={{ margin: "0 0 6px" }}>
        Irving, Texas, USA &nbsp;·&nbsp;{" "}
        <a
          href="https://www.zionprayerhouse.org"
          style={{ color: "var(--zph-crimson)" }}
        >
          zionprayerhouse.org
        </a>
      </p>
      <p style={{ margin: "16px 0 6px", fontSize: 12 }}>
        <a href="/privacy" style={{ color: "#aaa", textDecoration: "underline" }}>
          Privacy Notice
        </a>
      </p>
      <p style={{ margin: 0, fontSize: 12 }}>
        &copy; 2027 Zion Prayer House. All rights reserved.
      </p>
    </footer>
  );
}
