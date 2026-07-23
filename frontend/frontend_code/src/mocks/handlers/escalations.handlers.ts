import { http, HttpResponse } from "msw";
import { mockEscalationKpiSummary } from "../data/escalations.data";

export const escalationsHandlers = [
  http.get("*/escalations/kpi-summary", () => HttpResponse.json(mockEscalationKpiSummary)),
];
