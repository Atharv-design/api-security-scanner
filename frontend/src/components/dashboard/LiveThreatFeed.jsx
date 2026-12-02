import { useState, useEffect, useRef } from "react";
import api from "../../services/api";
import useSocketEvent from "../../sockets/useSocketEvent";
import { ShieldAlert, CheckCircle2, Info, RefreshCw, Activity } from "lucide-react";

function humanizeThreatLog(log) {
  const raw = String(log.text || "");
  const type = log.type || "info";

  let badge = "Update";
  let badgeBg = "rgba(188, 111, 241, 0.16)";
  let badgeColor = "#BC6FF1";

  if (type === "alert") {
    badge = "Urgent Risk";
    badgeBg = "rgba(239, 68, 68, 0.16)";
    badgeColor = "#FCA5A5";
  } else if (type === "warn") {
    badge = "Needs Attention";
    badgeBg = "rgba(249, 115, 22, 0.16)";
    badgeColor = "#FDBA74";
  } else if (type === "pass") {
    badge = "Passed";
    badgeBg = "rgba(34, 197, 94, 0.16)";
    badgeColor = "#86EFAC";
  }

  // Parse "Security Alert: Identified [critical] <Title> on endpoint: <Host>"
  const alertMatch = raw.match(/Identified\s+\[([^\]]+)\]\s+(.+?)\s+on endpoint:\s+(.+)/i);
  if (alertMatch) {
    const [, sev, title, host] = alertMatch;
    const lowerTitle = title.toLowerCase();
    let plainSummary = `Found on ${host}. Review and fix to keep your site safe.`;

    if (lowerTitle.includes(".env")) {
      plainSummary = `A secret configuration file (.env) is publicly reachable on ${host}.`;
    } else if (lowerTitle.includes(".git")) {
      plainSummary = `Source code history (.git) is exposed to the public on ${host}.`;
    } else if (lowerTitle.includes("backup") || lowerTitle.includes("database")) {
      plainSummary = `Backup or database files may be downloadable on ${host}.`;
    } else if (lowerTitle.includes("referrer")) {
      plainSummary = `Browser privacy header is missing or weak on ${host}.`;
    } else if (lowerTitle.includes("cors")) {
      plainSummary = `External websites may be allowed to read data from ${host}.`;
    } else if (lowerTitle.includes("sql") || lowerTitle.includes("xss") || lowerTitle.includes("injection")) {
      plainSummary = `Input validation weakness detected on ${host}.`;
    }

    if (sev.toLowerCase() === "critical") {
      badge = "Urgent Risk";
      badgeBg = "rgba(239, 68, 68, 0.16)";
      badgeColor = "#FCA5A5";
    } else if (sev.toLowerCase() === "high") {
      badge = "High Risk";
      badgeBg = "rgba(249, 115, 22, 0.16)";
      badgeColor = "#FDBA74";
    }

    return { title: title.trim(), summary: plainSummary, badge, badgeBg, badgeColor };
  }

  return {
    title: badge === "Passed" ? "Security Check Completed" : "Scan Activity",
    summary: raw,
    badge,
    badgeBg,
    badgeColor,
  };
}

