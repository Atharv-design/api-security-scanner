import { memo, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Map as GeoMap,
  MapControls,
  MapMarker,
  MarkerContent,
  MarkerTooltip,
  useMap,
} from "@/components/ui/flightcn-flight-airport";
import { Globe, MapPin, Server, ShieldAlert, Network, Compass, Lock, RotateCw } from "lucide-react";

const WORLD_ZOOM = 1.45;

function MapFlyController({ selected }) {
  const { map, isLoaded } = useMap();

  useEffect(() => {
    if (!map || !isLoaded || !selected) return;
    if (typeof selected.lon === "number" && typeof selected.lat === "number") {
      map.easeTo({
        center: [selected.lon, selected.lat],
        zoom: WORLD_ZOOM,
        duration: 600,
        essential: true,
      });
    }
  }, [map, isLoaded, selected]);

  return null;
}

function getPinColor(target) {
  if ((target.criticalCount || 0) > 0 || target.grade === "F" || target.grade === "D") {
    return "#EF4444";
  }
  if ((target.highCount || 0) > 0 || target.grade === "C") {
    return "#F97316";
  }
  return "#BC6FF1";
}

function TargetGeoMapPanel({ targetLocations = [], activeHost = null }) {
  const navigate = useNavigate();
  const [manualSelection, setManualSelection] = useState(null);

  const selectedHost =
    manualSelection && manualSelection.forActive === activeHost
      ? manualSelection.host
      : activeHost;

  const setSelectedHost = (host) => {
    setManualSelection({ forActive: activeHost, host });
  };

  const mappableTargets = useMemo(
    () =>
      targetLocations.filter(
        (t) => typeof t.lon === "number" && typeof t.lat === "number",
      ),
    [targetLocations],
  );

  const selectedTarget = useMemo(() => {
    if (!targetLocations.length) return null;
    if (selectedHost) {
      const found = targetLocations.find((t) => t.host === selectedHost);
      if (found) return found;
    }
    return mappableTargets[0] || targetLocations[0];
  }, [targetLocations, mappableTargets, selectedHost]);

  const initialCenter = useMemo(() => {
    if (mappableTargets[0]) {
      return [mappableTargets[0].lon, mappableTargets[0].lat];
    }
    return [18, 20];
  }, [mappableTargets]);

  return (
    <div
      style={{
        background:
          "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.68) 100%)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(188, 111, 241, 0.22)",
        borderRadius: "24px",
        padding: "20px",
        marginBottom: "22px",
        boxShadow: "0 10px 32px rgba(0, 0, 0, 0.5)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: "16px",
              fontWeight: 800,
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Globe size={18} color="#BC6FF1" />
            Scanned Target IP &amp; Geolocation Map
          </h3>
          <div style={{ fontSize: "12px", color: "#94A3B8", marginTop: "3px" }}>
            Resolves each scanned website&apos;s server IP, ISP/ASN, and physical location on the interactive map.
          </div>
        </div>
        <span
          style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#BC6FF1",
            background: "rgba(137, 44, 220, 0.2)",
            border: "1px solid rgba(188, 111, 241, 0.3)",
            padding: "5px 12px",
            borderRadius: "999px",
          }}
        >
          {mappableTargets.length} Geolocated • {targetLocations.length} Hosts
        </span>
      </div>

      {/* Main Split: Interactive Map + Selected Target Details */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.65fr) minmax(290px, 1fr)",
          gap: "18px",
          alignItems: "stretch",
        }}
      >
        {/* Interactive Map */}
        <div
          style={{
            position: "relative",
            height: "380px",
            borderRadius: "18px",
            overflow: "hidden",
            border: "1px solid rgba(188, 111, 241, 0.25)",
            background: "#000000",
          }}
        >
          <GeoMap
            theme="dark"
            center={initialCenter}
            zoom={WORLD_ZOOM}
            minZoom={1}
            maxZoom={1.7}
            scrollZoom={false}
          >
            <MapControls showZoom={false} showLocate={false} position="bottom-right" />
            <MapFlyController selected={selectedTarget} />

            {mappableTargets.map((target) => {
              const isSelected = selectedTarget?.host === target.host;
              const pinColor = getPinColor(target);
              return (
                <MapMarker
                  key={target.host}
                  longitude={target.lon}
                  latitude={target.lat}
                  onClick={() => setSelectedHost(target.host)}
                >
                  <MarkerContent>
                    <div
                      style={{
                        position: "relative",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          width: isSelected ? "28px" : "18px",
                          height: isSelected ? "28px" : "18px",
                          borderRadius: "50%",
                          background: pinColor,
                          opacity: isSelected ? 0.35 : 0.22,
                          filter: "blur(3px)",
                        }}
                      />
                      <span
                        style={{
                          width: isSelected ? "14px" : "10px",
                          height: isSelected ? "14px" : "10px",
                          borderRadius: "50%",
                          background: pinColor,
                          border: "2px solid #FFFFFF",
                          boxShadow: `0 0 12px ${pinColor}`,
                          transition: "all 0.2s ease",
                        }}
                      />
                    </div>
                  </MarkerContent>
                  <MarkerTooltip>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#FFFFFF" }}>
                      {target.host} ({target.ip})
                    </div>
                    <div style={{ fontSize: "10px", color: "#BC6FF1" }}>
                      {[target.city, target.country].filter(Boolean).join(", ") || "Unknown"}
                    </div>
                  </MarkerTooltip>
                </MapMarker>
              );
            })}
          </GeoMap>
        </div>

        {/* Right Side: Target Selector + Geo-IP Details */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            height: "380px",
          }}
        >
          {/* Selected Target Geo-IP Details Card */}
          {selectedTarget ? (
            <div
              style={{
                background: "rgba(0, 0, 0, 0.55)",
                border: "1px solid rgba(188, 111, 241, 0.26)",
                borderRadius: "16px",
                padding: "14px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", marginBottom: "10px" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "13.5px", fontWeight: 800, color: "#FFFFFF", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={selectedTarget.targetUrl}>
                    {selectedTarget.host}
                  </div>
                  <div style={{ fontSize: "11px", color: "#BC6FF1", fontFamily: "monospace", marginTop: "2px" }}>
                    IP: {selectedTarget.ip || "Unresolved"}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "4px 9px",
                    borderRadius: "8px",
                    background: "rgba(137, 44, 220, 0.25)",
                    border: "1px solid rgba(188, 111, 241, 0.35)",
                    color: "#FFFFFF",
                  }}
                >
                  Grade {selectedTarget.grade} • {selectedTarget.securityScore}%
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "11.5px" }}>
                <div style={{ background: "rgba(82, 5, 123, 0.16)", padding: "8px 10px", borderRadius: "10px", border: "1px solid rgba(188, 111, 241, 0.12)" }}>
                  <div style={{ color: "#94A3B8", fontSize: "10px", display: "flex", alignItems: "center", gap: "4px" }}>
                    <MapPin size={10} color="#BC6FF1" /> Location
                  </div>
                  <div style={{ color: "#FFFFFF", fontWeight: 600, marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {[selectedTarget.city, selectedTarget.countryCode || selectedTarget.country].filter(Boolean).join(", ") || "Unavailable"}
                  </div>
                </div>

                <div style={{ background: "rgba(82, 5, 123, 0.16)", padding: "8px 10px", borderRadius: "10px", border: "1px solid rgba(188, 111, 241, 0.12)" }}>
                  <div style={{ color: "#94A3B8", fontSize: "10px", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Compass size={10} color="#BC6FF1" /> Coordinates
                  </div>
                  <div style={{ color: "#FFFFFF", fontWeight: 600, marginTop: "2px", fontFamily: "monospace" }}>
                    {typeof selectedTarget.lat === "number" && typeof selectedTarget.lon === "number"
                      ? `${selectedTarget.lat.toFixed(2)}, ${selectedTarget.lon.toFixed(2)}`
                      : "N/A"}
                  </div>
                </div>

                <div style={{ background: "rgba(82, 5, 123, 0.16)", padding: "8px 10px", borderRadius: "10px", border: "1px solid rgba(188, 111, 241, 0.12)" }}>
                  <div style={{ color: "#94A3B8", fontSize: "10px", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Network size={10} color="#BC6FF1" /> ISP / ASN
                  </div>
                  <div style={{ color: "#FFFFFF", fontWeight: 600, marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={`${selectedTarget.org || selectedTarget.isp} ${selectedTarget.asn || ""}`}>
                    {[selectedTarget.org || selectedTarget.isp, selectedTarget.asn].filter(Boolean).join(" • ") || "Unknown"}
                  </div>
                </div>

                <div style={{ background: "rgba(82, 5, 123, 0.16)", padding: "8px 10px", borderRadius: "10px", border: "1px solid rgba(188, 111, 241, 0.12)" }}>
                  <div style={{ color: "#94A3B8", fontSize: "10px", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Server size={10} color="#BC6FF1" /> Server / CDN
                  </div>
                  <div style={{ color: "#FFFFFF", fontWeight: 600, marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {[selectedTarget.cdn, selectedTarget.server].filter(Boolean).join(" • ") || "Direct / Hidden"}
                  </div>
                </div>

                <div style={{ background: "rgba(82, 5, 123, 0.16)", padding: "8px 10px", borderRadius: "10px", border: "1px solid rgba(188, 111, 241, 0.12)" }}>
                  <div style={{ color: "#94A3B8", fontSize: "10px", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Lock size={10} color="#22C55E" /> TLS Certificate
                  </div>
                  <div style={{ color: "#FFFFFF", fontWeight: 600, marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {selectedTarget.tls ? `${selectedTarget.tls.issuer || "TLS"} (${selectedTarget.tls.daysRemaining}d)` : "No TLS / N/A"}
                  </div>
                </div>

                <div style={{ background: "rgba(82, 5, 123, 0.16)", padding: "8px 10px", borderRadius: "10px", border: "1px solid rgba(188, 111, 241, 0.12)" }}>
                  <div style={{ color: "#94A3B8", fontSize: "10px", display: "flex", alignItems: "center", gap: "4px" }}>
                    <ShieldAlert size={10} color="#EF4444" /> Findings
                  </div>
                  <div style={{ color: "#FFFFFF", fontWeight: 600, marginTop: "2px" }}>
                    {selectedTarget.totalFindings} total ({selectedTarget.criticalCount} crit)
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/scans", { state: { targetUrl: selectedTarget.targetUrl } })}
                style={{
                  marginTop: "10px",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "7px 10px",
                  borderRadius: "10px",
                  border: "1px solid rgba(188, 111, 241, 0.35)",
                  background: "rgba(137, 44, 220, 0.25)",
                  color: "#FFFFFF",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <RotateCw size={12} /> Retest Target
              </button>
            </div>
          ) : (
            <div
              style={{
                background: "rgba(0, 0, 0, 0.45)",
                border: "1px solid rgba(188, 111, 241, 0.16)",
                borderRadius: "16px",
                padding: "20px",
                color: "#94A3B8",
                fontSize: "12.5px",
                textAlign: "center",
              }}
            >
              No scanned targets yet. Launch a scan to plot its server IP on the map.
            </div>
          )}

          {/* Scanned Websites List */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              paddingRight: "4px",
            }}
          >
            {targetLocations.map((target) => {
              const active = selectedTarget?.host === target.host;
              const pinColor = getPinColor(target);
              return (
                <button
                  key={target.host}
                  type="button"
                  onClick={() => setSelectedHost(target.host)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "9px 12px",
                    borderRadius: "12px",
                    cursor: "pointer",
                    background: active
                      ? "linear-gradient(90deg, rgba(82, 5, 123, 0.55), rgba(137, 44, 220, 0.25))"
                      : "rgba(0, 0, 0, 0.42)",
                    border: active
                      ? "1px solid rgba(188, 111, 241, 0.55)"
                      : "1px solid rgba(188, 111, 241, 0.14)",
                    transition: "all 0.18s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: pinColor,
                        boxShadow: `0 0 8px ${pinColor}`,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "12px", fontWeight: 700, color: "#FFFFFF", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {target.host}
                      </div>
                      <div style={{ fontSize: "10.5px", color: "#94A3B8", fontFamily: "monospace" }}>
                        {target.ip} {target.countryCode ? `• ${target.countryCode}` : ""}
                      </div>
                    </div>
                  </div>
                  <Server size={13} color={active ? "#BC6FF1" : "#64748B"} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(TargetGeoMapPanel);
