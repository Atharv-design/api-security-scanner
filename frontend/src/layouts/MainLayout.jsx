import { useEffect, useRef, useState } from "react";
import FloatingNavbar from "../components/layouts/FloatingNavbar";
import { FlightAirportMap } from "@/components/ui/flightcn-flight-airport";
import { Outlet, useLocation } from "react-router-dom";
import SocketProvider from "../sockets/SocketProvider";
import useSocketEvent from "../sockets/useSocketEvent";
import api from "../services/api";
import toast from "react-hot-toast";

const BACKGROUND_ROUTES = [
  { from: "JFK", to: "LHR", color: "#BC6FF1" },
  { from: "LHR", to: "DEL", color: "#892CDC" },
  { from: "DEL", to: "SIN", color: "#BC6FF1" },
  { from: "SIN", to: "HND", color: "#892CDC" },
  { from: "BOM", to: "DXB", color: "#BC6FF1" },
  { from: "GRU", to: "FRA", color: "#892CDC", dashed: true },
  { from: "SFO", to: "ICN", color: "#BC6FF1" },
  { from: "DXB", to: "NBO", color: "#892CDC" },
];

function GlobalSocketListener() {
  useSocketEvent("scan:completed", (data) => {
    toast.success(`Scan completed successfully! Security Score: ${data.summary?.securityScore || 0}% (${data.summary?.grade || "F"})`, {
      duration: 5000,
    });
  });

  useSocketEvent("scan:failed", (data) => {
    toast.error(`Scan failed: ${data.reason || "Internal Engine Error"}`, {
      duration: 6000,
    });
  });

  useSocketEvent("notification:new", (data) => {
    toast(data.message, {
      icon: "🔔",
      duration: 5000,
    });
  });

  return null;
}

export default function MainLayout() {
  const location = useLocation();
  const mainRef = useRef(null);
  const layoutRef = useRef(null);
  const [apiHealth, setApiHealth] = useState({ ok: null, latencyMs: null });

  useEffect(() => {
    let cancelled = false;
    const pingHealth = async () => {
      const start = performance.now();
      try {
        const base = api.defaults.baseURL?.replace(/\/api\/?$/, "") || "http://localhost:5000";
        const res = await fetch(`${base}/health`);
        const ms = Math.round(performance.now() - start);
        if (!cancelled) setApiHealth({ ok: res.ok, latencyMs: ms });
      } catch {
        if (!cancelled) setApiHealth({ ok: false, latencyMs: null });
      }
    };
    pingHealth();
    const timer = setInterval(pingHealth, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const root = document.getElementById("root");
    if (root) root.scrollTop = 0;
    if (mainRef.current) mainRef.current.scrollTop = 0;
    if (layoutRef.current) layoutRef.current.scrollTop = 0;
  }, [location.pathname]);

  const getPageTitle = (path) => {
    switch (path) {
      case "/":
        return "Overview";
      case "/targets":
        return "Targets & Assets";
      case "/inventory":
        return "API Discovery";
      case "/vulnerabilities":
        return "Vulnerability Management";
      case "/scans":
        return "Security Testing";
      case "/history":
        return "Scan History";
      case "/reports":
        return "Reports & Evidence";
      case "/settings":
        return "Settings";
      case "/copilot":
        return "AI Security Copilot";
      default:
        return "API Security Scanner";
    }
  };

  return (
    <SocketProvider>
      <GlobalSocketListener />
      <div
        ref={layoutRef}
        className="flex h-screen w-screen flex-col overflow-hidden bg-[#000000] md:flex-row"
        style={{
          position: "relative",
        }}
      >
      {/* Blurred Interactive World Map Background (same as LoginPage) */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          filter: "blur(10px)",
          transform: "scale(1.06)",
          opacity: 0.26,
          pointerEvents: "auto",
        }}
      >
        <FlightAirportMap
          routes={BACKGROUND_ROUTES}
          center={[18, 20]}
          zoom={1.85}
          interactive
          showControls={false}
        />
      </div>

      {/* Dark vignette over blurred map so foreground UI stays crisp */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 45%, rgba(0, 0, 0, 0.52) 0%, rgba(0, 0, 0, 0.84) 100%)",
        }}
      />

      {/* Right Column Container */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflow: "hidden",
          position: "relative",
          zIndex: 2,
          background: "transparent",
        }}
      >
        {/* Top Navigation Bar Header */}
        <header
          style={{
            height: "70px",
            minHeight: "70px",
            borderBottom: "1px solid rgba(188, 111, 241, 0.16)",
            background: "rgba(9, 1, 18, 0.45)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 24px",
            boxSizing: "border-box",
            position: "relative",
            zIndex: 10,
          }}
        >
          {/* Left: Dynamic Title */}
          <div style={{ display: "flex", alignItems: "center" }}>
            <h2
              style={{
                fontSize: "18px",
                fontWeight: "900",
                margin: 0,
                color: "#FFF",
                letterSpacing: "0.5px",
                textTransform: "uppercase",
              }}
            >
              {getPageTitle(location.pathname)}
            </h2>
          </div>


          {/* Right: Live API Engine Status */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                background:
                  apiHealth.ok === false
                    ? "rgba(239, 68, 68, 0.1)"
                    : "rgba(188, 111, 241, 0.08)",
                border:
                  apiHealth.ok === false
                    ? "1px solid rgba(239, 68, 68, 0.3)"
                    : "1px solid rgba(188, 111, 241, 0.25)",
                padding: "6px 12px",
                borderRadius: "8px",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background:
                    apiHealth.ok === false
                      ? "#EF4444"
                      : apiHealth.ok === true
                        ? "#22C55E"
                        : "#BC6FF1",
                  boxShadow:
                    apiHealth.ok === false
                      ? "0 0 8px #EF4444"
                      : apiHealth.ok === true
                        ? "0 0 8px #22C55E"
                        : "0 0 8px #BC6FF1",
                  display: "inline-block",
                }}
              />
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "800",
                  color:
                    apiHealth.ok === false
                      ? "#FCA5A5"
                      : apiHealth.ok === true
                        ? "#22C55E"
                        : "#BC6FF1",
                  fontFamily: "monospace",
                  letterSpacing: "0.5px",
                }}
              >
                {apiHealth.ok === true
                  ? `API: ONLINE${apiHealth.latencyMs !== null ? ` • ${apiHealth.latencyMs}ms` : ""}`
                  : apiHealth.ok === false
                    ? "API: STANDBY"
                    : "API: CHECKING"}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Main Content Container */}
        <main
          ref={mainRef}
          style={{
            flex: 1,
            boxSizing: "border-box",
            overflowY: location.pathname === "/copilot" ? "hidden" : "auto",
            overflowX: "hidden",
            padding: location.pathname === "/copilot" ? "0" : "16px 20px 92px",
            minWidth: 0,
            position: "relative",
            background: "transparent",
            height: location.pathname === "/copilot" ? "calc(100vh - 70px)" : "auto",
            display: location.pathname === "/copilot" ? "flex" : "block",
            flexDirection: "column",
          }}
        >
          <Outlet />
        </main>
      </div>

      <FloatingNavbar />
      </div>
    </SocketProvider>
  );
}