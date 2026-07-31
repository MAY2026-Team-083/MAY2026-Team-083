import { http, HttpResponse } from "msw";

let mockProfile = {
  userId: 1,
  fullName: "Citizen User",
  email: "citizen@civicsaathi.gov",
  role: "CITIZEN",
  status: "ACTIVE",
  phone: "+91 98765 43210",
  address: "123, 4th Cross, Koramangala, Bengaluru",
  ward: "Ward 4",
};

export const profileHandlers = [
  http.get("/api/v1/profile", () => {
    try {
      const rawUser = localStorage.getItem("civicsaathi_user");
      if (rawUser) {
        const stored = JSON.parse(rawUser);
        mockProfile = { ...mockProfile, ...stored };
      }
    } catch {
      // Ignore fallback
    }
    return HttpResponse.json({ data: mockProfile });
  }),

  http.put("/api/v1/profile", async ({ request }) => {
    const body = (await request.json()) as any;
    mockProfile = {
      ...mockProfile,
      ...body,
      fullName: body.fullName || mockProfile.fullName,
      phone: body.phone || mockProfile.phone,
    };
    try {
      const rawUser = localStorage.getItem("civicsaathi_user");
      if (rawUser) {
        const stored = JSON.parse(rawUser);
        localStorage.setItem("civicsaathi_user", JSON.stringify({ ...stored, ...mockProfile }));
      }
    } catch {
      // Ignore fallback
    }
    return HttpResponse.json({ data: mockProfile });
  }),

  http.post("/api/v1/profile/password", () => {
    return HttpResponse.json({ data: null, message: "Password updated successfully" });
  }),
];
