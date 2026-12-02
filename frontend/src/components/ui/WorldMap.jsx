import { useMemo, useRef } from "react";
import { motion } from "framer-motion";
import DottedMap from "dotted-map";

/**
 * Interactive dotted world map with animated curved connectivity/threat arcs.
 * Countries are rendered in #B0A8B9 and map background in #4B4453 by default.
 */
export default function WorldMap({
  dots = [],
  lineColor = "#FF8066",
  countryColor = "#B0A8B9",
  backgroundColor = "#4B4453",
  fullScreen = false,
  className = "",
}) {
  const svgRef = useRef(null);

  const svgMap = useMemo(() => {
    const map = new DottedMap({ height: 100, grid: "diagonal" });
    return map.getSVG({
      radius: 0.24,
      color: countryColor,
      shape: "circle",
      backgroundColor,
    });
  }, [countryColor, backgroundColor]);

  const projectPoint = (lat, lng) => {
    const x = (lng + 180) * (800 / 360);
    const y = (90 - lat) * (400 / 180);
    return { x, y };
  };

  const createCurvedPath = (start, end) => {
    const midX = (start.x + end.x) / 2;
    const midY = Math.min(start.y, end.y) - 50;
    return `M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`;
  };

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: fullScreen ? "100%" : undefined,
        aspectRatio: fullScreen ? undefined : "2 / 1",
        backgroundColor,
        borderRadius: fullScreen ? "0px" : "16px",
        position: "relative",
        fontFamily: "var(--font-ui, 'Inter', sans-serif)",
        overflow: "hidden",
        border: fullScreen ? "none" : "1px solid rgba(176, 168, 185, 0.25)",
        boxShadow: fullScreen
          ? "none"
          : "0 18px 50px rgba(15, 11, 22, 0.55), inset 0 1px 0 rgba(176, 168, 185, 0.18), 0 0 36px rgba(132, 94, 194, 0.18)",
      }}
    >
      {/* Subtle shading overlay for depth without washing out #4B4453 / #B0A8B9 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 45%, rgba(132, 94, 194, 0.12) 0%, rgba(30, 25, 36, 0.28) 100%)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      <img
        src={`data:image/svg+xml;utf8,${encodeURIComponent(svgMap)}`}
        alt="Global API threat connectivity world map"
        width={1056}
        height={495}
        draggable={false}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          pointerEvents: "none",
          userSelect: "none",
          maskImage: fullScreen
            ? "none"
            : "linear-gradient(to bottom, transparent 0%, white 8%, white 92%, transparent 100%)",
          WebkitMaskImage: fullScreen
            ? "none"
            : "linear-gradient(to bottom, transparent 0%, white 8%, white 92%, transparent 100%)",
        }}
      />

      <svg
        ref={svgRef}
        viewBox="0 0 800 400"
        preserveAspectRatio={fullScreen ? "xMidYMid slice" : "xMidYMid meet"}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          userSelect: "none",
          zIndex: 2,
        }}
      >
        <defs>
          <linearGradient id="path-gradient-coral" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity="0" />
            <stop offset="8%" stopColor={lineColor} stopOpacity="1" />
            <stop offset="92%" stopColor={lineColor} stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="path-gradient-violet" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity="0" />
            <stop offset="8%" stopColor="#845EC2" stopOpacity="1" />
            <stop offset="92%" stopColor="#FF8066" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="path-gradient-threat" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity="0" />
            <stop offset="8%" stopColor="#C34A36" stopOpacity="1" />
            <stop offset="92%" stopColor="#FF8066" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>

        {dots.map((dot, i) => {
          const startPoint = projectPoint(dot.start.lat, dot.start.lng);
          const endPoint = projectPoint(dot.end.lat, dot.end.lng);
          const gradId =
            dot.kind === "threat"
              ? "url(#path-gradient-threat)"
              : dot.kind === "protected"
                ? "url(#path-gradient-violet)"
                : "url(#path-gradient-coral)";

          return (
            <g key={`path-group-${i}`}>
              <motion.path
                d={createCurvedPath(startPoint, endPoint)}
                fill="none"
                stroke={gradId}
                strokeWidth="1.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: 1.2,
                  delay: 0.35 * i,
                  ease: "easeOut",
                }}
              />
            </g>
          );
        })}

        {dots.map((dot, i) => {
          const start = projectPoint(dot.start.lat, dot.start.lng);
          const end = projectPoint(dot.end.lat, dot.end.lng);
          const startCol = dot.kind === "threat" ? "#C34A36" : "#845EC2";
          const endCol = dot.kind === "threat" ? "#FF8066" : lineColor;

          return (
            <g key={`points-group-${i}`}>
              <g key={`start-${i}`}>
                <circle cx={start.x} cy={start.y} r="2.8" fill={startCol} />
                <circle cx={start.x} cy={start.y} r="2.8" fill={startCol} opacity="0.55">
                  <animate
                    attributeName="r"
                    from="2.8"
                    to="9"
                    dur="1.8s"
                    begin={`${(i * 0.25).toFixed(2)}s`}
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    from="0.6"
                    to="0"
                    dur="1.8s"
                    begin={`${(i * 0.25).toFixed(2)}s`}
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
              <g key={`end-${i}`}>
                <circle cx={end.x} cy={end.y} r="2.8" fill={endCol} />
                <circle cx={end.x} cy={end.y} r="2.8" fill={endCol} opacity="0.55">
                  <animate
                    attributeName="r"
                    from="2.8"
                    to="9"
                    dur="1.8s"
                    begin={`${(i * 0.25 + 0.4).toFixed(2)}s`}
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="opacity"
                    from="0.6"
                    to="0"
                    dur="1.8s"
                    begin={`${(i * 0.25 + 0.4).toFixed(2)}s`}
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
