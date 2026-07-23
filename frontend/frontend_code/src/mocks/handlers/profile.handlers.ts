import { http, HttpResponse } from "msw";

export const profileHandlers = [
  http.get("/api/v1/profile", () => {
    return HttpResponse.json({
      data: {
        userId: 1,
        fullName: "Jane Doe",
        email: "jane.doe@example.com",
        role: "CITIZEN",
        status: "ACTIVE",
        phone: "+1234567890",
      },
    });
  }),

  http.put("/api/v1/profile", async ({ request }) => {
    const body = await request.json() as any;
    return HttpResponse.json({
      data: {
        userId: 1,
        fullName: body.fullName || "Jane Doe",
        email: "jane.doe@example.com",
        role: "CITIZEN",
        status: "ACTIVE",
        phone: body.phone || "+1234567890",
      },
    });
  }),

  http.post("/api/v1/profile/password", () => {
    return HttpResponse.json({ data: null });
  }),
];
