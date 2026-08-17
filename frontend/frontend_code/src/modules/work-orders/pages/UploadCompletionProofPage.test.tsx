import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { UploadCompletionProofPage } from "./UploadCompletionProofPage";

const { mockNavigate, mockToast, mockUploadProof } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockToast: {
    success: vi.fn(),
    error: vi.fn(),
  },
  mockUploadProof: vi.fn(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: "WO-2026-000801" }),
  };
});

vi.mock("sonner", () => ({
  toast: mockToast,
}));

vi.mock("../hooks/useWorkOrderDetail", () => ({
  useWorkOrderDetail: () => ({
    data: {
      orderNumber: "WO-2026-000801",
      title: "Pothole Cluster Repair",
      workerName: "Infra Dev Corp",
    },
  }),
}));

vi.mock("../hooks/useUploadCompletionProof", () => ({
  useUploadCompletionProof: () => ({
    mutateAsync: mockUploadProof,
    isPending: false,
  }),
}));

describe("UploadCompletionProofPage Persistent Draft Saving", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderPage = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <UploadCompletionProofPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it("saves draft remarks and checklist selections to localStorage on 'Save Draft'", async () => {
    renderPage();

    const remarksInput = screen.getByPlaceholderText(/Describe the work completed/i);
    fireEvent.change(remarksInput, { target: { value: "Completed asphalt patch work." } });

    const saveDraftBtn = screen.getByRole("button", { name: /Save Draft/i });
    fireEvent.click(saveDraftBtn);

    expect(mockToast.success).toHaveBeenCalledWith("Draft saved successfully.");

    const stored = localStorage.getItem("civicsaathi_wo_proof_draft_WO-2026-000801");
    expect(stored).not.toBeNull();
    const parsed = JSON.parse(stored!);
    expect(parsed.remarks).toBe("Completed asphalt patch work.");
    expect(parsed.areaBarricaded).toBe(true);
  });

  it("restores saved draft from localStorage on page mount", async () => {
    const draft = {
      remarks: "Restored draft notes",
      areaBarricaded: false,
      safetyEquipment: true,
      debrisCleared: true,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem("civicsaathi_wo_proof_draft_WO-2026-000801", JSON.stringify(draft));

    renderPage();

    const remarksInput = screen.getByPlaceholderText(/Describe the work completed/i) as HTMLTextAreaElement;
    expect(remarksInput.value).toBe("Restored draft notes");
  });

  it("clears saved draft from localStorage upon successful proof submission", async () => {
    localStorage.setItem(
      "civicsaathi_wo_proof_draft_WO-2026-000801",
      JSON.stringify({ remarks: "Draft to be submitted" })
    );
    mockUploadProof.mockResolvedValueOnce({});

    renderPage();

    const submitBtn = screen.getByRole("button", { name: /Submit Completion Proof/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockUploadProof).toHaveBeenCalled();
    });

    expect(localStorage.getItem("civicsaathi_wo_proof_draft_WO-2026-000801")).toBeNull();
    expect(mockToast.success).toHaveBeenCalledWith("Completion proof submitted successfully!");
    expect(mockNavigate).toHaveBeenCalledWith("/work-orders/WO-2026-000801");
  });
});
