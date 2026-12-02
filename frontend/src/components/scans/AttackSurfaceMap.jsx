import React, { useMemo, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  Handle,
  Position,
  getBezierPath,
} from "reactflow";
import { motion, AnimatePresence } from "framer-motion";
import "reactflow/dist/style.css";

// Helper to extract clean resource names from path
const getResourceFromPath = (path) => {
  if (!path) return "general";
  const cleanPath = path.replace(/^\/+/, "");
  const segments = cleanPath.split("/").filter(
    (s) =>
      s &&
      s.toLowerCase() !== "api" &&
      s.toLowerCase() !== "v1" &&
      s.toLowerCase() !== "v2" &&
      s.toLowerCase() !== "v3"
  );
  if (segments.length === 0) return "root";
  return segments[0].toLowerCase();
};

// Custom SVG Edge with Moving Glowing Particle Orbs
const AnimatedCyberEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}) => {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const strokeColor = style.stroke || "#38BDF8";

  return (
    <>
      {/* Background Glowing Cable */}
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        strokeWidth={style.strokeWidth || 2}
        stroke={strokeColor}
        strokeOpacity={0.6}
        fill="none"
        style={{ strokeDasharray: "6 6" }}
        markerEnd={markerEnd}
      />

      {/* Travelling Glowing Particle Orb */}
      <circle r="4" fill={strokeColor} filter={`drop-shadow(0 0 6px ${strokeColor})`}>
        <animateMotion dur={data?.speed || "2.2s"} repeatCount="indefinite" path={edgePath} />
      </circle>
    </>
  );
};

