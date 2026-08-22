import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { ExecutionProviderRegistrationForm } from "./ExecutionProviderRegistrationForm";
import { apiClient } from "@/lib/api-client";

vi.mock("@/lib/api-client", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("ExecutionProviderRegistrationForm — Dynamic Service Categories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderComponent = () =>
    render(
      <BrowserRouter>
        <ExecutionProviderRegistrationForm />
      </BrowserRouter>
    );

  it("1. Renders initial loading state for service categories", () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockImplementation(() => new Promise(() => {}));
    renderComponent();

    expect(screen.getByLabelText(/SERVICE CATEGORY/i)).toBeInTheDocument();
    expect(screen.getByText(/Loading available service categories.../i)).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /SERVICE CATEGORY/i })).toBeDisabled();
  });

  it("2. Successfully loads and renders service categories from backend without hardcoded list", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        data: [
          { categoryId: 1, categoryName: "Road Repair & Potholes", value: "Road Repair & Potholes", label: "Road Repair & Potholes" },
          { categoryId: 2, categoryName: "Street Lighting & Electrical", value: "Street Lighting & Electrical", label: "Street Lighting & Electrical" },
          { categoryId: 3, categoryName: "Sanitation & Solid Waste Management", value: "Sanitation & Solid Waste Management", label: "Sanitation & Solid Waste Management" },
        ],
      },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: /SERVICE CATEGORY/i })).not.toBeDisabled();
    });

    expect(screen.getByRole("option", { name: "Road Repair & Potholes" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Street Lighting & Electrical" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Sanitation & Solid Waste Management" })).toBeInTheDocument();
  });

  it("3. Deduplicates categories and filters out empty or null entries safely", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        data: [
          { categoryName: "Road Repair & Potholes", value: "Road Repair & Potholes", label: "Road Repair & Potholes" },
          { categoryName: "Road Repair & Potholes", value: "Road Repair & Potholes", label: "Road Repair & Potholes" },
          { categoryName: "", value: "", label: "" },
          { categoryName: "   ", value: "   ", label: "   " },
          { categoryName: "Water Supply & Pipeline Repairs", value: "Water Supply & Pipeline Repairs", label: "Water Supply & Pipeline Repairs" },
        ],
      },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: /SERVICE CATEGORY/i })).not.toBeDisabled();
    });

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent("Road Repair & Potholes");
    expect(options[1]).toHaveTextContent("Water Supply & Pipeline Repairs");
  });

  it("4. Displays empty state message when backend returns zero categories", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: [] },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText(/No service categories are currently available/i).length).toBeGreaterThan(0);
    });

    expect(screen.getByRole("combobox", { name: /SERVICE CATEGORY/i })).toBeDisabled();
  });

  it("5. Handles API failure gracefully with clear error state and prevents submission", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("Network Error"));

    renderComponent();

    await waitFor(() => {
      expect(screen.getAllByText(/Failed to load service categories/i).length).toBeGreaterThan(0);
    });

    expect(screen.getByRole("combobox", { name: /SERVICE CATEGORY/i })).toBeDisabled();
  });

  it("6. Submits canonical selected category value in registration payload", async () => {
    (apiClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        data: [
          { value: "Water Supply & Pipeline Repairs", label: "Water Supply & Pipeline Repairs" },
          { value: "Road Repair & Potholes", label: "Road Repair & Potholes" },
        ],
      },
    });

    (apiClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { customerRef: "EP-000100", email: "vendor@company.gov" },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: /SERVICE CATEGORY/i })).not.toBeDisabled();
    });

    fireEvent.change(screen.getByLabelText(/COMPANY NAME/i), { target: { value: "Apex Contracting Ltd" } });
    fireEvent.change(screen.getByLabelText(/REGISTRATION \/ LICENSE #/i), { target: { value: "MUNI-LIC-2026-99" } });
    fireEvent.change(screen.getByLabelText(/CONTACT PERSON/i), { target: { value: "Rajesh Sharma" } });
    fireEvent.change(screen.getByLabelText(/OFFICIAL EMAIL/i), { target: { value: "vendor@company.gov" } });
    fireEvent.change(screen.getByLabelText(/PHONE NUMBER/i), { target: { value: "+919876543210" } });
    fireEvent.change(screen.getByRole("combobox", { name: /SERVICE CATEGORY/i }), { target: { value: "Water Supply & Pipeline Repairs" } });
    fireEvent.change(screen.getByLabelText(/^PASSWORD \*/i), { target: { value: "Password123!" } });
    fireEvent.change(screen.getByLabelText(/CONFIRM PASSWORD/i), { target: { value: "Password123!" } });
    fireEvent.click(screen.getByRole("checkbox"));

    const submitBtn = screen.getByRole("button", { name: /Submit Execution Provider Application/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        "/users/register/execution-provider",
        expect.objectContaining({
          companyName: "Apex Contracting Ltd",
          licenseNumber: "MUNI-LIC-2026-99",
          contactPerson: "Rajesh Sharma",
          email: "vendor@company.gov",
          phoneNumber: "+919876543210",
          serviceCategory: "Water Supply & Pipeline Repairs",
          password: "Password123!",
        })
      );
    });
  });
});
