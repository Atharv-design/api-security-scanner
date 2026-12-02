import { memo } from "react";
import ScanTrendChart from "./ScanTrendChart";
import SeverityChart from "./SeverityChart";
import TargetRiskSummaryCard from "./TargetRiskSummaryCard";
import { styles } from "../../styles/dashboardStyles";

function DashboardCharts({
  securityTrend,
  severityDistribution,
  trendRange,
  setTrendRange,
  activeScan,
}) {
  return (
    <div className="dashboard-charts-grid" style={styles.gridCharts}>
      <ScanTrendChart
        data={securityTrend}
        range={trendRange}
        setRange={setTrendRange}
      />

      <SeverityChart data={severityDistribution} />

      <TargetRiskSummaryCard activeScan={activeScan} />
    </div>
  );
}

export default memo(DashboardCharts);