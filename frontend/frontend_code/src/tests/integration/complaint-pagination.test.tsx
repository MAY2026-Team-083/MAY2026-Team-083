import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OfficerComplaintListPage } from "../../modules/complaints/pages/OfficerComplaintListPage";

const { mockList } = vi.hoisted(() => ({
  mockList: vi.fn(),
}));

vi.mock("../../modules/complaints/api", () => ({
  complaintsApi: {
    list: (params: any) => mockList(params),
    dashboardSummary: () => Promise.resolve({ total: 22, inProgress: 5, resolved: 10, pending: 7 }),
    officerDashboardSummary: () => Promise.resolve({ totalComplaints: 22, activeWorkOrders: 4, verifiedClosed: 12 }),
  },
  getCategories: () => Promise.resolve([]),
}));

vi.mock("../../modules/complaints/hooks/useComplaints", () => ({
  useWards: () => ({ data: [], isLoading: false }),
  useComplaintDashboardSummary: () => ({ data: { total: 22, inProgress: 5, resolved: 10, pending: 7 } }),
  useOfficerDashboardSummary: () => ({ data: { totalComplaints: 22, activeWorkOrders: 4, verifiedClosed: 12 } }),
}));

vi.mock("../../hooks/useDepartments", () => ({
  useDepartmentOptions: () => ({ data: [], isLoading: false }),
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

const renderPaginationPage = (initialRoute: string = "/officer/complaints") => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/officer/complaints" element={<OfficerComplaintListPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe("Officer Complaint Server-Side Pagination Integration Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1. Requests Page 1 by default with correct pageSize and renders Page 1 dockets", async () => {
    mockList.mockImplementation((params: any) =>
      Promise.resolve({
        data: [
          { complaintId: 1, docketNumber: "CS-2026-000001", docket_number: "CS-2026-000001", status: "SUBMITTED", priority: "HIGH", category: "Roads", updatedAt: "2026-08-26T12:00:00Z" },
          { complaintId: 2, docketNumber: "CS-2026-000002", docket_number: "CS-2026-000002", status: "SUBMITTED", priority: "MEDIUM", category: "Roads", updatedAt: "2026-08-26T12:00:00Z" },
        ],
        meta: { page: params.page || 1, pageSize: 6, totalItems: 22, totalPages: 4 },
      })
    );

    renderPaginationPage();

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          pageSize: 6,
        })
      );
    });

    expect(await screen.findByText("#CS-2026-000001")).toBeInTheDocument();
    expect(screen.getByText("Showing 1–6 of 22 grievance dockets")).toBeInTheDocument();
  });

  it("2. Clicking Page 2 updates API call to page 2 and renders new page data", async () => {
    mockList.mockImplementation((params: any) => {
      if (params.page === 2) {
        return Promise.resolve({
          data: [{ complaintId: 7, docketNumber: "CS-2026-000007", docket_number: "CS-2026-000007", status: "ASSIGNED", category: "Roads", priority: "HIGH", updatedAt: "2026-08-26T12:00:00Z" }],
          meta: { page: 2, pageSize: 6, totalItems: 22, totalPages: 4 },
        });
      }
      return Promise.resolve({
        data: [{ complaintId: 1, docketNumber: "CS-2026-000001", docket_number: "CS-2026-000001", status: "SUBMITTED", category: "Roads", priority: "HIGH", updatedAt: "2026-08-26T12:00:00Z" }],
        meta: { page: 1, pageSize: 6, totalItems: 22, totalPages: 4 },
      });
    });

    renderPaginationPage();

    await waitFor(() => {
      expect(screen.getByText("#CS-2026-000001")).toBeInTheDocument();
    });

    const page2Button = screen.getByRole("button", { name: "Page 2" });
    fireEvent.click(page2Button);

    await waitFor(() => {
      expect(mockList).toHaveBeenLastCalledWith(
        expect.objectContaining({
          page: 2,
          pageSize: 6,
        })
      );
    });

    expect(await screen.findByText("#CS-2026-000007")).toBeInTheDocument();
    expect(screen.getByText("Showing 7–12 of 22 grievance dockets")).toBeInTheDocument();
  });
});