export default function LiveThreatFeed({ activeHost = "" }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const logContainerRef = useRef(null);

  const visibleLogs = activeHost
    ? logs.filter((l) => String(l.text || "").toLowerCase().includes(activeHost.toLowerCase()))
    : logs;

  useEffect(() => {
    let cancelled = false;
    api
      .get("/dashboard/activity-logs")
      .then((res) => {
        if (!cancelled) setLogs(res.data.logs || []);
      })
      .catch(() => {
        if (!cancelled) setLogs([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const refreshTimer = setInterval(() => {
      api
        .get("/dashboard/activity-logs")
        .then((res) => {
          if (!cancelled) setLogs(res.data.logs || []);
        })
        .catch(() => {});
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(refreshTimer);
    };
  }, []);

  useSocketEvent("scan:started", (data) => {
    setLogs((prev) => [
      ...prev.slice(-24),
      {
        id: `start-${Date.now()}`,
        time: new Date().toTimeString().split(" ")[0],
        type: "info",
        text: `Started security check for ${data?.targetUrl || data?.scanId || "your website"}`,
      },
    ]);
  });

  useSocketEvent("scan:completed", (data) => {
    setLogs((prev) => [
      ...prev.slice(-24),
      {
        id: `done-${Date.now()}`,
        time: new Date().toTimeString().split(" ")[0],
        type: (data?.summary?.criticalCount || 0) > 0 ? "alert" : "pass",
        text: `Finished check: ${data?.summary?.totalFindings ?? 0} issues found (Score ${data?.summary?.securityScore ?? 0}%)`,
      },
    ]);
  });

  useSocketEvent("scan:failed", (data) => {
    setLogs((prev) => [
      ...prev.slice(-24),
      {
        id: `fail-${Date.now()}`,
        time: new Date().toTimeString().split(" ")[0],
        type: "warn",
        text: `Could not finish scan: ${data?.reason || "Connection interrupted"}`,
      },
    ]);
  });

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const getIcon = (type) => {
    if (type === "alert") return <ShieldAlert size={14} color="#EF4444" style={{ flexShrink: 0 }} />;
    if (type === "warn") return <ShieldAlert size={14} color="#F97316" style={{ flexShrink: 0 }} />;
    if (type === "pass") return <CheckCircle2 size={14} color="#22C55E" style={{ flexShrink: 0 }} />;
    return <Info size={14} color="#BC6FF1" style={{ flexShrink: 0 }} />;
  };

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "320px",
          background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.65) 100%)",
          borderRadius: "20px",
          border: "1px solid rgba(188, 111, 241, 0.2)",
        }}
      >
        <RefreshCw style={{ width: "22px", height: "22px", color: "#BC6FF1", animation: "spin 1s linear infinite" }} />
      </div>
    );
  }

  return (
    <div
      style={{
        background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.65) 100%)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(188, 111, 241, 0.2)",
        borderRadius: "20px",
        padding: "16px",
        height: "320px",
        display: "flex",
        flexDirection: "column",
        boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid rgba(188, 111, 241, 0.12)",
          paddingBottom: "8px",
          marginBottom: "10px",
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: "14px",
            fontWeight: "800",
            color: "#FFF",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Activity size={15} style={{ color: "#BC6FF1" }} />
          Security Activity Summary
        </h3>

        <span
          style={{
            fontSize: "10px",
            fontWeight: "700",
            color: "#BC6FF1",
            background: "rgba(137, 44, 220, 0.2)",
            padding: "2px 8px",
            borderRadius: "999px",
            border: "1px solid rgba(188, 111, 241, 0.28)",
          }}
        >
          Live Updates
        </span>
      </div>

      {/* Human-readable event list */}
      <div
        ref={logContainerRef}
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          paddingRight: "4px",
        }}
      >
        {visibleLogs.length === 0 ? (
          <div style={{ color: "#94A3B8", fontSize: "12.5px", textAlign: "center", margin: "auto" }}>
            {activeHost
              ? `No recent security alerts for ${activeHost}.`
              : "No recent security alerts. Start a scan to see plain-English updates here."}
          </div>
        ) : (
          visibleLogs.map((log) => {
            const parsed = humanizeThreatLog(log);
            return (
              <div
                key={log.id}
                style={{
                  padding: "9px 11px",
                  borderRadius: "12px",
                  background: "rgba(0, 0, 0, 0.42)",
                  border: "1px solid rgba(188, 111, 241, 0.12)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                    {getIcon(log.type)}
                    <span style={{ fontSize: "12px", fontWeight: 700, color: "#FFFFFF", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {parsed.title}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: "999px",
                        background: parsed.badgeBg,
                        color: parsed.badgeColor,
                      }}
                    >
                      {parsed.badge}
                    </span>
                    <span style={{ fontSize: "10px", color: "#64748B" }}>{log.time}</span>
                  </div>
                </div>
                <div style={{ fontSize: "11.5px", color: "#CBD5E1", lineHeight: 1.4, paddingLeft: "20px" }}>
                  {parsed.summary}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
