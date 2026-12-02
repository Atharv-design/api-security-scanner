import { memo, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, ChevronRight, CheckCircle2, AlertTriangle } from "lucide-react";

function getSeverityColor(sev) {
  const s = (sev || "").toLowerCase();
  if (s === "critical") return "#EF4444";
  if (s === "high") return "#F97316";
  if (s === "medium") return "#FACC15";
  if (s === "low") return "#22C55E";
  return "#BC6FF1";
}

function TargetRiskSummaryCard({ activeScan }) {
  const navigate = useNavigate();

  const { categories, openCount, resolvedCount, maxCvss, total } = useMemo(() => {
    const vulns = activeScan?.vulnerabilities || [];
    const catMap = new Map();
    let open = 0;
    let resolved = 0;
    let highestCvss = 0;

    vulns.forEach((v) => {
      const status = (v.status || "open").toLowerCase();
      if (status === "resolved") resolved += 1;
      else open += 1;

      const cvss = Number(v.cvssScore ?? v.cvss ?? 0);
      if (!Number.isNaN(cvss) && cvss > highestCvss) highestCvss = cvss;

      const label = (v.owasp || v.category || v.cwe || "Security Misconfiguration").trim();
      const sev = (v.severity || "medium").toLowerCase();
      const rank = { critical: 4, high: 3, medium: 2, low: 1, info: 0 }[sev] ?? 1;

      const existing = catMap.get(label);
      if (existing) {
        existing.count += 1;
        if (rank > existing.rank) {
          existing.rank = rank;
          existing.severity = sev;
        }
      } else {
        catMap.set(label, { name: label, count: 1, severity: sev, rank });
      }
    });

    const sortedCats = Array.from(catMap.values())
      .sort((a, b) => b.count - a.count || b.rank - a.rank)
      .slice(0, 4);

    return {
      categories: sortedCats,
      openCount: open,
      resolvedCount: resolved,
      maxCvss: highestCvss > 0 ? highestCvss.toFixed(1) : "—",
      total: vulns.length || activeScan?.totalFindings || 0,
    };
  }, [activeScan]);

  const riskLevel = activeScan?.riskLevel || "Low";
  const riskColor = getSeverityColor(riskLevel);

  return (
    <div
      style={{
        background:
          "linear-gradient(145deg, rgba(82, 5, 123, 0.16) 0%, rgba(0, 0, 0, 0.65) 100%)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(188, 111, 241, 0.22)",
        borderRadius: "20px",
        padding: "20px",
        height: "360px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: "15px",
            fontWeight: "800",
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            gap: "7px",
          }}
        >
          <ShieldAlert size={16} color="#BC6FF1" />
          OWASP &amp; Risk Breakdown
        </h3>

        <span
          style={{
            fontSize: "10px",
            fontWeight: "800",
            color: riskColor,
            background: "rgba(0, 0, 0, 0.45)",
            border: `1px solid ${riskColor}55`,
            padding: "3px 9px",
            borderRadius: "999px",
            whiteSpace: "nowrap",
            textTransform: "uppercase",
          }}
        >
          {riskLevel} Risk
        </span>
      </div>

      {/* Top Categories */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: "10px",
          margin: "10px 0",
          minHeight: 0,
        }}
      >
        {categories.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: "#94A3B8",
              fontSize: "12.5px",
              padding: "20px 10px",
            }}
          >
            No vulnerability categories recorded for this target yet.
          </div>
        ) : (
          categories.map((cat) => {
            const pct = total > 0 ? Math.min(100, Math.round((cat.count / total) * 100)) : 0;
            const barColor = getSeverityColor(cat.severity);

            return (
              <div
                key={cat.name}
                style={{
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(188, 111, 241, 0.14)",
                  borderRadius: "10px",
                  padding: "8px 11px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "6px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#F1F5F9",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={cat.name}
                  >
                    {cat.name}
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: barColor,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {cat.count} ({pct}%)
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "5px",
                    borderRadius: "999px",
                    background: "rgba(255, 255, 255, 0.06)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(8, pct)}%`,
                      height: "100%",
                      borderRadius: "999px",
                      background: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Summary Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          background: "rgba(0, 0, 0, 0.35)",
          border: "1px solid rgba(188, 111, 241, 0.14)",
          padding: "8px 12px",
          borderRadius: "12px",
          fontSize: "11px",
          fontWeight: "700",
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#94A3B8" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
            <AlertTriangle size={12} color="#F97316" />
            Open: <strong style={{ color: "#FFFFFF" }}>{openCount}</strong>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
            <CheckCircle2 size={12} color="#22C55E" />
            Fixed: <strong style={{ color: "#FFFFFF" }}>{resolvedCount}</strong>
          </span>
          <span>
            Max CVSS: <strong style={{ color: "#BC6FF1" }}>{maxCvss}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate("/vulnerabilities")}
          style={{
            background: "transparent",
            border: "none",
            color: "#BC6FF1",
            fontSize: "11px",
            fontWeight: 800,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "2px",
            padding: 0,
          }}
        >
          Details <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}

export default memo(TargetRiskSummaryCard);
