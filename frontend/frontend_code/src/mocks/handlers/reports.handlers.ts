import { http, HttpResponse } from "msw";
import { ReportType } from "../../types/enums";

export const reportsHandlers = [
  http.get("*/api/v1/reports", () => {
    return HttpResponse.json({
      data: [
        { id: "REP-001", title: "Monthly SLA Compliance", type: ReportType.SLA_COMPLIANCE, generatedAt: "2026-07-01T10:00:00Z", status: "READY", downloadUrl: "/downloads/rep-001.pdf" },
        { id: "REP-002", title: "Q2 Department Performance", type: ReportType.DEPARTMENT_PERFORMANCE, generatedAt: "2026-07-02T11:30:00Z", status: "READY", downloadUrl: "/downloads/rep-002.pdf" },
        { id: "REP-003", title: "Weekly Complaint Volume", type: ReportType.COMPLAINT_VOLUME, generatedAt: "2026-07-15T09:00:00Z", status: "FAILED", downloadUrl: "" },
        { id: "REP-004", title: "Ward Analysis - North", type: ReportType.WARD_ANALYSIS, generatedAt: "2026-07-20T14:15:00Z", status: "GENERATING", downloadUrl: "" },
      ],
      meta: {
        page: 1,
        pageSize: 10,
        totalItems: 4,
        totalPages: 1
      }
    });
  })
];
