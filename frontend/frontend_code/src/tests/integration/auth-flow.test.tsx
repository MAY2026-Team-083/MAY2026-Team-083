import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { FirstLoginPasswordPage } from "../../modules/auth/pages/FirstLoginPasswordPage";

const { mockNavigate, mockChangePassword, mockAuthUser, mockUpdateUser } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockChangePassword: vi.fn(),
  mockUpdateUser: vi.fn(),
  mockAuthUser: { userId: 42, email: "user@example.com", role: "DEPARTMENT_OFFICER" },
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: mockAuthUser,
    isAuthenticated: true,
    updateUser: mockUpdateUser,
  }),
}));

vi.mock("@/modules/profile/api", () => ({
  changePassword: (...args: any[]) => mockChangePassword(...args),
}));

describe("FirstLoginPasswordPage Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders first login notice and password form controls", () => {
    render(
      <MemoryRouter>
        <FirstLoginPasswordPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/First-time login detected/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter temporary code")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Create secure password")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Repeat new password")).toBeInTheDocument();
  });

  it("validates passwords matching and complexity requirements", async () => {
    render(
      <MemoryRouter>
        <FirstLoginPasswordPage />
      </MemoryRouter>
    );

    const tempInput = screen.getByPlaceholderText("Enter temporary code");
    const newInput = screen.getByPlaceholderText("Create secure password");
    const confirmInput = screen.getByPlaceholderText("Repeat new password");
    const submitBtn = screen.getByRole("button", { name: /Set Password & Continue/i });

    fireEvent.change(tempInput, { target: { value: "temp123" } });
    fireEvent.change(newInput, { target: { value: "short" } });
    fireEvent.change(confirmInput, { target: { value: "short" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Your new password does not meet all requirements/i)).toBeInTheDocument();
    });

    expect(mockChangePassword).not.toHaveBeenCalled();
  });

  it("submits valid password change request to backend API and shows success screen", async () => {
    mockChangePassword.mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter>
        <FirstLoginPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("Enter temporary code"), { target: { value: "TempPass123!" } });
    fireEvent.change(screen.getByPlaceholderText("Create secure password"), { target: { value: "StrongPass#2026" } });
    fireEvent.change(screen.getByPlaceholderText("Repeat new password"), { target: { value: "StrongPass#2026" } });
    fireEvent.click(screen.getByRole("button", { name: /Set Password & Continue/i }));

    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalledWith(42, {
        currentPassword: "TempPass123!",
        newPassword: "StrongPass#2026",
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/Password Updated/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Continue to Dashboard/i }));
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });

  it("displays backend error message on password change failure", async () => {
    mockChangePassword.mockRejectedValueOnce({
      response: { data: { error: { message: "Current password is incorrect." } } },
    });

    render(
      <MemoryRouter>
        <FirstLoginPasswordPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("Enter temporary code"), { target: { value: "WrongTemp123!" } });
    fireEvent.change(screen.getByPlaceholderText("Create secure password"), { target: { value: "StrongPass#2026" } });
    fireEvent.change(screen.getByPlaceholderText("Repeat new password"), { target: { value: "StrongPass#2026" } });
    fireEvent.click(screen.getByRole("button", { name: /Set Password & Continue/i }));

    await waitFor(() => {
      expect(screen.getByText(/Current password is incorrect/i)).toBeInTheDocument();
    });

    expect(screen.queryByText(/Password Updated/i)).not.toBeInTheDocument();
  });
});
