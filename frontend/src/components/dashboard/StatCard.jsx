import { useState, useEffect } from "react";
import { motion } from "framer-motion";

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result 
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` 
    : "139, 92, 246";
};

export default function StatCard({
  icon,
  title,
  value,
  trend,
  trendColor = "#8B5CF6",
  sparklinePath = "M0 35 C25 30, 40 40, 60 34 C90 24, 110 42, 140 28 C170 14, 190 35, 240 18",
  id = "stat"
}) {
  const rgb = hexToRgb(trendColor);
  const rawString = String(value ?? "0");
  const isAnimatableInt = /^[0-9]+[%+]?$/.test(rawString.trim());
  const [animatedVal, setAnimatedVal] = useState(rawString);

  useEffect(() => {
    if (!isAnimatableInt) return;

    const numVal = parseInt(rawString, 10);
    if (isNaN(numVal)) return;

    let current = 0;
    const duration = 650;
    const frameRate = 30;
    const totalFrames = Math.round(duration / (1000 / frameRate));
    const increment = Math.ceil(numVal / totalFrames) || 1;
    const suffix = rawString.replace(/[0-9]/g, "");

    const timer = setInterval(() => {
      current += increment;
      if (current >= numVal) {
        clearInterval(timer);
        setAnimatedVal(rawString);
      } else {
        setAnimatedVal(current + suffix);
      }
    }, 1000 / frameRate);

    return () => clearInterval(timer);
  }, [isAnimatableInt, rawString]);

  const displayVal = isAnimatableInt ? animatedVal : rawString;

  return (
    <motion.div
      whileHover={{
        y: -3,
        boxShadow: `0 12px 28px rgba(${rgb}, 0.16)`,
        borderColor: `rgba(${rgb}, 0.38)`
      }}
      transition={{
        duration: 0.2,
      }}
      style={{
        background: `radial-gradient(120px circle at top left, rgba(${rgb}, 0.14), transparent 85%), linear-gradient(145deg, rgba(82, 5, 123, 0.16) 0%, rgba(0, 0, 0, 0.65) 100%)`,
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid rgba(188, 111, 241, 0.2)",
        borderRadius: "16px",
        padding: "16px 18px",
        position: "relative",
        overflow: "hidden",
        minHeight: "136px",
        boxShadow: "0 8px 24px rgba(0,0,0,.4)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between"
      }}
    >
      {/* Top row: Icon & Trend */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 2, gap: "8px" }}>
        <div
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "10px",
            background: `rgba(${rgb}, .14)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: trendColor,
            border: `1px solid rgba(${rgb}, .28)`,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>

        {trend && (
          <div
            style={{
              padding: "3px 9px",
              borderRadius: "999px",
              background: `rgba(${rgb}, .12)`,
              color: trendColor,
              fontSize: "10.5px",
              fontWeight: "700",
              border: `1px solid rgba(${rgb}, .26)`,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: "130px",
            }}
          >
            {trend}
          </div>
        )}
      </div>

      {/* Main Info */}
      <div style={{ zIndex: 2, marginTop: "12px" }}>
        <div
          style={{
            color: "#94A3B8",
            fontSize: "11px",
            fontWeight: "700",
            letterSpacing: "0.8px",
            textTransform: "uppercase"
          }}
        >
          {title}
        </div>

        <div
          style={{
            color: "#FFFFFF",
            fontSize: "36px",
            fontWeight: "900",
            marginTop: "6px",
            lineHeight: 1,
            fontFamily: "Outfit, Inter, sans-serif"
          }}
        >
          {displayVal}
        </div>
      </div>

      {/* Premium Gradient Sparkline */}
      <svg
        width="100%"
        height="48"
        viewBox="0 0 240 48"
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          opacity: 0.65,
          zIndex: 1
        }}
      >
        <defs>
          <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={trendColor} stopOpacity="0.25" />
            <stop offset="100%" stopColor={trendColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        
        {/* Filled Path */}
        <path
          d={`${sparklinePath} L240 48 L0 48 Z`}
          fill={`url(#grad-${id})`}
        />

        {/* Stroke Line */}
        <path
          d={sparklinePath}
          fill="none"
          stroke={trendColor}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

    </motion.div>
  );
}