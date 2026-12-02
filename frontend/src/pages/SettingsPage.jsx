import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import api from "../services/api";
import toast from "react-hot-toast";
import { Settings as SettingsIcon, User, Building2, Server, LogOut } from "lucide-react";

const cardStyle = {
  background: "linear-gradient(145deg, rgba(82, 5, 123, 0.14) 0%, rgba(0, 0, 0, 0.65) 100%)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
  border: "1px solid rgba(188, 111, 241, 0.22)",
  borderRadius: "20px",
  padding: "22px",
};

export default function SettingsPage() {
  const { currentUser, user, logout } = useAuth();
  const [teams, setTeams] = useState([]);
  const [activeTeam, setActiveTeam] = useState(localStorage.getItem("activeTeamId") || "");
  const [health, setHealth] = useState({ status: "Checking...", latencyMs: null });

  const userName = currentUser?.displayName || user?.name || "Authenticated User";
  const userEmail = currentUser?.email || user?.email || "No Email";
  const userPhoto =
    currentUser?.photoURL ||
    currentUser?.providerData?.[0]?.photoURL ||
    user?.photoURL ||
    localStorage.getItem("athx_google_avatar") ||
    null;

  useEffect(() => {
    api
      .get("/teams")
      .then((res) => {
        if (res.data?.success) {
          const list = res.data.teams || [];
          setTeams(list);
          if (!activeTeam && list.length > 0) {
            setActiveTeam(list[0]._id);
          }
        }
      })
      .catch(() => setTeams([]));

    const start = performance.now();
    const base = api.defaults.baseURL?.replace(/\/api\/?$/, "") || "http://localhost:5000";
    fetch(`${base}/health`)
      .then((r) => setHealth({ status: r.ok ? "Online" : "Degraded", latencyMs: Math.round(performance.now() - start) }))
      .catch(() => setHealth({ status: "Unreachable", latencyMs: null }));
  }, [activeTeam]);

  const handleWorkspaceChange = (teamId) => {
    setActiveTeam(teamId);
    localStorage.setItem("activeTeamId", teamId);
    toast.success("Active workspace updated");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px", margin: "0 auto", width: "100%" }}>
      <div style={cardStyle}>
        <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "#FFFFFF", display: "flex", alignItems: "center", gap: "8px" }}>
          <SettingsIcon size={20} color="#BC6FF1" />
          Settings &amp; User Management
        </h2>
        <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#94A3B8" }}>
          Manage your authenticated account, active workspace, and backend API connectivity.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}>
        {/* User Profile */}
        <div style={cardStyle}>
          <div style={{ fontSize: "14px", fontWeight: 800, color: "#FFFFFF", display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
            <User size={16} color="#BC6FF1" /> Account Profile
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "18px" }}>
            {userPhoto ? (
              <img src={userPhoto} alt={userName} style={{ width: "48px", height: "48px", borderRadius: "14px", objectFit: "cover", border: "1px solid rgba(188, 111, 241, 0.5)" }} />
            ) : (
              <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "#52057B", display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF", fontWeight: 800, fontSize: "18px" }}>
                {userName.charAt(0).toUpperCase()}
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ color: "#FFFFFF", fontWeight: 700, fontSize: "14.5px" }}>{userName}</div>
              <div style={{ color: "#BC6FF1", fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{userEmail}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "10px 14px",
              borderRadius: "10px",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              background: "rgba(239, 68, 68, 0.12)",
              color: "#FCA5A5",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>

        {/* Workspace & Backend Status */}
        <div style={cardStyle}>
          <div style={{ fontSize: "14px", fontWeight: 800, color: "#FFFFFF", display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
            <Building2 size={16} color="#BC6FF1" /> Workspace &amp; API Endpoint
          </div>

          <label style={{ display: "block", fontSize: "11px", color: "#94A3B8", marginBottom: "6px", fontWeight: 700 }}>
            ACTIVE WORKSPACE
          </label>
          <select
            value={activeTeam}
            onChange={(e) => handleWorkspaceChange(e.target.value)}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "10px",
              border: "1px solid rgba(188, 111, 241, 0.35)",
              background: "rgba(0, 0, 0, 0.65)",
              color: "#FFFFFF",
              fontSize: "13px",
              marginBottom: "16px",
            }}
          >
            {teams.length === 0 ? (
              <option value="">Default Personal Workspace</option>
            ) : (
              teams.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))
            )}
          </select>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: "10px", background: "rgba(0, 0, 0, 0.45)", border: "1px solid rgba(188, 111, 241, 0.18)", fontSize: "12px" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "#CBD5E1" }}>
              <Server size={13} color="#BC6FF1" /> API Health
            </span>
            <span style={{ color: health.status === "Online" ? "#22C55E" : "#EF4444", fontWeight: 700, fontFamily: "monospace" }}>
              {health.status}{health.latencyMs !== null ? ` • ${health.latencyMs}ms` : ""}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
