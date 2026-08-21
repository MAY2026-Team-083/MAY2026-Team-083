import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { LoginPage } from "@/modules/auth/pages/LoginPage";
import { authApi } from "@/modules/auth/api";

const mockLogin = vi.fn();
const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    isInitializing: false,
    login: mockLogin,
    logout: vi.fn(),
    updateUser: vi.fn(),
  }),
}));

vi.mock("@/modules/auth/api", () => ({
  authApi: {
    login: vi.fn(),
  },
}));

describe("LoginPage Invalid Login & State Preservation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("failed login does not reload/navigate, preserves entered email, and shows error message", async () => {
    (authApi.login as any).mockRejectedValueOnce({
      response: { status: 401, data: { detail: "Incorrect email address or password." } },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText(/j.doe@city.gov/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);
    const submitBtn = screen.getByRole("button", { name: /Login/i });

    fireEvent.change(emailInput, { target: { value: "wrong@example.com" } });
    fireEvent.change(passwordInput, { target: { value: "WrongPassword123" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: "wrong@example.com",
        password: "WrongPassword123",
      });
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Incorrect email address or password. Please check your credentials and try again./i)
      ).toBeInTheDocument();
    });

    // Form value remains preserved
    expect(emailInput).toHaveValue("wrong@example.com");

    // Navigation must NOT happen on failure
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("client side validation prevents API submission for invalid email formats without navigation", async () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText(/j.doe@city.gov/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);
    const submitBtn = screen.getByRole("button", { name: /Login/i });

    fireEvent.change(emailInput, { target: { value: "abc@" } });
    fireEvent.change(passwordInput, { target: { value: "WrongPassword123" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Please enter a valid email address format.");
    });

    expect(authApi.login).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(emailInput).toHaveValue("abc@");
  });
});
