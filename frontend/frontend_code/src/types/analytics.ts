export interface ChartDataPoint {
  name: string;
  value: number;
}

export interface AnalyticsData {
  complaintTrends: ChartDataPoint[];
  statusDistribution: ChartDataPoint[];
  departmentComplaints: ChartDataPoint[];
  monthlyPerformance: ChartDataPoint[];
  resolutionTimeTrends: ChartDataPoint[];
}
