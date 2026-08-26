import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";


import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OfficerComplaintListPage } from "../../modules/complaints/pages/OfficerComplaintListPage";

// Mock dependencies
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("../../modules/complaints/api", () => ({
  complaintsApi: {
    list: vi.fn().mockResolvedValue({
      data: [
        {
          complaintId: 101,
          docketNumber: "CS-2026-100101",
          category: "Roads",
          priority: "HIGH",
          status: "IN_PROGRESS",
          description: "Pothole repair required",
          updatedAt: "2026-08-26T10:00:00Z",
        },
      ],
      meta: { totalItems: 1, totalPages: 1, page: 1, pageSize: 6 },
    }),
    update: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock("../../modules/complaints/hooks/useComplaints", () => ({
  useWards: () => ({ data: ["Ward 150 — Bellandur"] }),
  useComplaintDashboardSummary: () => ({
    data: {
      total: 47,
      submitted: 1,
      assigned: 13,
      inProgress: 13,
      resolved: 11,
      high: 8,
      critical: 5,
      overdue: 9,
    },
    isLoading: false,
  }),
}));

vi.mock("@/modules/departments/hooks/useDepartments", () => ({
  useDepartmentOptions: () => ({
    data: [
      { departmentId: 1, departmentName: "Roads & Transport Department" },
      { departmentId: 2, departmentName: "Water Supply & Sewerage Board" },
    ],
    isLoading: false,
    isError: false,
  }),
}));

describe("Officer Complaint Quick Filters & Active Badges Interaction Tests", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const renderComponent = (initialEntries = ["/complaints"]) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>
          <OfficerComplaintListPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it("1. Renders dynamic Quick Filter chips with backend counts", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/QUICK FILTERS:/i)).toBeInTheDocument();
    });

    expect(screen.getByRole("button", { name: /Assigned \(13\)/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /In Progress \(13\)/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Resolved \(11\)/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /High Priority \(8\)/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Critical \(5\)/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Overdue SLA \(9\)/i })).toBeInTheDocument();
  });

  it("2. Clicking Quick Filter chip updates active filters section and dropdown selection synchronously", async () => {
    renderComponent();

    const assignedChip = await screen.findByRole("button", { name: /Assigned \(13\)/i });
    fireEvent.click(assignedChip);

    // Active Filters section should appear with Assigned tag
    await waitFor(() => {
      expect(screen.getByText(/ACTIVE FILTERS:/i)).toBeInTheDocument();
      expect(screen.getByText(/Status: ASSIGNED/i)).toBeInTheDocument();
    });

    // Dropdown value should match
    const statusSelect = screen.getAllByRole("combobox")[0];
    expect((statusSelect as HTMLSelectElement).value).toBe("ASSIGNED");

  });

  it("3. Removing active filter tag clears only that filter parameter", async () => {
    renderComponent();

    // Click Critical Priority Chip
    const critChip = await screen.findByRole("button", { name: /Critical \(5\)/i });
    fireEvent.click(critChip);

    await waitFor(() => {
      expect(screen.getByText(/Priority: CRITICAL/i)).toBeInTheDocument();
    });

    // Click '×' button on priority badge
    const removeBtn = screen.getByRole("button", { name: /Remove priority filter/i });
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(screen.queryByText(/Priority: CRITICAL/i)).not.toBeInTheDocument();
    });
  });

  it("4. Clear All Filters button clears all active filters and quick filter highlights", async () => {
    renderComponent();

    // Click High Priority & Overdue SLA chips
    const highChip = await screen.findByRole("button", { name: /High Priority \(8\)/i });
    fireEvent.click(highChip);

    const overdueChip = await screen.findByRole("button", { name: /Overdue SLA \(9\)/i });
    fireEvent.click(overdueChip);

    await waitFor(() => {
      expect(screen.getByText(/Clear All Filters/i)).toBeInTheDocument();
    });

    const clearAllBtn = screen.getByRole("button", { name: /Clear All Filters/i });
    fireEvent.click(clearAllBtn);

    await waitFor(() => {
      expect(screen.queryByText(/ACTIVE FILTERS:/i)).not.toBeInTheDocument();
    });
  });
});
