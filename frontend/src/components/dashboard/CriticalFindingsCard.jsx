import { memo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import toast from "react-hot-toast";
import { styles } from "../../styles/dashboardStyles";
import { formatDate, getStatus } from "../../utils/dashboardUtils";

function CriticalFindingsCard({
  selectedScan,
  selectedSeverity,
  setSelectedSeverity,
  handleVulnerabilityClick,
}) {
  const navigate = useNavigate();
  const [statusOverrides, setStatusOverrides] = useState({});

  const cycleStatus = async (e, item) => {
    e.stopPropagation();
    const current = (statusOverrides[item._id] || item.status || "open").toLowerCase();
    const next = current === "open" ? "in_progress" : current === "in_progress" ? "resolved" : "open";
    setStatusOverrides((prev) => ({ ...prev, [item._id]: next }));
    try {
      await api.patch(`/vulnerabilities/${item._id}/status`, { status: next });
      toast.success(`Marked as ${next.replace("_", " ")}`);
    } catch {
      setStatusOverrides((prev) => ({ ...prev, [item._id]: current }));
      toast.error("Failed to update finding status");
    }
  };

  // Findings Source
  const findings = selectedScan?.vulnerabilities || [];

  // Centralized Severity Colors (Single Source of Truth)
  const severityConfig = {
    all: {
      chip: "#8B5CF6",
      badge: {
        bg: "rgba(139,92,246,.15)",
        text: "#8B5CF6",
        border: "1px solid rgba(139,92,246,.3)",
        glow: "0 0 8px rgba(139,92,246,.4)",
      },
    },
    critical: {
      chip: "#EF4444",
      badge: {
        bg: "rgba(239,68,68,.15)",
        text: "#EF4444",
        border: "1px solid rgba(239,68,68,.3)",
        glow: "0 0 8px rgba(239,68,68,.4)",
      },
    },
    high: {
      chip: "#F97316",
      badge: {
        bg: "rgba(249,115,22,.15)",
        text: "#F97316",
        border: "1px solid rgba(249,115,22,.3)",
        glow: "0 0 8px rgba(249,115,22,.4)",
      },
    },
    medium: {
      chip: "#F59E0B",
      badge: {
        bg: "rgba(234,179,8,.15)",
        text: "#F59E0B",
        border: "1px solid rgba(234,179,8,.3)",
        glow: "0 0 8px rgba(234,179,8,.4)",
      },
    },
    low: {
      chip: "#22C55E",
      badge: {
        bg: "rgba(34,197,94,.15)",
        text: "#22C55E",
        border: "1px solid rgba(34,197,94,.3)",
        glow: "0 0 8px rgba(34,197,94,.4)",
      },
    },
    info: {
      chip: "#3B82F6",
      badge: {
        bg: "rgba(59,130,246,.15)",
        text: "#3B82F6",
        border: "1px solid rgba(59,130,246,.3)",
        glow: "0 0 8px rgba(59,130,246,.4)",
      },
    },
  };

  // Severity Labels
  const severityLabels = {
    all: "All",
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
    info: "Info",
  };

  // Severity Levels
  const severityLevels = [
    "all",
    "critical",
    "high",
    "medium",
    "low",
    "info",
  ];

  // Counts Calculation
  const counts = severityLevels.reduce((acc, severity) => {
    if (severity === "all") {
      acc.all = findings.length;
    } else {
      acc[severity] = findings.filter(
        (v) => v.severity?.toLowerCase() === severity
      ).length;
    }
    return acc;
  }, {});

  // Filtered Findings
  const filteredFindings =
    selectedSeverity === "all"
      ? findings
      : findings.filter(
          (v) => v.severity?.toLowerCase() === selectedSeverity
        );

  // Helper to get severity badge style
  const getSeverityBadgeStyle = (severity) => {
    const sev = severity?.toLowerCase() || "info";
    return severityConfig[sev]?.badge || severityConfig.info.badge;
  };

  // Truncate URL
  const truncateUrl = (url, maxLength = 30) => {
    if (!url) return "N/A";
    if (url.length <= maxLength) return url;
    return url.substring(0, maxLength) + "...";
  };

  return (
    <div
      style={{
        background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.65) 100%)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(188, 111, 241, 0.2)",
        borderRadius: "20px",
        height: "280px",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxShadow: "0 8px 24px rgba(0,0,0,0.35)"
      }}
    >
      {/* Header */}
      <div 
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "8px",
          borderBottom: "1px solid rgba(188, 111, 241, 0.12)",
          paddingBottom: "8px",
          paddingLeft: "16px",
          paddingRight: "16px",
          paddingTop: "14px"
        }}
      >
        <div>
          <h3 
            style={{
              margin: 0,
              fontSize: "14px",
              fontWeight: "800",
              background: "linear-gradient(90deg, #FFFFFF, #94A3B8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent"
            }}
          >
            Security Findings
          </h3>
          <div
            style={{
              color: "#64748B",
              fontSize: 10,
              fontWeight: "600",
              marginTop: 2,
              maxWidth: 220,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={selectedScan?.targetUrl}
          >
            Target: {truncateUrl(selectedScan?.targetUrl, 25)}
          </div>
        </div>
        
        <span
          style={{
            color: "#8B5CF6",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
          }}
          onClick={() => navigate("/vulnerabilities")}
        >
          View All
        </span>
      </div>

      {/* Severity Chips */}
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          marginBottom: 16,
          paddingLeft: 20, 
          paddingRight: 20,
        }}
      >
        {severityLevels.map((level) => {
          const isActive = selectedSeverity === level;
          const chipColor = severityConfig[level]?.chip || "#8B5CF6";

          return (
            <button
              key={level}
              onClick={() => setSelectedSeverity(level)}
              style={{
                padding: "6px 12px",
                borderRadius: 20,
                border: "none",
                cursor: "pointer",
                background: isActive ? chipColor : "rgba(255,255,255,.06)",
                color: "white",
                fontWeight: isActive ? "600" : "400",
                boxShadow: isActive ? `0 0 12px ${chipColor}60` : "none",
                transition: "all 0.2s ease",
              }}
            >
              {severityLabels[level]} ({counts[level]})
            </button>
          );
        })}
      </div>

      <div style={{ ...styles.tableGrid, paddingLeft: "20px", paddingRight: "20px" }}>
        <div>SEVERITY</div>
        <div>FINDING</div>
        <div>TARGET</div>
        <div>STATUS</div>
        <div>TIME</div>
      </div>

      <div className="latest-scroll" style={{ ...styles.scrollContainer, paddingBottom: "20px" }}>
        {filteredFindings.length > 0 ? (
          filteredFindings.map((item) => {
            const badgeStyle = getSeverityBadgeStyle(item.severity);
            const status = item.status?.toLowerCase();
            
            return (
              <div
                key={item._id}
                onClick={() => handleVulnerabilityClick(item)}
                style={{
                  ...styles.tableRow,
                  paddingLeft: "20px",
                  paddingRight: "20px",
                  cursor: "pointer",
                }}
              >
                <div>
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: "12px",
                      fontSize: "11px",
                      fontWeight: "600",
                      background: badgeStyle.bg,
                      color: badgeStyle.text,
                      border: badgeStyle.border,
                      boxShadow: badgeStyle.glow,
                      textTransform: "capitalize",
                    }}
                  >
                    {item.severity}
                  </span>
                </div>

                <div
                  style={{
                    ...styles.textWhite,
                    maxWidth: 180,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={item.title}
                >
                  {item.title}
                </div>

                <div
                  style={{
                    ...styles.textMuted,
                    fontSize: "12px",
                    maxWidth: 120,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={selectedScan?.targetUrl}
                >
                  {truncateUrl(selectedScan?.targetUrl, 15)}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={(e) => cycleStatus(e, item)}
                    title="Click to cycle triage status (Open -> In Progress -> Resolved)"
                    style={{
                      padding: "4px 10px",
                      borderRadius: "10px",
                      fontSize: "11px",
                      fontWeight: "600",
                      cursor: "pointer",
                      background:
                        (statusOverrides[item._id] || status) === "resolved"
                          ? "rgba(34,197,94,.15)"
                          : (statusOverrides[item._id] || status) === "in_progress"
                            ? "rgba(249,115,22,.15)"
                            : "rgba(239,68,68,.15)",
                      color:
                        (statusOverrides[item._id] || status) === "resolved"
                          ? "#22C55E"
                          : (statusOverrides[item._id] || status) === "in_progress"
                            ? "#F97316"
                            : "#EF4444",
                      border:
                        (statusOverrides[item._id] || status) === "resolved"
                          ? "1px solid rgba(34,197,94,.3)"
                          : (statusOverrides[item._id] || status) === "in_progress"
                            ? "1px solid rgba(249,115,22,.3)"
                            : "1px solid rgba(239,68,68,.3)",
                    }}
                  >
                    {getStatus({ ...item, status: statusOverrides[item._id] || item.status })}
                  </button>
                </div>

                <div
                  style={{
                    ...styles.textMuted,
                    fontSize: "12px",
                  }}
                >
                  {formatDate(item.detectedAt || item.createdAt)}
                </div>
              </div>
            );
          })
        ) : (
          <div
            style={{
              ...styles.emptyStateSimple,
              color: "#64748B",
              fontStyle: "italic",
              textAlign: "center",
              padding: "40px 20px",
            }}
          >
            {findings.length === 0
              ? "No vulnerabilities found in this scan"
              : "No findings for this severity"}
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(CriticalFindingsCard);