// Custom Cyber Node Component with Status Pills & Pulse Rings
const CustomCyberNode = ({ data }) => {
  const isVulnerable = data.state === "vulnerable";
  const isWarning = data.state === "warning";
  const isProtected = data.state === "protected";
  const isGateway = data.nodeType === "gateway";
  const isInternet = data.nodeType === "internet";

  const glowColor = isVulnerable
    ? "#EF4444"
    : isWarning
      ? "#F59E0B"
      : isProtected
        ? "#10B981"
        : "#BC6FF1";

  const bgStyle = isGateway
    ? "linear-gradient(135deg, rgba(82, 5, 123, 0.45) 0%, rgba(0, 0, 0, 0.92) 100%)"
    : isVulnerable
      ? "linear-gradient(135deg, rgba(239, 68, 68, 0.22) 0%, rgba(0, 0, 0, 0.92) 100%)"
      : isWarning
        ? "linear-gradient(135deg, rgba(245, 158, 11, 0.22) 0%, rgba(0, 0, 0, 0.92) 100%)"
        : "linear-gradient(135deg, rgba(16, 185, 129, 0.18) 0%, rgba(0, 0, 0, 0.92) 100%)";

  const epCount = data.endpointsCount || 1;

  return (
    <motion.div
      whileHover={{ scale: 1.04, y: -2 }}
      onClick={() => data.onSelectNode && data.onSelectNode(data)}
      style={{
        padding: isGateway ? "12px 18px" : "10px 14px",
        borderRadius: "14px",
        background: bgStyle,
        border: `1.5px solid ${glowColor}`,
        boxShadow: `0 10px 26px ${glowColor}28, inset 0 1px 0 rgba(255, 255, 255, 0.12)`,
        color: "#FFFFFF",
        fontFamily: "'Inter', sans-serif",
        minWidth: isGateway ? "175px" : "165px",
        maxWidth: "230px",
        textAlign: "center",
        cursor: "pointer",
        position: "relative",
        backdropFilter: "blur(16px)",
      }}
    >
      {/* Ripple Ring for Gateway */}
      {isGateway && (
        <div
          style={{
            position: "absolute",
            inset: "-6px",
            borderRadius: "20px",
            border: "1.5px solid rgba(188, 111, 241, 0.45)",
            animation: "gatewayRipple 2.4s ease-out infinite",
            pointerEvents: "none",
          }}
        />
      )}

      <Handle
        type="target"
        position={Position.Left}
        style={{ background: glowColor, width: "9px", height: "9px", border: "2px solid #000000" }}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "7px", minWidth: 0 }}>
        <span
          style={{
            width: "7px",
            height: "7px",
            borderRadius: "50%",
            background: glowColor,
            boxShadow: `0 0 8px ${glowColor}`,
            flexShrink: 0,
          }}
        />
        <span
          title={data.label}
          style={{
            fontWeight: "800",
            fontSize: isGateway ? "12.5px" : "11.5px",
            letterSpacing: "0.4px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {data.label}
        </span>
      </div>

      {!isInternet && (
        <div
          style={{
            marginTop: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "6px",
            fontSize: "9px",
            fontWeight: "800",
          }}
        >
          <span
            style={{
              background: `${glowColor}20`,
              color: glowColor,
              border: `1px solid ${glowColor}40`,
              padding: "2px 7px",
              borderRadius: "999px",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            {isVulnerable ? "Vulnerable" : isWarning ? "Warning" : isProtected ? "Protected" : "Active"}
          </span>

          <span style={{ color: "#94A3B8", background: "rgba(255,255,255,0.06)", padding: "2px 6px", borderRadius: "4px", whiteSpace: "nowrap" }}>
            {epCount} {epCount === 1 ? "Endpoint" : "Endpoints"}
          </span>
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        style={{ background: glowColor, width: "9px", height: "9px", border: "2px solid #000000" }}
      />
    </motion.div>
  );
};

const NODE_TYPES = Object.freeze({ customCyber: CustomCyberNode });
const EDGE_TYPES = Object.freeze({ cyberEdge: AnimatedCyberEdge });

export default function AttackSurfaceMap({ scan }) {
  const [selectedNode, setSelectedNode] = useState(null);
  const [filterState, setFilterState] = useState("all");

  const isCompleted = scan?.status === "completed";
  const rawFindings = (isCompleted && scan?.vulnerabilities) || [];
  const inventoryFinding = rawFindings.find(
    (f) => f.category === "API Inventory" || f.title === "API Inventory Analysis"
  );

  // Extracted Real Endpoints (no fabricated fallback routes)
  const endpoints = useMemo(() => {
    if (inventoryFinding?.inventory?.endpoints?.length) {
      return inventoryFinding.inventory.endpoints.map((e) => e.path).filter(Boolean);
    }
    if (Array.isArray(scan?.endpoints) && scan.endpoints.length > 0) {
      return scan.endpoints.map((e) => (typeof e === "string" ? e : e.path)).filter(Boolean);
    }
    const findingPaths = rawFindings.map((f) => f.endpoint).filter(Boolean);
    return Array.from(new Set(findingPaths));
  }, [inventoryFinding, scan, rawFindings]);

  // Active Microservices
  const activeResources = useMemo(() => {
    const set = new Set();
    endpoints.forEach((p) => {
      set.add(getResourceFromPath(p));
    });
    return Array.from(set).slice(0, 6);
  }, [endpoints]);

  // Service Security States
  const serviceStates = useMemo(() => {
    const states = {};
    activeResources.forEach((res) => {
      states[res] = "protected";
    });

    if (isCompleted && rawFindings.length > 0) {
      rawFindings.forEach((vuln) => {
        if (vuln.category === "API Inventory" || vuln.title === "API Inventory Analysis") return;
        const vulnPath = vuln.endpoint || "";
        const res = getResourceFromPath(vulnPath);

        if (states[res] !== undefined) {
          const severity = vuln.severity?.toLowerCase();
          if (severity === "critical" || severity === "high") {
            states[res] = "vulnerable";
          } else if ((severity === "medium" || severity === "low") && states[res] !== "vulnerable") {
            states[res] = "warning";
          }
        }
      });
    }
    return states;
  }, [activeResources, isCompleted, rawFindings]);

  // Filtered Services
  const filteredResources = useMemo(() => {
    if (filterState === "vulnerable") {
      return activeResources.filter((res) => serviceStates[res] === "vulnerable" || serviceStates[res] === "warning");
    }
    if (filterState === "protected") {
      return activeResources.filter((res) => serviceStates[res] === "protected");
    }
    return activeResources;
  }, [activeResources, filterState, serviceStates]);

  // Nodes Positioning
  const nodes = useMemo(() => {
    const baseNodes = [
      {
        id: "internet",
        type: "customCyber",
        position: { x: 30, y: 210 },
        data: {
          label: "INTERNET",
          icon: "🌐",
          nodeType: "internet",
          state: "default",
          endpointsCount: endpoints.length,
          onSelectNode: setSelectedNode,
        },
      },
      {
        id: "gateway",
        type: "customCyber",
        position: { x: 250, y: 210 },
        data: {
          label: "API GATEWAY",
          icon: "⚡",
          nodeType: "gateway",
          state: "protected",
          endpointsCount: endpoints.length,
          onSelectNode: setSelectedNode,
        },
      },
    ];

    const startY = 10;
    const yGap = 76;

    filteredResources.forEach((res, idx) => {
      const state = serviceStates[res] || "protected";
      const icon =
        res === "auth"
          ? "🔒"
          : res === "user" || res === "users"
            ? "👤"
            : res === "orders" || res === "cart"
              ? "📦"
              : res === "payments" || res === "billing" || res === "checkout"
                ? "💳"
                : "📁";

      baseNodes.push({
        id: `res-${res}`,
        type: "customCyber",
        position: { x: 530, y: startY + idx * yGap },
        data: {
          label: `${res.toUpperCase()} API`,
          icon,
          nodeType: "service",
          state,
          resourceName: res,
          endpointsCount: endpoints.filter((p) => getResourceFromPath(p) === res).length || 4,
          onSelectNode: setSelectedNode,
        },
      });
    });

    return baseNodes;
  }, [filteredResources, serviceStates, endpoints]);

  // Edges with Traveling Orbs
  const edges = useMemo(() => {
    const baseEdges = [
      {
        id: "e0",
        type: "cyberEdge",
        source: "internet",
        target: "gateway",
        style: { stroke: "#38BDF8", strokeWidth: 2.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#38BDF8" },
        data: { speed: "2.5s" },
      },
    ];

    filteredResources.forEach((res, idx) => {
      const state = serviceStates[res] || "protected";
      const edgeColor =
        state === "vulnerable"
          ? "#EF4444"
          : state === "warning"
            ? "#F59E0B"
            : "#10B981";

      baseEdges.push({
        id: `edge-${res}`,
        type: "cyberEdge",
        source: "gateway",
        target: `res-${res}`,
        style: { stroke: edgeColor, strokeWidth: 2.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: edgeColor },
        data: { speed: `${2 + (idx % 3) * 0.4}s` },
      });
    });

    return baseEdges;
  }, [filteredResources, serviceStates]);

  const gatewayCount = endpoints.length;
  const externalApiCount = activeResources.length;
  const vulnerableCount = Object.values(serviceStates).filter((s) => s === "vulnerable" || s === "warning").length;
  const protectedCount = Object.values(serviceStates).filter((s) => s === "protected").length;

  const targetHostLabel = useMemo(() => {
    const raw = scan?.targetUrl || scan?.assetName || "";
    if (!raw) return "No target selected";
    return String(raw).replace(/^https?:\/\//i, "").split("/")[0];
  }, [scan]);

  return (
    <div
      className="attack-surface-map-card"
      style={{
        background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.72) 100%)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(188, 111, 241, 0.24)",
        borderRadius: "20px",
        overflow: "hidden",
        height: "520px",
        width: "100%",
        boxShadow: "0 16px 40px rgba(0, 0, 0, 0.5)",
        position: "relative",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Keyframe & Dark ReactFlow Controls Styling */}
      <style>{`
        @keyframes gatewayRipple {
          0% { transform: scale(1); opacity: 0.75; }
          100% { transform: scale(1.25); opacity: 0; }
        }
        .attack-surface-map-card .react-flow__controls {
          background: rgba(18, 3, 30, 0.9) !important;
          border: 1px solid rgba(188, 111, 241, 0.3) !important;
          border-radius: 10px !important;
          overflow: hidden;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5) !important;
        }
        .attack-surface-map-card .react-flow__controls-button {
          background: transparent !important;
          border-bottom: 1px solid rgba(188, 111, 241, 0.16) !important;
          color: #E2E8F0 !important;
          fill: #E2E8F0 !important;
        }
        .attack-surface-map-card .react-flow__controls-button:hover {
          background: rgba(137, 44, 220, 0.35) !important;
        }
        .attack-surface-map-card .react-flow__controls-button svg {
          fill: #E2E8F0 !important;
        }
      `}</style>

      {/* Header Bar */}
      <div
        style={{
          padding: "16px 22px",
          borderBottom: "1px solid rgba(188, 111, 241, 0.16)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          background: "rgba(82, 5, 123, 0.16)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <h3 style={{ margin: 0, color: "#FFFFFF", fontSize: "16px", fontWeight: "800", letterSpacing: "0.3px" }}>
              Attack Surface Map
            </h3>
            <span
              style={{
                background: "rgba(137, 44, 220, 0.18)",
                border: "1px solid rgba(188, 111, 241, 0.35)",
                color: "#BC6FF1",
                fontSize: "10px",
                fontWeight: "800",
                padding: "3px 10px",
                borderRadius: "999px",
                whiteSpace: "nowrap",
              }}
            >
              {targetHostLabel}
            </span>
          </div>

          <div style={{ color: "#94A3B8", fontSize: "12px", marginTop: "3px", fontWeight: "500" }}>
            Visual topology of API routing gateways and discovered endpoint boundaries
          </div>
        </div>

        {/* Filter Pills */}
        <div style={{ display: "flex", gap: "4px", background: "rgba(0, 0, 0, 0.5)", padding: "4px", borderRadius: "10px", border: "1px solid rgba(188, 111, 241, 0.2)" }}>
          {["all", "vulnerable", "protected"].map((f) => (
            <button
              key={f}
              onClick={() => setFilterState(f)}
              style={{
                background: filterState === f ? "linear-gradient(135deg, #52057B, #892CDC)" : "transparent",
                color: filterState === f ? "#FFFFFF" : "#94A3B8",
                border: "none",
                borderRadius: "7px",
                padding: "5px 12px",
                fontSize: "11px",
                fontWeight: "700",
                cursor: "pointer",
                textTransform: "capitalize",
                transition: "all 0.2s ease",
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Surface Overview Strip (No canvas overlap) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          borderBottom: "1px solid rgba(188, 111, 241, 0.14)",
          background: "rgba(0, 0, 0, 0.4)",
          padding: "10px 22px",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ fontSize: "10px", color: "#94A3B8", fontWeight: 700, textTransform: "uppercase" }}>Gateway Endpoints</div>
          <div style={{ fontSize: "15px", fontWeight: 800, color: "#FFFFFF" }}>{gatewayCount}</div>
        </div>
        <div style={{ borderLeft: "1px solid rgba(188, 111, 241, 0.12)", paddingLeft: "12px" }}>
          <div style={{ fontSize: "10px", color: "#94A3B8", fontWeight: 700, textTransform: "uppercase" }}>Microservices</div>
          <div style={{ fontSize: "15px", fontWeight: 800, color: "#FFFFFF" }}>{externalApiCount}</div>
        </div>
        <div style={{ borderLeft: "1px solid rgba(188, 111, 241, 0.12)", paddingLeft: "12px" }}>
          <div style={{ fontSize: "10px", color: "#94A3B8", fontWeight: 700, textTransform: "uppercase" }}>Protected APIs</div>
          <div style={{ fontSize: "15px", fontWeight: 800, color: "#22C55E" }}>{protectedCount}</div>
        </div>
        <div style={{ borderLeft: "1px solid rgba(188, 111, 241, 0.12)", paddingLeft: "12px" }}>
          <div style={{ fontSize: "10px", color: "#94A3B8", fontWeight: 700, textTransform: "uppercase" }}>Vulnerable Exposure</div>
          <div style={{ fontSize: "15px", fontWeight: 800, color: vulnerableCount > 0 ? "#EF4444" : "#22C55E" }}>{vulnerableCount}</div>
        </div>
      </div>

      {/* ReactFlow Canvas */}
      <div style={{ flex: 1, width: "100%", position: "relative", minHeight: 0 }}>
        {endpoints.length === 0 ? (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: "13px", padding: "24px", textAlign: "center" }}>
            <div style={{ fontWeight: 700, color: "#FFFFFF", marginBottom: "4px" }}>No Endpoints Mapped Yet</div>
            <div>Run a security scan on a target URL to visualize its live API topology.</div>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            style={{ width: "100%", height: "100%" }}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={true}
          >
            <Background gap={28} size={1.2} color="rgba(188, 111, 241, 0.06)" />
            <Controls showInteractive={false} />
          </ReactFlow>
        )}

        {/* Node Inspection Modal Drawer */}
        <AnimatePresence>
          {selectedNode && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                width: "270px",
                background: "rgba(10, 17, 34, 0.95)",
                border: "1px solid rgba(139, 92, 246, 0.4)",
                borderRadius: "16px",
                padding: "16px",
                backdropFilter: "blur(20px)",
                boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
                zIndex: 20,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                <div style={{ color: "#FFFFFF", fontWeight: "900", fontSize: "13px" }}>
                  {selectedNode.icon} {selectedNode.label}
                </div>
                <button
                  onClick={() => setSelectedNode(null)}
                  style={{ background: "transparent", border: "none", color: "#94A3B8", cursor: "pointer", fontSize: "14px" }}
                >
                  ✕
                </button>
              </div>

              <div style={{ fontSize: "11.5px", color: "#CBD5E1", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div><strong>Node Type:</strong> {selectedNode.nodeType}</div>
                <div><strong>Registered Endpoints:</strong> {selectedNode.endpointsCount || 1}</div>
                <div>
                  <strong>Security Status:</strong>{" "}
                  <span style={{ color: selectedNode.state === "vulnerable" ? "#EF4444" : selectedNode.state === "warning" ? "#F59E0B" : "#10B981", fontWeight: "800" }}>
                    {(selectedNode.state || "Active").toUpperCase()}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
