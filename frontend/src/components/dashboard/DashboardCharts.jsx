import { memo } from "react";
import ScanTrendChart from "./ScanTrendChart";
import SeverityChart from "./SeverityChart";
import { styles } from "../../styles/dashboardStyles";

function DashboardCharts({
  securityTrend,
  severityDistribution,
  trendRange,
  setTrendRange,
}) {
  return (
    <div className="dashboard-charts-grid" style={styles.gridCharts}>
      <ScanTrendChart
        data={securityTrend}
        range={trendRange}
        setRange={setTrendRange}
      />

      <SeverityChart data={severityDistribution} />
    </div>
  );
}

export default memo(DashboardCharts);