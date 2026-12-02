import { memo } from "react";
import StatCard from "./StatCard";
import { ShieldCheck, AlertTriangle, Activity, CheckCircle2, Server, Hash } from "lucide-react";
import { styles } from "../../styles/dashboardStyles";

function formatDelta(val, unit = "") {
  if (val === null || val === undefined) return "Live";
  if (val === 0) return "No change";
  return `${val > 0 ? "+" : ""}${val}${unit} vs prev`;
}

function DashboardKPIs({ dashboardData }) {
  const deltas = dashboardData.realDeltas || {};
  const triage = dashboardData.triageSummary || {};
  const actionableTotal =
    dashboardData.riskMetrics?.actionableTotal ??
    ((dashboardData.riskMetrics?.critical || 0) +
      (dashboardData.riskMetrics?.high || 0) +
      (dashboardData.riskMetrics?.medium || 0) +
      (dashboardData.riskMetrics?.low || 0));

  const scoreDelta = deltas.scoreDelta;
  const critDelta = deltas.criticalDelta;
  const findDelta = deltas.findingsDelta;

  return (
    <div className="dashboard-kpi-grid" style={styles.gridKPI}>
      <StatCard
        icon={<ShieldCheck size={20} />}
        title="Security Score"
        value={dashboardData.averageScore}
        trend={formatDelta(scoreDelta, " pts")}
        trendColor={scoreDelta === null || scoreDelta >= 0 ? "#22C55E" : "#EF4444"}
        sparklinePath="M0 42 C40 38, 80 40, 120 28 C160 16, 200 10, 240 6"
        id="score"
      />

      <StatCard
        icon={<Server size={20} />}
        title="Unique Hosts"
        value={dashboardData.apiInventory?.totalApis || 0}
        trend={`${dashboardData.totalScans || 0} total scans`}
        trendColor="#BC6FF1"
        sparklinePath="M0 38 C35 34, 70 36, 110 24 C150 12, 190 14, 240 8"
        id="apis"
      />

      <StatCard
        icon={<AlertTriangle size={20} />}
        title="Open Critical"
        value={triage.openCritical ?? dashboardData.riskMetrics?.critical ?? 0}
        trend={formatDelta(critDelta)}
        trendColor={critDelta !== null && critDelta > 0 ? "#EF4444" : "#22C55E"}
        sparklinePath="M0 8 C40 10, 80 18, 120 28 C160 38, 200 40, 240 42"
        id="critical"
      />

      <StatCard
        icon={<CheckCircle2 size={20} />}
        title="Resolved / MTTR"
        value={triage.resolved || 0}
        trend={triage.mttrHours !== null && triage.mttrHours !== undefined ? `MTTR ${triage.mttrHours}h` : `${triage.open || 0} open`}
        trendColor="#22C55E"
        sparklinePath="M0 35 C40 32, 80 20, 120 24 C160 28, 200 12, 240 6"
        id="resolved"
      />

      <StatCard
        icon={<Activity size={20} />}
        title="Avg CVSS"
        value={dashboardData.averageCvss ?? 0}
        trend={dashboardData.executiveSummary?.exposureLevel || "Low"}
        trendColor="#F59E0B"
        sparklinePath="M0 30 C30 32, 70 24, 110 22 C150 20, 190 12, 240 6"
        id="cvss"
      />

      <StatCard
        icon={<Hash size={20} />}
        title="Actionable Findings"
        value={actionableTotal}
        trend={formatDelta(findDelta)}
        trendColor="#892CDC"
        sparklinePath="M0 25 C40 35, 80 18, 120 28 C160 38, 200 24, 240 22"
        id="findings"
      />
    </div>
  );
}

export default memo(DashboardKPIs);