import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReviewComplaintPage } from "../../modules/work-orders/pages/ReviewComplaintPage";
import { ROUTES } from "@/config/routes";

// Declare hoisted mock functions
const { mockNavigate, mockToast, mockConfirmComplaint, mockCreateAssignment, mockListExecutionProviders } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockToast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
  mockConfirmComplaint: vi.fn(),
  mockCreateAssignment: vi.fn(),
  mockListExecutionProviders: vi.fn(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: "101" }),
  };
});

vi.mock("sonner", () => ({
  toast: mockToast,
}));

vi.mock("../../modules/complaints/hooks/useComplaintDetail", () => ({
  useComplaintDetail: () => ({
    complaint: {
      data: {
        complaintId: 101,
        docketNumber: "CS-2026-000101",
        status: "SUBMITTED",
        description: "Pothole on 4th Main",
      },
    },
  }),
}));

vi.mock("../../modules/departments/hooks/useDepartments", () => ({
  useDepartments: () => ({
    data: [
      { departmentId: 10, departmentName: "Public Works (PWD)" },
      { departmentId: 20, departmentName: "Water & Sewage" },
    ],
    isLoading: false,
  }),
}));

vi.mock("../../modules/complaints/api", () => ({
  confirmComplaint: (...args: any[]) => mockConfirmComplaint(...args),
}));

vi.mock("../../modules/assignments/hooks/useAssignments", () => ({
  useCreateAssignment: () => ({
    mutateAsync: mockCreateAssignment,
    isPending: false,
  }),
}));

vi.mock("../../modules/work-orders/api", () => ({
  workOrdersApi: {
    listExecutionProviders: () => mockListExecutionProviders(),
  },
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("ReviewComplaintPage — Work Order Dispatch Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListExecutionProviders.mockResolvedValue([
      {
        userId: 5,
        providerId: "EP-005",
        organizationName: "Live Contracting Corp",
        fullName: "Lead Engineer",
        currentWorkload: 1,
      },
      {
        userId: 6,
        providerId: "EP-006",
        organizationName: "Apex Infra",
        fullName: "Chief Squad",
        currentWorkload: 4,
      },
    ]);
  });

  it("Test 1 — Fetches live execution providers and pre-selects the first available contractor", async () => {
    renderWithProviders(<ReviewComplaintPage />);

    await waitFor(() => {
      expect(mockListExecutionProviders).toHaveBeenCalled();
      expect(screen.getByText("Live Contracting Corp")).toBeInTheDocument();
      expect(screen.getByText("Apex Infra")).toBeInTheDocument();
    });
  });

  it("Test 2 — Officer approves and dispatches: confirms complaint, creates assignment, and navigates with selected provider ID", async () => {
    mockConfirmComplaint.mockResolvedValue({ complaintId: 101, status: "CONFIRMED" });
    mockCreateAssignment.mockResolvedValue({ assignmentId: 501 });

    renderWithProviders(<ReviewComplaintPage />);

    await waitFor(() => {
      expect(screen.getByText("Live Contracting Corp")).toBeInTheDocument();
    });

    const dispatchBtn = screen.getByRole("button", { name: /Approve and Dispatch/i });
    fireEvent.click(dispatchBtn);

    await waitFor(() => {
      expect(mockConfirmComplaint).toHaveBeenCalledWith(101);
      expect(mockCreateAssignment).toHaveBeenCalledWith({
        complaintId: 101,
        body: expect.objectContaining({
          departmentId: 10,
          role: "OWNER",
        }),
      });
      expect(mockToast.success).toHaveBeenCalledWith("Assignment created successfully");
      expect(mockNavigate).toHaveBeenCalledWith(ROUTES.CREATE_WORK_ORDER, {
        state: {
          complaintId: 101,
          assignmentId: 501,
          executionProviderId: "5",
        },
      });
    });
  });

  it("Test 3 — Assignment failure: surfaces error toast and prevents navigation", async () => {
    mockConfirmComplaint.mockResolvedValue({ complaintId: 101, status: "CONFIRMED" });
    mockCreateAssignment.mockRejectedValue(new Error("Department quota exceeded"));

    renderWithProviders(<ReviewComplaintPage />);

    await waitFor(() => {
      expect(screen.getByText("Live Contracting Corp")).toBeInTheDocument();
    });

    const dispatchBtn = screen.getByRole("button", { name: /Approve and Dispatch/i });
    fireEvent.click(dispatchBtn);

    await waitFor(() => {
      expect(mockCreateAssignment).toHaveBeenCalled();
      expect(mockToast.error).toHaveBeenCalledWith("Department quota exceeded");
      expect(mockNavigate).not.toHaveBeenCalledWith(ROUTES.CREATE_WORK_ORDER, expect.anything());
    });
  });

  it("Test 4 — Empty provider response: displays empty state and disables dispatch button", async () => {
    mockListExecutionProviders.mockResolvedValue([]);

    renderWithProviders(<ReviewComplaintPage />);

    await waitFor(() => {
      expect(screen.getByText("No execution providers available.")).toBeInTheDocument();
    });

    const dispatchBtn = screen.getByRole("button", { name: /Approve and Dispatch/i });
    expect(dispatchBtn).toBeDisabled();
  });

  it("Test 5 — Provider API failure: displays error state and disables dispatch button", async () => {
    mockListExecutionProviders.mockRejectedValue(new Error("Service Unavailable"));

    renderWithProviders(<ReviewComplaintPage />);

    await waitFor(() => {
      expect(screen.getByText("Failed to load execution providers. Please try again.")).toBeInTheDocument();
    });

    const dispatchBtn = screen.getByRole("button", { name: /Approve and Dispatch/i });
    expect(dispatchBtn).toBeDisabled();
  });
});
