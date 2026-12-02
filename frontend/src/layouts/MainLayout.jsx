import { useEffect, useRef } from "react";
import FloatingNavbar from "../components/layouts/FloatingNavbar";
import { FlightAirportMap } from "@/components/ui/flightcn-flight-airport";
import { Outlet, useLocation } from "react-router-dom";
import SocketProvider from "../sockets/SocketProvider";
import useSocketEvent from "../sockets/useSocketEvent";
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

  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const root = document.getElementById("root");
    if (root) root.scrollTop = 0;
    if (mainRef.current) mainRef.current.scrollTop = 0;
    if (layoutRef.current) layoutRef.current.scrollTop = 0;
  }, [location.pathname]);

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

      {/* Main Content Container */}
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
        <FloatingNavbar />

        {/* Scrollable Main Content Container */}
        <main
          ref={mainRef}
          style={{
            flex: 1,
            boxSizing: "border-box",
            overflowY: location.pathname === "/copilot" ? "hidden" : "auto",
            overflowX: "hidden",
            padding: location.pathname === "/copilot" ? "76px 0 0" : "80px 20px 24px",
            minWidth: 0,
            position: "relative",
            background: "transparent",
            height: location.pathname === "/copilot" ? "100vh" : "auto",
            display: location.pathname === "/copilot" ? "flex" : "block",
            flexDirection: "column",
          }}
        >
          <Outlet />
        </main>
      </div>
      </div>
    </SocketProvider>
  );
}