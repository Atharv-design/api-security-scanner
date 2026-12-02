import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import GoogleButton from "../components/auth/GoogleButton";
import { FlightAirportMap } from "@/components/ui/flightcn-flight-airport";
import api from "../services/api";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, Brain, Scan, FileText, Sparkles, Lock } from "lucide-react";

const PALETTE = {
  black: "#000000",
  deepPurple: "#52057B",
  deepPurpleRgb: "82, 5, 123",
  violet: "#892CDC",
  violetRgb: "137, 44, 220",
  lavender: "#BC6FF1",
  lavenderRgb: "188, 111, 241",
};

const CAPABILITIES = [
  {
    id: "scanner",
    icon: Scan,
    label: "API Scanner",
    title: "Automated OWASP API Top 10 Audits",
    desc: "Probes REST & GraphQL endpoints for BOLA, broken auth, injection, SSRF, and misconfigured CORS/headers.",
    tags: ["BOLA / IDOR", "Auth Bypass", "Header Audit"],
  },
  {
    id: "copilot",
    icon: Brain,
    label: "AI Copilot",
    title: "Context-Aware Remediation Guidance",
    desc: "Explains exploit paths in plain language and generates framework-specific patches for your API routes.",
    tags: ["Attack Paths", "Patch Diffs", "Root Cause"],
  },
  {
    id: "reports",
    icon: FileText,
    label: "Reports",
    title: "Executive & Developer Exports",
    desc: "Produces structured vulnerability breakdowns, severity scoring, and audit-ready PDF & JSON reports.",
    tags: ["PDF Export", "CVSS Scoring", "Audit Trail"],
  },
];

const GLOBAL_ROUTES = [
  { from: "JFK", to: "LHR", color: PALETTE.lavender },
  { from: "LHR", to: "DEL", color: PALETTE.violet },
  { from: "DEL", to: "SIN", color: PALETTE.lavender },
  { from: "SIN", to: "HND", color: PALETTE.violet },
  { from: "BOM", to: "DXB", color: PALETTE.lavender },
  { from: "GRU", to: "FRA", color: PALETTE.violet, dashed: true },
  { from: "SFO", to: "ICN", color: PALETTE.lavender },
  { from: "DXB", to: "NBO", color: PALETTE.violet },
];

