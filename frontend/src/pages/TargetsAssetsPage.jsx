import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { Globe, MapPin, Network, ShieldAlert, Play, RefreshCw } from "lucide-react";

const cardStyle = {
  background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.65) 100%)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
  border: "1px solid rgba(188, 111, 241, 0.22)",
  borderRadius: "20px",
  padding: "20px",
};

export default function TargetsAssetsPage() {
  const navigate = useNavigate();
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTargets = async () => {
    setLoading(true);
    try {
      const res = await api.get("/dashboard?page=1&limit=10");
      setTargets(res.data?.targetLocations || []);
    } catch {
      setTargets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get("/dashboard?page=1&limit=10")
      .then((res) => {
        if (!cancelled) setTargets(res.data?.targetLocations || []);
      })
      .catch(() => {
        if (!cancelled) setTargets([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#FFFFFF", display: "flex", alignItems: "center", gap: "8px" }}>
            <Globe size={20} color="#BC6FF1" />
            Targets &amp; Assets
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#94A3B8" }}>
            Monitored domains and hosts resolved with live IP, geolocation, ASN, and latest security posture.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            onClick={loadTargets}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 14px",
              borderRadius: "10px",
              border: "1px solid rgba(188, 111, 241, 0.35)",
              background: "rgba(82, 5, 123, 0.25)",
              color: "#FFFFFF",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => navigate("/scans")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 16px",
              borderRadius: "10px",
              border: "none",
              background: "linear-gradient(135deg, #52057B, #892CDC, #BC6FF1)",
              color: "#FFFFFF",
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Play size={14} /> New Target Scan
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ ...cardStyle, color: "#BC6FF1", textAlign: "center", padding: "48px 20px", fontSize: "13.5px" }}>
          Loading monitored targets and resolving Geo-IP records...
        </div>
      ) : targets.length === 0 ? (
        <div style={{ ...cardStyle, color: "#94A3B8", textAlign: "center", padding: "48px 20px", fontSize: "13.5px" }}>
          No targets scanned yet. Click &quot;New Target Scan&quot; to add and scan your first domain.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: "16px" }}>
          {targets.map((target) => (
            <div key={target.host} style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", marginBottom: "12px" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: "#FFFFFF", fontSize: "14.5px", fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={target.targetUrl}>
                    {target.host}
                  </div>
                  <div style={{ color: "#BC6FF1", fontSize: "11.5px", fontFamily: "monospace", marginTop: "2px" }}>
                    {target.ip || "Unresolved"}
                  </div>
                </div>
                <span style={{ padding: "4px 10px", borderRadius: "8px", background: "rgba(137, 44, 220, 0.25)", border: "1px solid rgba(188, 111, 241, 0.35)", color: "#FFFFFF", fontSize: "11px", fontWeight: 800 }}>
                  {target.grade} • {target.securityScore}%
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px", color: "#CBD5E1" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <MapPin size={13} color="#BC6FF1" />
                  <span>{[target.city, target.region, target.country].filter(Boolean).join(", ") || "Location unavailable"}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Network size={13} color="#BC6FF1" />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {[target.org || target.isp, target.asn].filter(Boolean).join(" • ") || "ISP/ASN unavailable"}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <ShieldAlert size={13} color={(target.criticalCount || 0) > 0 ? "#EF4444" : "#22C55E"} />
                  <span>
                    {target.totalFindings} findings ({target.criticalCount} critical, {target.highCount} high)
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
