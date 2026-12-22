"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function CancelPageInner() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";

  const [phase, setPhase] = useState<"confirm" | "cancelling" | "done" | "error">("confirm");
  const [name, setName] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // If no token in URL, show error immediately
  useEffect(() => {
    if (!token) setPhase("error"), setErrMsg("No cancellation token found in this link.");
  }, [token]);

  async function handleCancel() {
    setPhase("cancelling");
    try {
      const res = await fetch("/api/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrMsg(json.message ?? "Could not cancel. Please contact the organiser.");
        setPhase("error");
        return;
      }
      setName(json.name ?? "");
      setPhase("done");
    } catch {
      setErrMsg("Network error. Please try again.");
      setPhase("error");
    }
  }

  const card: React.CSSProperties = {
    background: "#fff", borderRadius: 16, padding: "48px 40px",
    maxWidth: 480, width: "90%", textAlign: "center",
    boxShadow: "0 16px 60px rgba(0,0,0,0.12)",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f4f6fb", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      {phase === "confirm" && (
        <div style={card}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>⚠️</div>
          <h1 style={{ color: "#1a1a2e", fontSize: 24, fontWeight: 800, margin: "0 0 12px" }}>
            Cancel Registration?
          </h1>
          <p style={{ color: "#555", fontSize: 15, marginBottom: 32 }}>
            Are you sure you want to cancel your registration for{" "}
            <strong>HOLY CONVOCATION 2027</strong>? This action cannot be undone.
          </p>
          <button
            onClick={handleCancel}
            style={{
              width: "100%", background: "#CE0F3D", color: "#fff", border: "none",
              borderRadius: 10, padding: "14px 24px", fontSize: 16, fontWeight: 700,
              cursor: "pointer", marginBottom: 12,
            }}
          >
            Yes, Cancel My Registration
          </button>
          <Link href="/" style={{ display: "block", color: "#888", fontSize: 14, textDecoration: "none" }}>
            ← No, go back to homepage
          </Link>
        </div>
      )}

      {phase === "cancelling" && (
        <div style={card}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
          <p style={{ color: "#555", fontSize: 16 }}>Processing cancellation…</p>
        </div>
      )}

      {phase === "done" && (
        <div style={card}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
          <h1 style={{ color: "#166534", fontSize: 24, fontWeight: 800, margin: "0 0 12px" }}>
            Cancellation Confirmed
          </h1>
          <p style={{ color: "#555", fontSize: 15, marginBottom: 24 }}>
            {name ? `${name}'s registration has` : "Your registration has"} been cancelled.
            We're sorry you won't be joining us — you are welcome to register again if plans change.
          </p>
          <Link
            href="/holy-convocation-2027/register"
            style={{
              display: "block", background: "#1a1a2e", color: "#fff", borderRadius: 10,
              padding: "14px 24px", fontSize: 15, fontWeight: 700, textDecoration: "none", marginBottom: 12,
            }}
          >
            Register Again
          </Link>
          <Link href="/" style={{ display: "block", color: "#888", fontSize: 14, textDecoration: "none" }}>
            ← Back to homepage
          </Link>
        </div>
      )}

      {phase === "error" && (
        <div style={card}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>❌</div>
          <h1 style={{ color: "#b91c1c", fontSize: 22, fontWeight: 800, margin: "0 0 12px" }}>
            Cancellation Failed
          </h1>
          <p style={{ color: "#555", fontSize: 15, marginBottom: 24 }}>{errMsg}</p>
          <Link href="/" style={{ display: "block", color: "#888", fontSize: 14, textDecoration: "none" }}>
            ← Back to homepage
          </Link>
        </div>
      )}
    </div>
  );
}

export default function CancelPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#888" }}>Loading…</p>
      </div>
    }>
      <CancelPageInner />
    </Suspense>
  );
}
