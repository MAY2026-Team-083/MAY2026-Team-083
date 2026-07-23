import { ReportType, Frequency } from "./enums";

export interface ReportItem {
  id: string;
  title: string;
  type: ReportType;
  generatedAt: string;
  status: string;
  downloadUrl: string;
}

export interface ReportSchedule {
  id: string;
  reportType: ReportType;
  frequency: Frequency;
  recipients: string[];
  lastRun: string;
  nextRun: string;
}
