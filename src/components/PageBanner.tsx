const BACKGROUND = "/about-3.jpg.webp";

export default function PageBanner({
  title,
  eyebrow,
  children,
}: {
  title: React.ReactNode;
  eyebrow?: string;
  children?: React.ReactNode;
}) {
  return (
    <section style={{ background: `url("${BACKGROUND}") center / cover no-repeat #2a1a2e` }}>
      <div
        style={{
          padding: "36px 20px",
          background: "rgba(0,0,0,0.3)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            minHeight: 206,
            margin: "0 auto",
            padding: "32px 20px",
            border: "8px solid #fff",
            borderRadius: 8,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            color: "#fff",
          }}
        >
          {eyebrow && (
            <p style={{ fontSize: 13, letterSpacing: "0.15em", textTransform: "uppercase", margin: "0 0 8px", opacity: 0.85 }}>
              {eyebrow}
            </p>
          )}
          <h1
            style={{
              fontSize: "clamp(1.8rem, 5vw, 3.125rem)",
              fontWeight: 700,
              textTransform: "uppercase",
              color: "#fff",
              margin: 0,
            }}
          >
            {title}
          </h1>
          {children}
        </div>
      </div>
    </section>
  );
}
