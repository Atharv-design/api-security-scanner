export default function DashboardLoading() {
  const cardBase = {
    background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.55) 100%)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid rgba(188, 111, 241, 0.18)",
    borderRadius: "14px",
    padding: "20px",
    overflow: "hidden",
    position: "relative",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.45)",
  };

  return (
    <div style={{
      padding: "28px",
      background: "transparent",
      minHeight: "100vh",
      fontFamily: "'Outfit', 'Inter', sans-serif"
    }}>
      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .skeleton-item {
          animation: fadeIn 0.4s ease forwards, shimmer 1.6s infinite linear;
          background: linear-gradient(90deg, rgba(82, 5, 123, 0.22) 25%, rgba(188, 111, 241, 0.28) 50%, rgba(82, 5, 123, 0.22) 75%);
          background-size: 200% 100%;
          border-radius: 8px;
        }
      `}</style>

      {/* Header Skeleton */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px" }}>
        <div>
          <div className="skeleton-item" style={{ height: "28px", width: "280px", marginBottom: "10px" }} />
          <div className="skeleton-item" style={{ height: "14px", width: "200px" }} />
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <div className="skeleton-item" style={{ height: "38px", width: "120px", borderRadius: "10px" }} />
          <div className="skeleton-item" style={{ height: "38px", width: "120px", borderRadius: "10px" }} />
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
        gap: "16px",
        marginBottom: "24px"
      }}>
        {[...Array(6)].map((_, i) => (
          <div key={i} style={{ ...cardBase, animationDelay: `${i * 80}ms` }}>
            <div className="skeleton-item" style={{ height: "11px", width: "80px", marginBottom: "14px" }} />
            <div className="skeleton-item" style={{ height: "36px", width: "100px", marginBottom: "10px" }} />
            <div className="skeleton-item" style={{ height: "10px", width: "60px" }} />
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr 1fr",
        gap: "16px",
        marginBottom: "24px"
      }}>
        {[...Array(3)].map((_, i) => (
          <div key={i} style={{ ...cardBase }}>
            <div className="skeleton-item" style={{ height: "13px", width: "120px", marginBottom: "16px" }} />
            <div className="skeleton-item" style={{ height: "180px", width: "100%", borderRadius: "10px" }} />
          </div>
        ))}
      </div>

      {/* Bottom Tables */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        {[...Array(2)].map((_, i) => (
          <div key={i} style={{ ...cardBase }}>
            <div className="skeleton-item" style={{ height: "14px", width: "160px", marginBottom: "20px" }} />
            {[...Array(5)].map((_, j) => (
              <div key={j} style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "14px" }}>
                <div className="skeleton-item" style={{ height: "32px", width: "32px", borderRadius: "50%", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton-item" style={{ height: "11px", width: "70%", marginBottom: "6px" }} />
                  <div className="skeleton-item" style={{ height: "9px", width: "40%" }} />
                </div>
                <div className="skeleton-item" style={{ height: "22px", width: "60px", borderRadius: "8px" }} />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Loading indicator at bottom */}
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", marginTop: "32px", gap: "10px" }}>
        <div style={{
          width: "8px", height: "8px", borderRadius: "50%",
          background: "#BC6FF1", animation: "pulse 1.4s ease-in-out infinite"
        }} />
        <div style={{
          width: "8px", height: "8px", borderRadius: "50%",
          background: "#892CDC", animation: "pulse 1.4s ease-in-out 0.2s infinite"
        }} />
        <div style={{
          width: "8px", height: "8px", borderRadius: "50%",
          background: "#52057B", animation: "pulse 1.4s ease-in-out 0.4s infinite"
        }} />
        <style>{`@keyframes pulse { 0%,100% { opacity:0.3; transform:scale(0.8); } 50% { opacity:1; transform:scale(1.2); } }`}</style>
      </div>
    </div>
  );
}