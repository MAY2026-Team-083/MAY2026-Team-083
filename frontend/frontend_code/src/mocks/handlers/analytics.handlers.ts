import { http, HttpResponse } from "msw";

export const analyticsHandlers = [
  http.get("*/api/v1/analytics", () => {
    return HttpResponse.json({
      data: {
        complaintTrends: [
          { name: "Mon", value: 12 },
          { name: "Tue", value: 19 },
          { name: "Wed", value: 15 },
          { name: "Thu", value: 22 },
          { name: "Fri", value: 30 },
          { name: "Sat", value: 25 },
          { name: "Sun", value: 18 },
        ],
        statusDistribution: [
          { name: "Pending", value: 35 },
          { name: "In Progress", value: 20 },
          { name: "Resolved", value: 85 },
          { name: "Closed", value: 50 },
        ],
        departmentComplaints: [
          { name: "Roads", value: 45 },
          { name: "Water", value: 30 },
          { name: "Sanitation", value: 60 },
          { name: "Electricity", value: 25 },
        ],
        monthlyPerformance: [
          { name: "Jan", value: 80 },
          { name: "Feb", value: 95 },
          { name: "Mar", value: 110 },
          { name: "Apr", value: 105 },
          { name: "May", value: 130 },
          { name: "Jun", value: 120 },
        ],
        resolutionTimeTrends: [
          { name: "Week 1", value: 4.2 },
          { name: "Week 2", value: 3.8 },
          { name: "Week 3", value: 4.5 },
          { name: "Week 4", value: 3.1 },
        ]
      }
    });
  })
];
