import VulnerabilityPanel from "../components/dashboard/VulnerabilityPanel";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import DashboardKPIs from "../components/dashboard/DashboardKPIs";
import DashboardCharts from "../components/dashboard/DashboardCharts";
import TargetGeoMapPanel from "../components/dashboard/TargetGeoMapPanel";
import DashboardTables from "../components/dashboard/DashboardTables";
import DashboardLoading from "../components/dashboard/DashboardLoading";
import DashboardError from "../components/dashboard/DashboardError";
import useDashboard from "../hooks/useDashboard";
import { styles } from "../styles/dashboardStyles";
import { useMemo, useState } from "react";

function normalizeHost(url) {
  if (!url) return "";
  try {
    const withProto = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(withProto).hostname.toLowerCase();
  } catch {
    return String(url).replace(/^https?:\/\//i, "").split("/")[0].toLowerCase();
  }
}

export default function DashboardPage() {
  const {
    dashboardData,
    loading,
    error,
    trendRange,
    setTrendRange,
    selectedVulnerability,
    setSelectedVulnerability,
    criticalFindings,
    criticalCount,
    complianceData,
    page,
    setPage,
    pagination,
    fetchDashboard,
    handleVulnerabilityClick,

    // ✅ Hook se selectedScan le rahe hain
    selectedScan,
    setSelectedScan,
    fetchScanDetails,
  } = useDashboard();

  // ✅ Active severity filter (ye local rahega)
  const [selectedSeverity, setSelectedSeverity] = useState("all");

  const activeScan = useMemo(() => {
    return (
      selectedScan ||
      dashboardData?.latestScans?.[0] ||
      dashboardData?.targetLocations?.[0] ||
      null
    );
  }, [selectedScan, dashboardData]);

  const activeHost = useMemo(() => {
    return normalizeHost(activeScan?.host || activeScan?.targetUrl);
  }, [activeScan]);

  const selectedSeverityDistribution = useMemo(() => {
    if (!activeScan) {
      return dashboardData?.severityDistribution || {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0,
      };
    }

    const vulns = activeScan.vulnerabilities || [];
    if (vulns.length > 0) {
      const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
      vulns.forEach((v) => {
        const sev = (v.severity || "").toLowerCase();
        if (sev in counts) counts[sev] += 1;
      });
      return counts;
    }

    return {
      critical: activeScan.criticalCount || 0,
      high: activeScan.highCount || 0,
      medium: activeScan.mediumCount || 0,
      low: activeScan.lowCount || 0,
      info: activeScan.infoCount || 0,
    };
  }, [activeScan, dashboardData]);

  const selectedCriticalFindings = useMemo(() => {
    if (!activeScan) return criticalFindings;

    const vulns = activeScan.vulnerabilities || [];
    if (vulns.length > 0) {
      return vulns
        .filter((v) => {
          const sev = (v.severity || "").toLowerCase();
          return sev === "critical" || sev === "high";
        })
        .sort((a, b) => {
          const rank = (s) => ((s || "").toLowerCase() === "critical" ? 0 : 1);
          return rank(a.severity) - rank(b.severity);
        });
    }

    if (!activeHost) return criticalFindings;
    return criticalFindings.filter(
      (f) => normalizeHost(f.targetUrl) === activeHost,
    );
  }, [activeScan, activeHost, criticalFindings]);

  const selectedCriticalCount = useMemo(() => {
    if (!activeScan) return criticalCount;
    const vulns = activeScan.vulnerabilities || [];
    if (vulns.length > 0) {
      return vulns.filter(
        (v) => (v.severity || "").toLowerCase() === "critical",
      ).length;
    }
    return activeScan.criticalCount ?? 0;
  }, [activeScan, criticalCount]);

  const selectedSecurityTrend = useMemo(() => {
    if (!activeScan) return dashboardData?.securityTrend || [];

    const matchingScans = (dashboardData?.latestScans || [])
      .filter((s) => normalizeHost(s.targetUrl) === activeHost)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((s) => ({
        date: s.createdAt,
        score: Math.max(0, Math.min(100, Math.round(s.securityScore ?? 0))),
      }));

    if (matchingScans.length >= 2) {
      return matchingScans;
    }

    const basePoint = matchingScans[0] || {
      date: activeScan.createdAt || activeScan.lastScannedAt || new Date().toISOString(),
      score: Math.max(0, Math.min(100, Math.round(activeScan.securityScore ?? 0))),
    };
    const prevDate = new Date(new Date(basePoint.date).getTime() - 24 * 60 * 60 * 1000).toISOString();
    return [{ date: prevDate, score: basePoint.score }, basePoint];
  }, [activeScan, activeHost, dashboardData]);

  if (loading) {
    return <DashboardLoading />;
  }

  if (error || !dashboardData) {
    return <DashboardError error={error} onRetry={fetchDashboard} />;
  }

  return (
    <div style={styles.container}>
      {/* Degraded / Offline Banner */}
      {dashboardData?.isOffline && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "linear-gradient(90deg, rgba(245,158,11,0.15), rgba(239,68,68,0.15))",
          border: "1px solid rgba(245,158,11,0.3)", borderRadius: "10px",
          padding: "10px 16px", marginBottom: "16px", color: "#FCD34D", fontSize: "13px",
          boxShadow: "0 0 15px rgba(245,158,11,0.1)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "16px" }}>⚠️</span>
            <span><strong>Offline / Degraded Mode:</strong> Backend server is spinning up or unreachable. Displaying cached workspace view.</span>
          </div>
          <button
            onClick={() => fetchDashboard(page)}
            style={{
              background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)",
              color: "#FDE68A", borderRadius: "6px", padding: "4px 12px",
              cursor: "pointer", fontSize: "12px", fontWeight: "700",
              transition: "all 0.2s ease"
            }}
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Header */}
      <DashboardHeader dashboardData={dashboardData} />


      {/* KPI Cards */}
      <DashboardKPIs
        dashboardData={dashboardData}
        selectedScan={selectedScan}
        onSelectScan={(scan) => {
          setSelectedScan(scan);
          fetchScanDetails(scan._id);
        }}
      />

      {/* Charts Section */}
      <DashboardCharts
        securityTrend={selectedSecurityTrend}
        severityDistribution={selectedSeverityDistribution}
        trendRange={trendRange}
        setTrendRange={setTrendRange}
        criticalCount={selectedCriticalCount}
        criticalFindings={selectedCriticalFindings}
      />

      <TargetGeoMapPanel
        targetLocations={dashboardData.targetLocations || []}
        activeHost={activeHost}
      />

      {/* Tables Section */}
      <DashboardTables
        latestScans={dashboardData.latestScans}
        criticalFindings={selectedCriticalFindings}
        handleVulnerabilityClick={handleVulnerabilityClick}
        complianceOverview={dashboardData.complianceOverview}
        complianceData={complianceData}
        page={page}
        setPage={setPage}
        pagination={pagination}

        selectedScan={selectedScan}
        setSelectedScan={setSelectedScan}
        fetchScanDetails={fetchScanDetails}

        selectedSeverity={selectedSeverity}
        setSelectedSeverity={setSelectedSeverity}
        activeHost={activeHost}
      />

      {/* Vulnerability Panel */}
      <VulnerabilityPanel
        vulnerability={selectedVulnerability}
        onClose={() => setSelectedVulnerability(null)}
      />
    </div>
  );
}