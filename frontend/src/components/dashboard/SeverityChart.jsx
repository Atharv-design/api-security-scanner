import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";

export default function SeverityChart({ data = {} }) {
  const chartData = [
    {
      name: "Critical",
      value: data.critical || 0,
      color: "#EF4444",
    },
    {
      name: "High",
      value: data.high || 0,
      color: "#F97316",
    },
    {
      name: "Medium",
      value: data.medium || 0,
      color: "#FACC15",
    },
    {
      name: "Low",
      value: data.low || 0,
      color: "#22C55E",
    },
  ];

  const total =
    (data.critical || 0) +
    (data.high || 0) +
    (data.medium || 0) +
    (data.low || 0);

  const threatScore = total > 0 
    ? Math.round((( (data.critical || 0) + (data.high || 0) ) / total) * 100) 
    : 0;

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
        position: "relative",
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        overflow: "hidden",
      }}
    >
      <style>{`
        .legend-row-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: #E2E8F0;
          font-size: 12.5px;
          font-weight: 600;
          padding: 8px 12px;
          border-radius: 10px;
          white-space: nowrap;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
        }
        .legend-row-item:hover {
          transform: translateX(4px);
          background: rgba(255, 255, 255, 0.05) !important;
          border-color: rgba(255, 255, 255, 0.15) !important;
        }
        @keyframes donut-pulse {
          0% { transform: translate(-50%, -50%) scale(0.9); opacity: 0.15; }
          50% { transform: translate(-50%, -50%) scale(1.15); opacity: 0.35; }
          100% { transform: translate(-50%, -50%) scale(0.9); opacity: 0.15; }
        }
      `}</style>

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
            color: "#fff",
            fontSize: "15px",
            fontWeight: "800",
            margin: 0,
            background: "linear-gradient(90deg, #FFFFFF, #94A3B8)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent"
          }}
        >
          Vulnerability Distribution
        </h3>
        <span
          style={{
            fontSize: "10px",
            fontWeight: "800",
            color: "#BC6FF1",
            background: "rgba(137, 44, 220, 0.16)",
            border: "1px solid rgba(188, 111, 241, 0.28)",
            padding: "3px 9px",
            borderRadius: "999px",
            whiteSpace: "nowrap",
          }}
        >
          {total} Issues
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          marginTop: "6px",
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Pie chart container */}
        <div
          style={{
            width: "140px",
            height: "155px",
            flexShrink: 0,
            position: "relative",
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                innerRadius={45}
                outerRadius={64}
                paddingAngle={3}
                dataKey="value"
                stroke="rgba(3,7,18,0.8)"
                strokeWidth={2}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Pulsing ring behind center counter */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: "76px",
              height: "76px",
              border: `2px dashed ${threatScore > 20 ? "#EF4444" : "#22C55E"}`,
              borderRadius: "50%",
              animation: "donut-pulse 3s infinite linear",
              pointerEvents: "none"
            }}
          />

          {/* Centered Donut Counter */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none"
            }}
          >
            <span style={{ fontSize: "8.5px", fontWeight: "800", color: "#94A3B8", letterSpacing: "0.8px" }}>TOTAL</span>
            <span style={{ fontSize: "20px", fontWeight: "900", color: "#FFFFFF", marginTop: "1px" }}>{total}</span>
          </div>
        </div>

        {/* Legend listing */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {chartData.map((item) => {
            const percent =
              total > 0
                ? Math.round((item.value / total) * 100)
                : 0;

            const rgbMap = {
              "Critical": "239, 68, 68",
              "High": "249, 115, 22",
              "Medium": "250, 204, 21",
              "Low": "34, 197, 94"
            };
            const rgb = rgbMap[item.name] || "139, 92, 246";

            return (
              <div
                key={item.name}
                className="legend-row-item"
                style={{
                  background: `rgba(${rgb}, 0.06)`,
                  border: `1px solid rgba(${rgb}, 0.14)`
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <div
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: item.color,
                      boxShadow: `0 0 8px ${item.color}`
                    }}
                  />
                  {item.name}
                </div>

                <div style={{ color: "#F1F5F9", fontWeight: "700" }}>
                  {item.value} <span style={{ fontSize: "10px", color: "#64748B", fontWeight: "600" }}>({percent}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dynamic bottom status bar to fill the space */}
      <div
        style={{
          background: "rgba(0, 0, 0, 0.35)",
          border: "1px solid rgba(188, 111, 241, 0.14)",
          padding: "8px 12px",
          borderRadius: "12px",
          fontSize: "11px",
          fontWeight: "700",
          color: "#94A3B8",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          whiteSpace: "nowrap",
          marginTop: "10px"
        }}
      >
        <span style={{ color: "#94A3B8" }}>
          Crit+High: <strong style={{ color: threatScore > 20 ? "#EF4444" : "#EAB308" }}>{threatScore}%</strong>
          <span style={{ color: "#64748B", marginLeft: "6px" }}>• Info: {data.info || 0}</span>
        </span>
        <span
          style={{
            color: threatScore > 15 ? "#EF4444" : "#10B981",
            fontWeight: "800",
            fontSize: "10px"
          }}
        >
          {threatScore > 15 ? "ACTION REQUIRED" : "COMPLIANT"}
        </span>
      </div>
    </div>
  );
}