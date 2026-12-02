import React, { useState, useEffect } from "react";
import {
  Globe,
  Search,
  Filter,
  Download,
  Upload,
  ShieldAlert,
  Layers,
  Ghost,
  Lock,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  PlusCircle,
  Zap,
  Play,
  ArrowLeft,
  Server,
  Activity,
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";
import EndpointInspectorDrawer from "../components/inventory/EndpointInspectorDrawer";
import SpecImportModal from "../components/inventory/SpecImportModal";
import WebsiteFavicon from "../components/inventory/WebsiteFavicon";

export default function ApiInventoryPage() {
  const [stats, setStats] = useState(null);
  const [targets, setTargets] = useState([]);
  const [selectedTargetHost, setSelectedTargetHost] = useState(null); // null means Target Cards Grid mode

  const [endpoints, setEndpoints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  // Quick Action Target Scanner State
  const [targetUrlInput, setTargetUrlInput] = useState("");
  const [scanningTarget, setScanningTarget] = useState(false);

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [targetSearch, setTargetSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const fetchInventoryData = async () => {
    setLoading(true);
    try {
      const [statsRes, targetsRes] = await Promise.all([
        api.get("/inventory/stats", { params: { host: selectedTargetHost || undefined } }),
        api.get("/inventory/targets"),
      ]);

      if (statsRes.data?.success) {
        setStats(statsRes.data.stats);
      }
      if (targetsRes.data?.success) {
        setTargets(targetsRes.data.targets || []);
      }

      // Fetch endpoints if a target host is selected
      if (selectedTargetHost) {
        let filterParams = { search: searchTerm, host: selectedTargetHost, page: pagination.page, limit: pagination.limit };
        
        if (activeFilter === "Verified APIs Only") {
          filterParams.verifiedOnly = true;
        } else if (["REST API", "GraphQL", "WebSocket", "SSE Stream", "gRPC-Web", "WebHook", "SOAP API", "Web Page", "Sitemap", "Static Asset"].includes(activeFilter)) {
          filterParams.resourceType = activeFilter;
        } else if (activeFilter === "Shadow APIs") {
          filterParams.status = "Shadow API";
        } else if (activeFilter === "High Risk") {
          filterParams.riskScore = "High";
        } else if (activeFilter === "Public") {
          filterParams.authType = "Public / Unauthenticated";
        }

        const endpointsRes = await api.get("/inventory", { params: filterParams });
        if (endpointsRes.data?.success) {
          setEndpoints(endpointsRes.data.endpoints || []);
          if (endpointsRes.data.pagination) {
            setPagination(endpointsRes.data.pagination);
          }
        }
      }
    } catch (err) {
      console.error("[ApiInventoryPage] Fetch failed:", err);
      toast.error("Failed to load live API inventory data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryData();
  }, [selectedTargetHost, searchTerm, activeFilter, pagination.page]);

  // Direct Scan Target URL Handler
  const handleScanTargetSubmit = async (e) => {
    e.preventDefault();
    if (!targetUrlInput.trim()) {
      toast.error("Please enter a valid target website URL (e.g. https://api.target.com)");
      return;
    }

    setScanningTarget(true);
    const toastId = toast.loading(`Scanning ${targetUrlInput} & extracting API endpoints...`);
    try {
      const res = await api.post("/inventory/scan-target", { targetUrl: targetUrlInput });
      if (res.data?.success) {
        toast.dismiss(toastId);
        toast.success(`Discovered & ingested ${res.data.count} endpoints from ${res.data.host}!`);
        setTargetUrlInput("");
        setSelectedTargetHost(res.data.host);
        fetchInventoryData();
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(err.response?.data?.error || "Target URL scan failed.");
    } finally {
      setScanningTarget(false);
    }
  };

  const handleExportOpenApi = async () => {
    const toastId = toast.loading("Generating OpenAPI 3.0 specification...");
    try {
      const res = await api.get("/inventory/export", {
        params: { host: selectedTargetHost || undefined },
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `OpenAPI_Discovered_Inventory_${Date.now()}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.dismiss(toastId);
      toast.success("Downloaded OpenAPI 3.0 specification!");
    } catch (err) {
      toast.dismiss(toastId);
      toast.error("Failed to export OpenAPI specification.");
    }
  };

  const getMethodStyle = (method) => {
    switch ((method || "").toUpperCase()) {
      case "GET":
        return { bg: "rgba(56, 189, 248, 0.14)", color: "#38BDF8", border: "rgba(56, 189, 248, 0.35)", shadow: "none" };
      case "POST":
        return { bg: "rgba(52, 211, 153, 0.14)", color: "#34D399", border: "rgba(52, 211, 153, 0.35)", shadow: "none" };
      case "PUT":
        return { bg: "rgba(245, 158, 11, 0.14)", color: "#FBBF24", border: "rgba(245, 158, 11, 0.35)", shadow: "none" };
      case "DELETE":
        return { bg: "rgba(248, 113, 113, 0.14)", color: "#F87171", border: "rgba(248, 113, 113, 0.35)", shadow: "none" };
      case "PATCH":
        return { bg: "rgba(192, 132, 252, 0.14)", color: "#C084FC", border: "rgba(192, 132, 252, 0.35)", shadow: "none" };
      case "WS":
        return { bg: "rgba(236, 72, 153, 0.14)", color: "#EC4899", border: "rgba(236, 72, 153, 0.35)", shadow: "none" };
      case "OPTIONS":
        return { bg: "rgba(129, 140, 248, 0.14)", color: "#818CF8", border: "rgba(129, 140, 248, 0.35)", shadow: "none" };
      default:
        return { bg: "rgba(148, 163, 184, 0.14)", color: "#94A3B8", border: "rgba(148, 163, 184, 0.35)", shadow: "none" };
    }
  };

  const getRiskStyle = (risk) => {
    switch ((risk || "").toLowerCase()) {
      case "critical":
        return { bg: "rgba(239, 68, 68, 0.18)", color: "#F87171", border: "rgba(239, 68, 68, 0.35)" };
      case "high":
        return { bg: "rgba(249, 115, 22, 0.18)", color: "#FB923C", border: "rgba(249, 115, 22, 0.35)" };
      case "medium":
        return { bg: "rgba(234, 179, 8, 0.18)", color: "#FACC15", border: "rgba(234, 179, 8, 0.35)" };
      case "low":
        return { bg: "rgba(59, 130, 246, 0.18)", color: "#60A5FA", border: "rgba(59, 130, 246, 0.35)" };
      default:
        return { bg: "rgba(16, 185, 129, 0.18)", color: "#34D399", border: "rgba(16, 185, 129, 0.35)" };
    }
  };

  const getResourceTypeBadge = (type, isVerified) => {
    switch (type) {
      case "REST API":
        return { bg: "rgba(52,211,153,0.12)", color: "#34D399", label: "REST API", border: "rgba(52,211,153,0.3)" };
      case "GraphQL":
        return { bg: "rgba(192,132,252,0.12)", color: "#C084FC", label: "GraphQL", border: "rgba(192,132,252,0.3)" };
      case "WebSocket":
        return { bg: "rgba(56,189,248,0.12)", color: "#38BDF8", label: "WebSocket", border: "rgba(56,189,248,0.3)" };
      case "SSE Stream":
        return { bg: "rgba(236,72,153,0.12)", color: "#F472B6", label: "SSE Stream", border: "rgba(236,72,153,0.3)" };
      case "gRPC-Web":
        return { bg: "rgba(14,165,233,0.12)", color: "#38BDF8", label: "gRPC-Web", border: "rgba(14,165,233,0.3)" };
      case "WebHook":
        return { bg: "rgba(245,158,11,0.12)", color: "#FBBF24", label: "WebHook", border: "rgba(245,158,11,0.3)" };
      case "SOAP API":
        return { bg: "rgba(167,139,250,0.12)", color: "#A78BFA", label: "SOAP API", border: "rgba(167,139,250,0.3)" };
      case "Web Page":
        return { bg: "rgba(148,163,184,0.08)", color: "#94A3B8", label: "Web Page", border: "rgba(148,163,184,0.18)" };
      case "Sitemap":
        return { bg: "rgba(249,115,22,0.12)", color: "#F97316", label: "Sitemap", border: "rgba(249,115,22,0.3)" };
      case "Static Asset":
        return { bg: "rgba(51,65,85,0.3)", color: "#CBD5E1", label: "Static Asset", border: "rgba(51,65,85,0.4)" };
      default:
        return { bg: "rgba(52,211,153,0.12)", color: "#34D399", label: "REST API", border: "rgba(52,211,153,0.3)" };
    }
  };

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "20px" }}>
      
      {/* Header Title & Actions */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {selectedTargetHost && (
              <button
                onClick={() => setSelectedTargetHost(null)}
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#94A3B8",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <ArrowLeft size={14} /> Back to Website Targets
              </button>
            )}
            <h2 style={{ fontSize: "22px", fontWeight: "900", color: "#FFF", letterSpacing: "0.5px", margin: 0 }}>
              {selectedTargetHost ? `API Catalog: ${selectedTargetHost}` : "API Inventory & Asset Catalog"}
            </h2>
          </div>
          <p style={{ color: "#64748B", fontSize: "13px", margin: "4px 0 0 0" }}>
            {selectedTargetHost
              ? `Displaying discovered endpoints for ${selectedTargetHost}`
              : "Scanned Website Target Directory — Grouped by Target Host"}
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px" }}>
          <button
            onClick={() => setIsImportModalOpen(true)}
            style={{
              background: "rgba(82, 5, 123, 0.2)",
              border: "1px solid rgba(188, 111, 241, 0.3)",
              color: "#FFF",
              padding: "9px 16px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: "700",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Upload size={15} color="#BC6FF1" /> Import Spec
          </button>

          <button
            onClick={handleExportOpenApi}
            style={{
              background: "linear-gradient(135deg, #52057B, #892CDC, #BC6FF1)",
              border: "1px solid rgba(188, 111, 241, 0.45)",
              color: "#FFF",
              padding: "9px 18px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: "700",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 16px rgba(137, 44, 220, 0.35)",
            }}
          >
            <Download size={15} /> Export OpenAPI 3.0
          </button>
        </div>
      </div>

      {/* Target Discovery Scanner Bar */}
      <form
        onSubmit={handleScanTargetSubmit}
        style={{
          background: "linear-gradient(145deg, rgba(82, 5, 123, 0.16) 0%, rgba(0, 0, 0, 0.72) 100%)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid rgba(188, 111, 241, 0.28)",
          borderRadius: "18px",
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "18px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "rgba(137, 44, 220, 0.18)", border: "1px solid rgba(188, 111, 241, 0.35)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Zap size={22} color="#BC6FF1" />
        </div>

        <div style={{ flex: 1, minWidth: "240px", display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ fontSize: "11px", fontWeight: "900", color: "#BC6FF1", textTransform: "uppercase", letterSpacing: "0.8px" }}>
            Direct Target Endpoint Discovery Scanner
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              background: "rgba(0, 0, 0, 0.65)",
              border: "1px solid rgba(188, 111, 241, 0.22)",
              borderRadius: "10px",
              padding: "10px 14px",
              transition: "border-color 0.2s ease, box-shadow 0.2s ease",
            }}
          >
            <Globe size={16} color="#BC6FF1" />
            <input
              type="url"
              value={targetUrlInput}
              onChange={(e) => setTargetUrlInput(e.target.value)}
              placeholder="Enter website URL to scan (e.g. https://api.target.com)..."
              disabled={scanningTarget}
              style={{
                width: "100%",
                background: "transparent",
                border: "none",
                color: "#FFFFFF",
                fontSize: "13.5px",
                fontWeight: "600",
                fontFamily: "monospace",
                outline: "none",
              }}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={scanningTarget}
          className="queue-card-hover"
          style={{
            background: "linear-gradient(135deg, #52057B, #892CDC, #BC6FF1)",
            border: "1px solid rgba(188, 111, 241, 0.45)",
            color: "#FFF",
            padding: "12px 24px",
            borderRadius: "12px",
            fontSize: "13px",
            fontWeight: "900",
            cursor: scanningTarget ? "wait" : "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
            alignSelf: "flex-end",
            boxShadow: "0 4px 18px rgba(137, 44, 220, 0.35)",
          }}
        >
          {scanningTarget ? (
            <>
              <RefreshCw size={15} style={{ animation: "spin 1.5s linear infinite" }} /> Scanning JS & APIs...
            </>
          ) : (
            <>
              <Play size={15} fill="currentColor" /> Scan & Ingest
            </>
          )}
        </button>
      </form>

      {/* KPI Stats HUD */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        
        <div style={{ background: "linear-gradient(145deg, rgba(82, 5, 123, 0.16) 0%, rgba(0, 0, 0, 0.65) 100%)", border: "1px solid rgba(188, 111, 241, 0.22)", borderRadius: "16px", padding: "18px", backdropFilter: "blur(10px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#94A3B8", textTransform: "uppercase" }}>Total Discovered APIs</span>
            <Globe size={18} color="#BC6FF1" />
          </div>
          <div style={{ fontSize: "28px", fontWeight: "900", color: "#FFF", marginTop: "8px" }}>
            {stats ? stats.totalEndpoints : "—"}
          </div>
          <div style={{ fontSize: "11px", color: "#BC6FF1", marginTop: "4px", fontWeight: "600" }}>
            Auto-synced from scanner telemetry
          </div>
        </div>

        <div style={{ background: "linear-gradient(145deg, rgba(239, 68, 68, 0.1) 0%, rgba(0, 0, 0, 0.65) 100%)", border: "1px solid rgba(239, 68, 68, 0.25)", borderRadius: "16px", padding: "18px", backdropFilter: "blur(10px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#94A3B8", textTransform: "uppercase" }}>Shadow APIs Detected</span>
            <Ghost size={18} color="#EF4444" />
          </div>
          <div style={{ fontSize: "28px", fontWeight: "900", color: "#EF4444", marginTop: "8px" }}>
            {stats ? stats.shadowApis : "—"}
          </div>
          <div style={{ fontSize: "11px", color: "#FCA5A5", marginTop: "4px", fontWeight: "600" }}>
            Undocumented endpoints exposed
          </div>
        </div>

        <div style={{ background: "linear-gradient(145deg, rgba(234, 179, 8, 0.08) 0%, rgba(0, 0, 0, 0.65) 100%)", border: "1px solid rgba(234, 179, 8, 0.22)", borderRadius: "16px", padding: "18px", backdropFilter: "blur(10px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#94A3B8", textTransform: "uppercase" }}>Public / Unauthenticated</span>
            <Lock size={18} color="#EAB308" />
          </div>
          <div style={{ fontSize: "28px", fontWeight: "900", color: "#EAB308", marginTop: "8px" }}>
            {stats ? `${stats.publicPercent}%` : "—"}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "4px" }}>
            {stats ? `${stats.publicUnauthenticated} public endpoints` : "—"}
          </div>
        </div>

        <div style={{ background: "linear-gradient(145deg, rgba(249, 115, 22, 0.1) 0%, rgba(0, 0, 0, 0.65) 100%)", border: "1px solid rgba(249, 115, 22, 0.25)", borderRadius: "16px", padding: "18px", backdropFilter: "blur(10px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#94A3B8", textTransform: "uppercase" }}>High / Critical Risk</span>
            <ShieldAlert size={18} color="#F97316" />
          </div>
          <div style={{ fontSize: "28px", fontWeight: "900", color: "#F97316", marginTop: "8px" }}>
            {stats ? stats.highRiskTotal : "—"}
          </div>
          <div style={{ fontSize: "11px", color: "#FDBA74", marginTop: "4px", fontWeight: "600" }}>
            {stats ? `${stats.piiEndpointsCount} endpoints handle PII` : "—"}
          </div>
        </div>

      </div>

      {/* Domain-First Hierarchy: Target Website Cards Grid */}
      {!selectedTargetHost ? (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "14px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "800", color: "#E2E8F0", textTransform: "uppercase", letterSpacing: "0.5px", margin: 0 }}>
              Scanned Target Websites ({targets.length})
            </h3>

            <div style={{ position: "relative", width: "260px" }}>
              <Search size={14} color="#BC6FF1" style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }} />
              <input
                type="text"
                value={targetSearch}
                onChange={(e) => setTargetSearch(e.target.value)}
                placeholder="Filter target domains..."
                style={{
                  width: "100%",
                  background: "rgba(0, 0, 0, 0.6)",
                  border: "1px solid rgba(188, 111, 241, 0.24)",
                  borderRadius: "10px",
                  padding: "8px 12px 8px 34px",
                  color: "#FFF",
                  fontSize: "12px",
                  outline: "none",
                }}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8", fontSize: "13px" }}>
              <RefreshCw size={24} style={{ animation: "spin 1.5s linear infinite", margin: "0 auto 8px auto", color: "#BC6FF1" }} />
              Loading target website inventory...
            </div>
          ) : targets.length === 0 ? (
            <div style={{ background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.7) 100%)", border: "1px solid rgba(188, 111, 241, 0.22)", borderRadius: "16px", padding: "50px 20px", textAlign: "center", color: "#94A3B8" }}>
              <Globe size={36} color="#BC6FF1" style={{ margin: "0 auto 12px auto" }} />
              <div style={{ fontSize: "15px", fontWeight: "700", color: "#FFFFFF" }}>No Scanned Targets Yet</div>
              <div style={{ fontSize: "12px", marginTop: "4px" }}>Run a scan from the Scanner page or enter a target URL above to discover APIs.</div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: "16px" }}>
              {targets
                .filter((t) => !targetSearch.trim() || t.host.toLowerCase().includes(targetSearch.trim().toLowerCase()))
                .map((target) => {
                  const shadowRatio = target.totalEndpoints > 0 ? Math.round((target.shadowApisCount / target.totalEndpoints) * 100) : 0;
                  const displayHost = String(target.host || "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
                  const hasShadow = target.shadowApisCount > 0;
                  return (
                <div
                  key={target.host}
                  onClick={() => {
                    setSelectedTargetHost(target.host);
                    setActiveFilter("Verified APIs Only");
                    setMethodFilter("ALL");
                    setPagination((p) => ({ ...p, page: 1 }));
                  }}
                  style={{
                    background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.72) 100%)",
                    border: "1px solid rgba(188, 111, 241, 0.2)",
                    borderRadius: "16px",
                    padding: "18px 20px",
                    cursor: "pointer",
                    transition: "border-color 0.2s ease, transform 0.2s ease",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "rgba(188, 111, 241, 0.55)";
                    e.currentTarget.style.transform = "translateY(-2px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "rgba(188, 111, 241, 0.2)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  {/* Top Row: Favicon + Clean Host + Status Dot */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                      <WebsiteFavicon host={target.host} />
                      <div
                        title={target.host}
                        style={{
                          fontSize: "14px",
                          fontWeight: "700",
                          color: "#F8FAFC",
                          fontFamily: "monospace",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {displayHost}
                      </div>
                    </div>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        color: hasShadow ? "#FCA5A5" : "#86EFAC",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          width: "6px",
                          height: "6px",
                          borderRadius: "50%",
                          background: hasShadow ? "#EF4444" : "#22C55E",
                        }}
                      />
                      {hasShadow ? `${shadowRatio}% Shadow` : "Documented"}
                    </span>
                  </div>

                  {/* Middle Row: Clean Divided Metrics (No inner boxes) */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      borderTop: "1px solid rgba(188, 111, 241, 0.12)",
                      borderBottom: "1px solid rgba(188, 111, 241, 0.12)",
                      padding: "11px 0",
                    }}
                  >
                    <div style={{ paddingRight: "10px" }}>
                      <div style={{ fontSize: "10.5px", color: "#94A3B8", fontWeight: "600" }}>Endpoints</div>
                      <div style={{ fontSize: "17px", fontWeight: "800", color: "#FFFFFF", marginTop: "2px", fontVariantNumeric: "tabular-nums" }}>
                        {target.totalEndpoints}
                      </div>
                    </div>
                    <div style={{ padding: "0 12px", borderLeft: "1px solid rgba(188, 111, 241, 0.12)" }}>
                      <div style={{ fontSize: "10.5px", color: "#94A3B8", fontWeight: "600" }}>Shadow APIs</div>
                      <div style={{ fontSize: "17px", fontWeight: "800", color: hasShadow ? "#EF4444" : "#22C55E", marginTop: "2px", fontVariantNumeric: "tabular-nums" }}>
                        {target.shadowApisCount}
                      </div>
                    </div>
                    <div style={{ paddingLeft: "12px", borderLeft: "1px solid rgba(188, 111, 241, 0.12)" }}>
                      <div style={{ fontSize: "10.5px", color: "#94A3B8", fontWeight: "600" }}>PII Exposure</div>
                      <div style={{ fontSize: "17px", fontWeight: "800", color: target.piiCount > 0 ? "#FDBA74" : "#94A3B8", marginTop: "2px", fontVariantNumeric: "tabular-nums" }}>
                        {target.piiCount}
                      </div>
                    </div>
                  </div>

                  {/* Footer Row */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "11px", color: "#64748B", fontWeight: 500 }}>
                      Scanned {new Date(target.lastScannedAt).toLocaleDateString()}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", color: "#BC6FF1", fontSize: "12px", fontWeight: "700" }}>
                      Open Catalog <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
                  );
                })}
            </div>
          )}
        </div>
      ) : (
        /* Detailed Endpoint View for Selected Target */
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          {/* Target Host Telemetry Bar */}
          <div
            style={{
              background: "linear-gradient(145deg, rgba(82, 5, 123, 0.18) 0%, rgba(0, 0, 0, 0.72) 100%)",
              border: "1px solid rgba(188, 111, 241, 0.25)",
              backdropFilter: "blur(12px)",
              borderRadius: "16px",
              padding: "18px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "rgba(137, 44, 220, 0.18)", border: "1px solid rgba(188, 111, 241, 0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Globe size={22} color="#BC6FF1" />
              </div>
              <div>
                <div style={{ fontSize: "11px", fontWeight: "800", color: "#BC6FF1", textTransform: "uppercase", letterSpacing: "1px" }}>
                  Selected Target Telemetry
                </div>
                <div style={{ fontSize: "18px", fontWeight: "900", color: "#F8FAFC", fontFamily: "monospace" }}>
                  {selectedTargetHost}
                </div>
              </div>
            </div>

            {/* Quick Metrics Badges */}
            <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
              <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", padding: "8px 14px", borderRadius: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#64748B", fontWeight: "800", textTransform: "uppercase" }}>Discovered</div>
                <div style={{ fontSize: "15px", fontWeight: "900", color: "#38BDF8" }}>{stats?.totalEndpoints || pagination.total || 0}</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", padding: "8px 14px", borderRadius: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#64748B", fontWeight: "800", textTransform: "uppercase" }}>REST APIs</div>
                <div style={{ fontSize: "15px", fontWeight: "900", color: "#34D399" }}>{endpoints.filter(e => e.isVerifiedApi).length || pagination.total || 0}</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", padding: "8px 14px", borderRadius: "10px", textAlign: "center" }}>
                <div style={{ fontSize: "10px", color: "#64748B", fontWeight: "800", textTransform: "uppercase" }}>Shadow APIs</div>
                <div style={{ fontSize: "15px", fontWeight: "900", color: "#EF4444" }}>{stats?.shadowApis || 0}</div>
              </div>

              <button
                onClick={() => setSelectedTargetHost(null)}
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "#94A3B8",
                  padding: "9px 16px",
                  borderRadius: "10px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.2s ease",
                }}
              >
                <ArrowLeft size={14} /> Back to Targets Grid
              </button>
            </div>
          </div>
          
          {/* Filter & Search Toolbar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "14px",
              background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.7) 100%)",
              border: "1px solid rgba(188, 111, 241, 0.22)",
              backdropFilter: "blur(12px)",
              padding: "14px 18px",
              borderRadius: "16px",
              boxShadow: "0 8px 25px rgba(0,0,0,0.3)",
            }}
          >
            {/* Filter Pills */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {[
                  { name: "Verified APIs Only", label: "Verified APIs" },
                  { name: "ALL", label: "All" },
                  { name: "Shadow APIs", label: "Shadow APIs" },
                  { name: "High Risk", label: "High Risk" },
                  { name: "Public", label: "Unauthenticated" },
                  { name: "REST API", label: "REST API" },
                  { name: "GraphQL", label: "GraphQL" },
                  { name: "WebSocket", label: "WebSocket" },
                  { name: "WebHook", label: "WebHook" },
                  { name: "gRPC-Web", label: "gRPC-Web" },
                  { name: "SOAP API", label: "SOAP API" },
                ].map((pill) => {
                  const active = activeFilter === pill.name;
                  return (
                    <button
                      key={pill.name}
                      onClick={() => {
                        setActiveFilter(pill.name);
                        setPagination((p) => ({ ...p, page: 1 }));
                      }}
                      style={{
                        background: active
                          ? "linear-gradient(135deg, #52057B, #892CDC)"
                          : "rgba(255, 255, 255, 0.03)",
                        border: `1px solid ${active ? "#BC6FF1" : "rgba(188, 111, 241, 0.16)"}`,
                        color: active ? "#FFFFFF" : "#94A3B8",
                        boxShadow: active ? "0 0 12px rgba(137, 44, 220, 0.35)" : "none",
                        padding: "6px 13px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              {/* HTTP Method Filter Strip */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "10.5px", fontWeight: 800, color: "#64748B", textTransform: "uppercase", marginRight: "4px" }}>
                  Method:
                </span>
                {["ALL", "GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => {
                  const active = methodFilter === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethodFilter(m)}
                      style={{
                        background: active ? "rgba(188, 111, 241, 0.18)" : "transparent",
                        border: `1px solid ${active ? "rgba(188, 111, 241, 0.5)" : "rgba(255, 255, 255, 0.08)"}`,
                        color: active ? "#BC6FF1" : "#94A3B8",
                        padding: "3px 10px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Bar */}
            <div style={{ position: "relative", width: "290px" }}>
              <Search size={14} color="#BC6FF1" style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search path, params, tags..."
                style={{
                  width: "100%",
                  background: "rgba(0, 0, 0, 0.65)",
                  border: "1px solid rgba(188, 111, 241, 0.25)",
                  borderRadius: "10px",
                  padding: "9px 12px 9px 36px",
                  color: "#FFF",
                  fontSize: "12px",
                  outline: "none",
                }}
              />
            </div>

          </div>

          {/* Main Endpoints Data Table */}
          <div style={{ background: "linear-gradient(145deg, rgba(82, 5, 123, 0.12) 0%, rgba(0, 0, 0, 0.72) 100%)", border: "1px solid rgba(188, 111, 241, 0.22)", backdropFilter: "blur(12px)", borderRadius: "16px", overflow: "hidden", boxShadow: "0 10px 35px rgba(0,0,0,0.4)" }}>
            
            {loading ? (
              <div style={{ padding: "50px", textAlign: "center", color: "#64748B", fontSize: "13px" }}>
                <RefreshCw size={26} style={{ animation: "spin 1.5s linear infinite", margin: "0 auto 10px auto" }} />
                Fetching endpoint catalog for {selectedTargetHost}...
              </div>
            ) : endpoints.length === 0 ? (
              <div style={{ padding: "60px 20px", textAlign: "center", color: "#64748B" }}>
                <Layers size={40} color="#334155" style={{ margin: "0 auto 12px auto" }} />
                <div style={{ fontSize: "15px", fontWeight: "700", color: "#94A3B8" }}>No Endpoints Match Filter</div>
                <div style={{ fontSize: "12px", marginTop: "4px" }}>Try clearing search or selecting a different filter pill.</div>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                  <thead>
                    <tr style={{ background: "rgba(82, 5, 123, 0.14)", color: "#94A3B8", borderBottom: "1px solid rgba(188, 111, 241, 0.16)", fontSize: "10.5px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.7px" }}>
                      <th style={{ padding: "12px 18px" }}>Method</th>
                      <th style={{ padding: "12px 18px" }}>Endpoint Path</th>
                      <th style={{ padding: "12px 18px" }}>Type</th>
                      <th style={{ padding: "12px 18px" }}>Confidence</th>
                      <th style={{ padding: "12px 18px" }}>Auth Scheme</th>
                      <th style={{ padding: "12px 18px" }}>Sensitivity</th>
                      <th style={{ padding: "12px 18px" }}>Risk</th>
                      <th style={{ padding: "12px 18px", textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {endpoints
                      .filter((ep) => methodFilter === "ALL" || (ep.method || "").toUpperCase() === methodFilter)
                      .map((ep) => {
                      const mStyle = getMethodStyle(ep.method);
                      const rStyle = getRiskStyle(ep.riskScore);
                      const resBadge = getResourceTypeBadge(ep.resourceType || "REST API", ep.isVerifiedApi);
                      const confidence = ep.confidenceScore || (ep.isVerifiedApi ? 95 : 60);
                      const confidenceTier = confidence >= 90 ? "Verified" : confidence >= 75 ? "High" : "Moderate";
                      const isPublicAuth = ep.authType === "Public / Unauthenticated";
                      const riskLabel = ep.riskScore ? ep.riskScore.charAt(0).toUpperCase() + ep.riskScore.slice(1).toLowerCase() : "Low";

                      return (
                        <tr
                          key={ep._id}
                          onClick={() => setSelectedEndpoint(ep)}
                          style={{
                            borderBottom: "1px solid rgba(188, 111, 241, 0.08)",
                            cursor: "pointer",
                            transition: "background 0.15s ease",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(137, 44, 220, 0.08)")}
                          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                        >
                          {/* Method */}
                          <td style={{ padding: "13px 18px", whiteSpace: "nowrap" }}>
                            <span
                              style={{
                                fontSize: "10.5px",
                                fontWeight: "800",
                                fontFamily: "monospace",
                                color: mStyle.color,
                                background: mStyle.bg,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                letterSpacing: "0.4px",
                                display: "inline-block",
                                minWidth: "54px",
                                textAlign: "center",
                              }}
                            >
                              {ep.method}
                            </span>
                          </td>

                          {/* Path & Host */}
                          <td style={{ padding: "13px 18px" }}>
                            <div style={{ fontFamily: "monospace", fontWeight: "700", color: "#F8FAFC", fontSize: "13px", letterSpacing: "0.15px" }}>
                              {ep.path}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748B", fontFamily: "monospace", marginTop: "2px", display: "flex", gap: "8px", alignItems: "center" }}>
                              <span>{ep.host}</span>
                              {ep.detectedBy && ep.detectedBy.length > 0 && (
                                <span style={{ color: "#94A3B8", fontSize: "10.5px", fontFamily: "sans-serif" }}>
                                  • {ep.detectedBy.join(", ")}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Resource Type (Clean inline dot + text) */}
                          <td style={{ padding: "13px 18px", whiteSpace: "nowrap" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "600", color: "#CBD5E1" }}>
                              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: resBadge.color, flexShrink: 0 }} />
                              {resBadge.label}
                            </span>
                          </td>

                          {/* Confidence (Mature tabular score + label, no chunky bar) */}
                          <td style={{ padding: "13px 18px", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", alignItems: "baseline", gap: "6px", fontVariantNumeric: "tabular-nums" }}>
                              <span style={{ fontSize: "12.5px", fontWeight: "700", color: confidence >= 90 ? "#86EFAC" : confidence >= 75 ? "#E2E8F0" : "#FCD34D" }}>
                                {confidence}%
                              </span>
                              <span style={{ fontSize: "10.5px", color: "#64748B", fontWeight: "600" }}>
                                {confidenceTier}
                              </span>
                            </div>
                          </td>

                          {/* Auth Scheme (Clean icon + text) */}
                          <td style={{ padding: "13px 18px", whiteSpace: "nowrap" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "12px",
                                fontWeight: "600",
                                color: isPublicAuth ? "#FCD34D" : "#86EFAC",
                              }}
                            >
                              <Lock size={12} style={{ opacity: 0.85 }} />
                              {isPublicAuth ? "Public" : ep.authType}
                            </span>
                          </td>

                          {/* Sensitivity (Clean dot-separated tags, no orange boxes) */}
                          <td style={{ padding: "13px 18px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", fontSize: "11.5px", fontWeight: "600" }}>
                              {(ep.dataSensitivity || ["Public"]).map((tag, i, arr) => {
                                const isSensitive = /pii|auth|token|secret|payment|pci/i.test(tag);
                                return (
                                  <span
                                    key={i}
                                    style={{
                                      color: isSensitive ? "#FDBA74" : "#94A3B8",
                                    }}
                                  >
                                    {tag}{i < arr.length - 1 ? " ·" : ""}
                                  </span>
                                );
                              })}
                            </div>
                          </td>

                          {/* Risk Tier (Clean severity dot + text) */}
                          <td style={{ padding: "13px 18px", whiteSpace: "nowrap" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: "700", color: rStyle.color }}>
                              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: rStyle.color }} />
                              {riskLabel}
                            </span>
                          </td>

                          {/* Action (Clean ghost link) */}
                          <td style={{ padding: "13px 18px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEndpoint(ep);
                              }}
                              style={{
                                background: "transparent",
                                border: "none",
                                color: "#BC6FF1",
                                padding: "4px 6px",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                              }}
                            >
                              Inspect <ChevronRight size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", background: "rgba(255,255,255,0.02)", borderTop: "1px solid rgba(255,255,255,0.08)", flexWrap: "wrap", gap: "14px" }}>
              <div style={{ fontSize: "12.5px", color: "#94A3B8", fontWeight: "600" }}>
                Showing <strong style={{ color: "#FFF" }}>{pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1}</strong> to <strong style={{ color: "#FFF" }}>{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong style={{ color: "#F97316" }}>{pagination.total.toLocaleString()}</strong> Endpoints
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                {/* Page Size Selector */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#94A3B8" }}>
                  <span>Show:</span>
                  <select
                    value={pagination.limit}
                    onChange={(e) => setPagination((p) => ({ ...p, limit: Number(e.target.value), page: 1 }))}
                    style={{
                      background: "#030712",
                      border: "1px solid rgba(255,255,255,0.15)",
                      color: "#FFF",
                      padding: "5px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      outline: "none",
                      cursor: "pointer",
                    }}
                  >
                    <option value={15}>15 per page</option>
                    <option value={50}>50 per page</option>
                    <option value={100}>100 per page</option>
                    <option value={250}>250 per page</option>
                    <option value={500}>500 per page</option>
                    <option value={5000}>ALL (Show 5,000)</option>
                  </select>
                </div>

                {/* Navigation Buttons */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => setPagination((p) => ({ ...p, page: 1 }))}
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: pagination.page <= 1 ? "#475569" : "#FFF",
                      padding: "6px 11px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: pagination.page <= 1 ? "not-allowed" : "pointer",
                    }}
                  >
                    « First
                  </button>

                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: pagination.page <= 1 ? "#475569" : "#FFF",
                      padding: "6px 13px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: pagination.page <= 1 ? "not-allowed" : "pointer",
                    }}
                  >
                    ‹ Prev
                  </button>

                  <span style={{ fontSize: "12px", color: "#F97316", fontWeight: "900", padding: "0 8px" }}>
                    Page {pagination.page} of {pagination.pages || 1}
                  </span>

                  <button
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: pagination.page >= pagination.pages ? "#475569" : "#FFF",
                      padding: "6px 13px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: pagination.page >= pagination.pages ? "not-allowed" : "pointer",
                    }}
                  >
                    Next ›
                  </button>

                  <button
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setPagination((p) => ({ ...p, page: p.pages }))}
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: pagination.page >= pagination.pages ? "#475569" : "#FFF",
                      padding: "6px 11px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: pagination.page >= pagination.pages ? "not-allowed" : "pointer",
                    }}
                  >
                    Last »
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
      <SpecImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={fetchInventoryData}
      />

      <EndpointInspectorDrawer
        endpoint={selectedEndpoint}
        onClose={() => setSelectedEndpoint(null)}
        onUpdateSuccess={fetchInventoryData}
      />

    </div>
  );
}