const LoginCard = () => {
  const [activeTab, setActiveTab] = useState("scanner");
  const [backendStatus, setBackendStatus] = useState({ state: "checking", latencyMs: null });

  useEffect(() => {
    let cancelled = false;
    const checkHealth = async () => {
      const start = performance.now();
      try {
        const base = api.defaults.baseURL?.replace(/\/api\/?$/, "") || "http://localhost:5000";
        const res = await fetch(`${base}/health`, { method: "GET" });
        const ms = Math.round(performance.now() - start);
        if (!cancelled) {
          setBackendStatus({ state: res.ok ? "online" : "degraded", latencyMs: ms });
        }
      } catch {
        if (!cancelled) {
          setBackendStatus({ state: "offline", latencyMs: null });
        }
      }
    };
    checkHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentCap = CAPABILITIES.find((c) => c.id === activeTab) || CAPABILITIES[0];
  const statusColor =
    backendStatus.state === "online"
      ? PALETTE.lavender
      : backendStatus.state === "checking"
        ? PALETTE.violet
        : "#EF4444";
  const statusText =
    backendStatus.state === "online"
      ? `API Engine Online${backendStatus.latencyMs !== null ? ` • ${backendStatus.latencyMs}ms` : ""}`
      : backendStatus.state === "checking"
        ? "Checking API Engine..."
        : "API Engine Standby";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      style={{
        width: "100%",
        maxWidth: 410,
        borderRadius: 24,
        padding: "32px 26px",
        position: "relative",
        overflow: "hidden",
        background: `linear-gradient(145deg, rgba(${PALETTE.deepPurpleRgb}, 0.24) 0%, rgba(0, 0, 0, 0.36) 100%)`,
        backdropFilter: "blur(16px) saturate(160%)",
        WebkitBackdropFilter: "blur(16px) saturate(160%)",
        border: `1px solid rgba(${PALETTE.lavenderRgb}, 0.34)`,
        boxShadow: `0 24px 64px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(${PALETTE.lavenderRgb}, 0.28), 0 0 42px rgba(${PALETTE.violetRgb}, 0.28)`,
      }}
    >
      <div style={{ position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginBottom: 16 }}>
          <motion.div
            whileHover={{ scale: 1.05, rotate: 2 }}
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              background: `linear-gradient(135deg, ${PALETTE.deepPurple}, ${PALETTE.violet}, ${PALETTE.lavender})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 14,
              border: `1px solid rgba(${PALETTE.lavenderRgb}, 0.45)`,
              boxShadow: `0 10px 28px rgba(${PALETTE.violetRgb}, 0.45)`,
            }}
          >
            <ShieldCheck size={28} color="white" strokeWidth={2.2} />
          </motion.div>
          <div style={{ color: "#FFFFFF", fontSize: 21, fontWeight: 900, letterSpacing: "-0.3px", lineHeight: 1.2 }}>
            ATHX Security Command
          </div>
          <div style={{ color: PALETTE.lavender, fontSize: "12.5px", marginTop: 4 }}>
            Sign in to launch scans & inspect API posture
          </div>
        </div>

        {/* Real API Health Pill */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "5px 12px",
              borderRadius: 999,
              background: "rgba(0, 0, 0, 0.42)",
              border: `1px solid rgba(${PALETTE.lavenderRgb}, 0.28)`,
            }}
          >
            <motion.span
              animate={{ opacity: [1, 0.35, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: statusColor,
                boxShadow: `0 0 8px ${statusColor}`,
              }}
            />
            <span style={{ color: "#FFFFFF", fontSize: "11px", fontWeight: 600 }}>{statusText}</span>
          </div>
        </div>

        {/* Interactive Capability Switcher */}
        <div
          style={{
            display: "flex",
            gap: 6,
            padding: 4,
            borderRadius: 12,
            background: "rgba(0, 0, 0, 0.38)",
            border: `1px solid rgba(${PALETTE.deepPurpleRgb}, 0.65)`,
            marginBottom: 12,
          }}
        >
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            const isActive = cap.id === activeTab;
            return (
              <button
                key={cap.id}
                type="button"
                onClick={() => setActiveTab(cap.id)}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  padding: "8px 6px",
                  borderRadius: 9,
                  border: "none",
                  cursor: "pointer",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  color: isActive ? "#FFFFFF" : PALETTE.lavender,
                  background: isActive
                    ? `linear-gradient(135deg, ${PALETTE.deepPurple}, ${PALETTE.violet})`
                    : "transparent",
                  boxShadow: isActive ? `0 4px 16px rgba(${PALETTE.violetRgb}, 0.4)` : "none",
                  transition: "all 0.2s ease",
                }}
              >
                <Icon size={13} />
                <span>{cap.label}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Capability Detail Glass Box */}
        <div
          style={{
            minHeight: 112,
            padding: "14px 15px",
            borderRadius: 14,
            background: "rgba(0, 0, 0, 0.30)",
            border: `1px solid rgba(${PALETTE.lavenderRgb}, 0.22)`,
            marginBottom: 20,
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={currentCap.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <Sparkles size={13} color={PALETTE.lavender} />
                <span style={{ color: "#FFFFFF", fontSize: "13px", fontWeight: 700 }}>
                  {currentCap.title}
                </span>
              </div>
              <p style={{ color: "rgba(255, 255, 255, 0.78)", fontSize: "11.5px", lineHeight: 1.5, margin: "0 0 10px" }}>
                {currentCap.desc}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {currentCap.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      fontSize: "10px",
                      fontWeight: 600,
                      color: PALETTE.lavender,
                      padding: "3px 8px",
                      borderRadius: 999,
                      background: `rgba(${PALETTE.deepPurpleRgb}, 0.55)`,
                      border: `1px solid rgba(${PALETTE.violetRgb}, 0.55)`,
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <GoogleButton />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            marginTop: 12,
            color: PALETTE.lavender,
            fontSize: "11px",
          }}
        >
          <Lock size={11} color={PALETTE.violet} />
          <span>OAuth 2.0 • Passwordless Workspace Access</span>
        </div>
      </div>
    </motion.div>
  );
};

export default function LoginPage() {
  const { currentUser } = useAuth();
  if (currentUser) return <Navigate to="/" replace />;

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        overflow: "hidden",
        backgroundColor: PALETTE.black,
        fontFamily: "'Inter', -apple-system, sans-serif",
        pointerEvents: "none",
      }}
    >
      {/* Full-screen Interactive MapLibre Network Background */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 0,
          pointerEvents: "auto",
        }}
      >
        <FlightAirportMap
          routes={GLOBAL_ROUTES}
          center={[18, 20]}
          zoom={1.85}
          interactive
          showControls
        />
      </div>

      {/* Light edge vignette so map continents & routes remain clearly visible */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0) 35%, rgba(0, 0, 0, 0.42) 100%)",
        }}
      />

      {/* Centered Transparent Glassmorphism Login Card */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          maxWidth: 410,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "auto",
        }}
      >
        <LoginCard />
      </div>
    </div>
  );
}
