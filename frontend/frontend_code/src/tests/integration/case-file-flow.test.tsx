import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ComplaintDetailPage } from "../../modules/complaints/pages/ComplaintDetailPage";
import { AuthProvider } from "../../context/AuthContext";

const { mockGetById, mockGetHistory, mockListMedia } = vi.hoisted(() => ({
  mockGetById: vi.fn(),
  mockGetHistory: vi.fn(),
  mockListMedia: vi.fn(),
}));

vi.mock("../../modules/complaints/api", () => ({
  getComplaintById: (id: number) => mockGetById(id),
  getComplaintByDocket: (docket: string) => mockGetById(docket),
  getComplaintHistory: (id: number) => mockGetHistory(id),
}));

vi.mock("../../modules/complaints/media.api", () => ({
  mediaApi: {
    listMediaForComplaint: (id: number) => mockListMedia(id),
  },
}));

vi.mock("../../modules/complaints/hooks/useComplaints", () => ({
  useWards: () => ({ data: [], isLoading: false }),
  useUpdateComplaintWard: () => ({ mutate: vi.fn() }),
  useGenerateAiSummary: () => ({ mutate: vi.fn() }),
}));

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

const renderCaseFile = (initialRoute: string) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialRoute]}>
          <Routes>
            <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe("Case File / Complaint Detail Hook Order & Flow Regression Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1. Handles loading state followed by loaded state without hook order violation", async () => {
    mockGetById.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                complaintId: 101,
                docketNumber: "CS-2026-000101",
                title: "Broken Streetlight on 5th Main",
                description: "Streetlight flickering at night",
                status: "ASSIGNED",
                category: "Electricity",
                submissionDate: "2026-08-20T10:00:00Z",
              }),
            50
          )
        )
    );
    mockGetHistory.mockResolvedValue([]);
    mockListMedia.mockResolvedValue([]);

    renderCaseFile("/complaints/101");

    // Initially loading state rendered
    expect(screen.queryByText("Broken Streetlight on 5th Main")).toBeNull();

    // Loaded state rendered
    await waitFor(() => {
      expect(screen.getAllByText((_, el) => el?.textContent?.includes("CS-2026-000101") ?? false).length).toBeGreaterThan(0);
    });

  });

  it("2. Transition sequentially between Complaint A -> Complaint B -> Complaint C without hook crash", async () => {
    mockGetById.mockImplementation((id: any) =>
      Promise.resolve({
        complaintId: Number(id),
        docketNumber: `CS-2026-${id}`,
        title: `Complaint Title #${id}`,
        description: `Detailed description for complaint #${id}`,
        status: "IN_PROGRESS",
        category: "Roads",
        submissionDate: "2026-08-21T10:00:00Z",
      })
    );
    mockGetHistory.mockResolvedValue([]);
    mockListMedia.mockResolvedValue([]);

    renderCaseFile("/complaints/101");
    await waitFor(() => {
      expect(screen.getAllByText((_, el) => el?.textContent?.includes("CS-2026-101") ?? false).length).toBeGreaterThan(0);
    });

    renderCaseFile("/complaints/102");
    await waitFor(() => {
      expect(screen.getAllByText((_, el) => el?.textContent?.includes("CS-2026-102") ?? false).length).toBeGreaterThan(0);
    });

    renderCaseFile("/complaints/103");
    await waitFor(() => {
      expect(screen.getAllByText((_, el) => el?.textContent?.includes("CS-2026-103") ?? false).length).toBeGreaterThan(0);
    });



  });

  it("3. Truthfully displays Complaint Not Found for 404 response", async () => {
    mockGetById.mockRejectedValue({ response: { status: 404 } });

    renderCaseFile("/complaints/99999");

    await waitFor(() => {
      expect(screen.getByText(/Complaint Not Found/i)).toBeInTheDocument();
    });
  });

  it("4. Displays Error state with Retry action on 500 error", async () => {
    mockGetById.mockRejectedValue({ response: { status: 500 } });

    renderCaseFile("/complaints/101");

    await waitFor(() => {
      expect(screen.getByText(/Unable to Load Complaint/i)).toBeInTheDocument();
      expect(screen.getByText("Retry")).toBeInTheDocument();
    });
  });
});
