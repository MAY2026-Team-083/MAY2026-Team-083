import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { SubmitComplaintPage } from "../../modules/complaints/pages/SubmitComplaintPage";

// Declare hoisted mock functions to be accessible in vi.mock
const { mockNavigate, mockToast, mockUploadMedia, mockMutate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockToast: {
    success: vi.fn(),
    error: vi.fn(),
  },
  mockUploadMedia: vi.fn(),
  mockMutate: vi.fn(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("sonner", () => ({
  toast: mockToast,
}));

vi.mock("../../modules/complaints/api", () => ({
  uploadComplaintMedia: (...args: any[]) => mockUploadMedia(...args),
}));

vi.mock("../../modules/complaints/hooks/useSubmitComplaint", () => ({
  useCreateComplaint: () => ({
    mutate: mockMutate,
    isPending: false,
  }),
}));

// Mock ComplaintForm component to trigger onSubmit directly
vi.mock("../../modules/complaints/components/ComplaintForm", () => ({
  ComplaintForm: ({ onSubmit, loading }: any) => (
    <button
      data-testid="mock-submit-btn"
      disabled={loading}
      onClick={() => {
        const testValues = {
          title: "Pothole on Main Street",
          description: "Huge pothole causing traffic hazards",
          categoryId: 1,
          location: {
            latitude: 12.9716,
            longitude: 77.5946,
            address: "Main Street, Ward 14",
            ward: "Ward 14",
            district: "Bengaluru Urban",
            landmark: "Near Metro",
            isGpsCaptured: true,
          },
        };
        const files = (window as any).testFiles || [];
        onSubmit(testValues, files);
      }}
    >
      Submit Grievance Mock
    </button>
  ),
}));

describe("SubmitComplaintPage - Media Upload Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).testFiles = [];
  });

  it("Test 1 — Complaint without media: submits successfully, triggers no media upload", async () => {
    mockMutate.mockImplementation((_values, { onSuccess }) => {
      onSuccess({ complaintId: 1001 });
    });

    render(
      <MemoryRouter>
        <SubmitComplaintPage />
      </MemoryRouter>,
    );

    const btn = screen.getByTestId("mock-submit-btn");
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalled();
      expect(mockUploadMedia).not.toHaveBeenCalled();
      expect(mockToast.success).toHaveBeenCalledWith("Complaint submitted successfully!");
      expect(mockNavigate).toHaveBeenCalledWith("/complaints/1001");
    });
  });

  it("Test 2 — Complaint with one photo: submits successfully and calls upload endpoint with complaint ID", async () => {
    const file = new File(["fake-image-content"], "pothole.jpg", { type: "image/jpeg" });
    (window as any).testFiles = [file];

    mockMutate.mockImplementation((_values, { onSuccess }) => {
      onSuccess({ complaintId: 1002 });
    });
    mockUploadMedia.mockResolvedValue({ mediaId: 101 });

    render(
      <MemoryRouter>
        <SubmitComplaintPage />
      </MemoryRouter>,
    );

    const btn = screen.getByTestId("mock-submit-btn");
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalled();
      expect(mockUploadMedia).toHaveBeenCalledTimes(1);

      const firstCallArgs = mockUploadMedia.mock.calls[0];
      expect(firstCallArgs[0]).toBe(1002);
      expect(firstCallArgs[1]).toBeInstanceOf(FormData);
      expect(firstCallArgs[1].get("mediaType")).toBe("IMAGE");
      expect(firstCallArgs[1].get("file")).toBe(file);

      expect(mockToast.success).toHaveBeenCalledWith("Complaint and evidence submitted successfully!");
      expect(mockNavigate).toHaveBeenCalledWith("/complaints/1002");
    });
  });

  it("Test 3 — Complaint with multiple photos: submits successfully and uploads all files", async () => {
    const file1 = new File(["image-1"], "before1.jpg", { type: "image/jpeg" });
    const file2 = new File(["video-1"], "before2.mp4", { type: "video/mp4" });
    (window as any).testFiles = [file1, file2];

    mockMutate.mockImplementation((_values, { onSuccess }) => {
      onSuccess({ complaintId: 1003 });
    });
    mockUploadMedia.mockResolvedValue({ mediaId: 201 });

    render(
      <MemoryRouter>
        <SubmitComplaintPage />
      </MemoryRouter>,
    );

    const btn = screen.getByTestId("mock-submit-btn");
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalled();
      expect(mockUploadMedia).toHaveBeenCalledTimes(2);

      const firstCall = mockUploadMedia.mock.calls[0];
      expect(firstCall[0]).toBe(1003);
      expect(firstCall[1].get("mediaType")).toBe("IMAGE");

      const secondCall = mockUploadMedia.mock.calls[1];
      expect(secondCall[0]).toBe(1003);
      expect(secondCall[1].get("mediaType")).toBe("VIDEO");

      expect(mockToast.success).toHaveBeenCalledWith("Complaint and evidence submitted successfully!");
      expect(mockNavigate).toHaveBeenCalledWith("/complaints/1003");
    });
  });

  it("Test 4 — Media upload failure: complaint remains created, triggers toast error", async () => {
    const file = new File(["image-1"], "before.jpg", { type: "image/jpeg" });
    (window as any).testFiles = [file];

    mockMutate.mockImplementation((_values, { onSuccess }) => {
      onSuccess({ complaintId: 1004 });
    });
    mockUploadMedia.mockRejectedValue(new Error("Network Timeout"));

    render(
      <MemoryRouter>
        <SubmitComplaintPage />
      </MemoryRouter>,
    );

    const btn = screen.getByTestId("mock-submit-btn");
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalled();
      expect(mockUploadMedia).toHaveBeenCalledTimes(1);
      expect(mockToast.error).toHaveBeenCalledWith("Complaint created, but some evidence files failed to upload.");
      expect(mockNavigate).toHaveBeenCalledWith("/complaints/1004");
    });
  });

  it("Test 5 — Complaint creation failure: no media upload attempted", async () => {
    const file = new File(["image-1"], "before.jpg", { type: "image/jpeg" });
    (window as any).testFiles = [file];

    mockMutate.mockImplementation((_values, { onError }) => {
      onError(new Error("Database connection lost"));
    });

    render(
      <MemoryRouter>
        <SubmitComplaintPage />
      </MemoryRouter>,
    );

    const btn = screen.getByTestId("mock-submit-btn");
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalled();
      expect(mockUploadMedia).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});
