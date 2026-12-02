import { memo, useMemo } from "react";
import StatCard from "./StatCard";
import { ShieldCheck, AlertTriangle, ShieldAlert, Layers, Activity, Hash, Globe } from "lucide-react";
import { styles } from "../../styles/dashboardStyles";

function normalizeHost(url) {
  if (!url) return "";
  try {
    const withProto = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(withProto).hostname.toLowerCase();
  } catch {
    return String(url).replace(/^https?:\/\//i, "").split("/")[0].toLowerCase();
  }
}

function DashboardKPIs({ dashboardData, selectedScan, onSelectScan }) {
  const uniqueWebsites = useMemo(() => {
    const map = new Map();
    const candidates = [
      ...(dashboardData?.latestScans || []),
      ...(dashboardData?.targetLocations || []),
    ];
    candidates.forEach((s) => {
      if (!s?._id) return;
      const host = normalizeHost(s.host || s.targetUrl);
      if (!host) return;
      if (!map.has(host)) {
        map.set(host, { ...s, host });
      }
    });
    return Array.from(map.values());
  }, [dashboardData]);

  const activeScan = selectedScan || uniqueWebsites[0] || null;

  const computedCounts = useMemo(() => {
    const vulns = activeScan?.vulnerabilities || [];
    if (!activeScan) {
      return { critical: 0, high: 0, medium: 0, low: 0, info: 0, resolved: 0, total: 0 };
    }
    if (vulns.length > 0) {
      let critical = 0;
      let high = 0;
      let medium = 0;
      let low = 0;
      let info = 0;
      let resolved = 0;
      vulns.forEach((v) => {
        const s = (v.severity || "").toLowerCase();
        if (s === "critical") critical += 1;
        else if (s === "high") high += 1;
        else if (s === "medium") medium += 1;
        else if (s === "low") low += 1;
        else if (s === "info") info += 1;
        if ((v.status || "").toLowerCase() === "resolved") resolved += 1;
      });
      return {
        critical,
        high,
        medium,
        low,
        info,
        resolved,
        total: activeScan.totalFindings ?? vulns.length,
      };
    }
    return {
      critical: activeScan.criticalCount || 0,
      high: activeScan.highCount || 0,
      medium: activeScan.mediumCount || 0,
      low: activeScan.lowCount || 0,
      info: 0,
      resolved: 0,
      total: activeScan.totalFindings || 0,
    };
  }, [activeScan]);

  const score = activeScan?.securityScore ?? 0;
  const grade = activeScan?.grade || "N/A";
  const riskLevel = activeScan?.riskLevel || "Low";
  const scoreColor = score >= 80 ? "#22C55E" : score >= 50 ? "#F59E0B" : "#EF4444";
  const riskColor =
    riskLevel === "Critical"
      ? "#EF4444"
      : riskLevel === "High"
        ? "#F97316"
        : riskLevel === "Medium"
          ? "#FACC15"
          : "#22C55E";

  const activeHost = useMemo(() => {
    if (!activeScan?.targetUrl) return "No website scanned yet";
    try {
      return new URL(activeScan.targetUrl).hostname;
    } catch {
      return activeScan.targetUrl;
    }
  }, [activeScan]);

  return (
    <div style={{ marginBottom: "22px" }}>
      {/* Selected Website Scope Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "12px",
          padding: "10px 16px",
          borderRadius: "14px",
          background: "linear-gradient(145deg, rgba(82, 5, 123, 0.18) 0%, rgba(0, 0, 0, 0.6) 100%)",
          border: "1px solid rgba(188, 111, 241, 0.22)",
          backdropFilter: "blur(10px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
          <Globe size={16} color="#BC6FF1" />
          <span style={{ fontSize: "12px", color: "#94A3B8", fontWeight: 600 }}>
            Showing Overview For:
          </span>
          <span style={{ fontSize: "13px", color: "#FFFFFF", fontWeight: 800 }}>
            {activeHost}
          </span>
        </div>

        {uniqueWebsites.length > 0 && (
          <select
            value={uniqueWebsites.find((w) => w.host === activeHost)?._id || activeScan?._id || ""}
            onChange={(e) => {
              const found = uniqueWebsites.find((s) => s._id === e.target.value);
              if (found && onSelectScan) onSelectScan(found);
            }}
            style={{
              background: "rgba(0, 0, 0, 0.7)",
              border: "1px solid rgba(188, 111, 241, 0.35)",
              color: "#FFFFFF",
              borderRadius: "10px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              outline: "none",
              maxWidth: "280px",
            }}
          >
            {uniqueWebsites.map((s) => (
              <option key={s._id} value={s._id}>
                {s.host} ({s.securityScore ?? 0}%)
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="dashboard-kpi-grid" style={{ ...styles.gridKPI, marginBottom: 0 }}>
        <StatCard
          icon={<ShieldCheck size={18} />}
          title="Security Score"
          value={`${score}%`}
          trend={`Grade ${grade}`}
          trendColor={scoreColor}
          sparklinePath="M0 42 C40 38, 80 40, 120 28 C160 16, 200 10, 240 6"
          id="score"
        />

        <StatCard
          icon={<AlertTriangle size={18} />}
          title="Critical Issues"
          value={computedCounts.critical}
          trend={computedCounts.critical > 0 ? "Urgent" : "Clear"}
          trendColor={computedCounts.critical > 0 ? "#EF4444" : "#22C55E"}
          sparklinePath="M0 8 C40 10, 80 18, 120 28 C160 38, 200 40, 240 42"
          id="critical"
        />

        <StatCard
          icon={<ShieldAlert size={18} />}
          title="High Severity"
          value={computedCounts.high}
          trend={computedCounts.high > 0 ? "High Risk" : "Clear"}
          trendColor={computedCounts.high > 0 ? "#F97316" : "#22C55E"}
          sparklinePath="M0 38 C35 34, 70 36, 110 24 C150 12, 190 14, 240 8"
          id="high"
        />

        <StatCard
          icon={<Layers size={18} />}
          title="Medium & Low"
          value={computedCounts.medium + computedCounts.low}
          trend={`${computedCounts.medium}M • ${computedCounts.low}L`}
          trendColor="#BC6FF1"
          sparklinePath="M0 30 C30 32, 70 24, 110 22 C150 20, 190 12, 240 6"
          id="medlow"
        />

        <StatCard
          icon={<Activity size={18} />}
          title="Risk Posture"
          value={riskLevel}
          trend={activeScan?.status ? activeScan.status.toUpperCase() : "READY"}
          trendColor={riskColor}
          sparklinePath="M0 35 C40 32, 80 20, 120 24 C160 28, 200 12, 240 6"
          id="risk"
        />

        <StatCard
          icon={<Hash size={18} />}
          title="Total Findings"
          value={computedCounts.total}
          trend={computedCounts.resolved > 0 ? `${computedCounts.resolved} resolved` : `${computedCounts.info} info`}
          trendColor="#892CDC"
          sparklinePath="M0 25 C40 35, 80 18, 120 28 C160 38, 200 24, 240 22"
          id="findings"
        />
      </div>
    </div>
  );
}

export default memo(DashboardKPIs);
