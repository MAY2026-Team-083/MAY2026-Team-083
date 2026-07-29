/*
==========================================================
BACKEND INTEGRATION — AUTH MODULE

Purpose:
User authentication, session lifecycle, token refresh, and password recovery.

API:
- POST /auth/login
- POST /auth/logout
- POST /auth/token/refresh
- POST /auth/password/forgot
- POST /auth/password/reset

React Query:
Handled via AuthContext login/logout methods and auth mutations.

Request DTO:
LoginRequest, RefreshTokenRequest, ForgotPasswordRequest, ResetPasswordRequest

Response DTO:
LoginResponse (user profile + JWT accessToken & refreshToken envelope)

Expected Flow:
1. Submit credentials -> recibir JWT token pair.
2. Store accessToken in memory / localStorage.
3. Automatically attach Bearer token to all subsequent API requests.

Cache Updates:
- Clear AuthContext state on logout.
- Invalidate user query on token refresh.

Authentication:
Public for login/forgot/reset; Bearer token for authenticated session.

Documentation:
docs/Project_docs_offical/05_List_of_APIs_with_Interface/01-authentication-authorization-apis.md
==========================================================
*/

import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/config/api-endpoints";
import type { LoginRequest, LoginResponse } from "./types";

export const authApi = {
  login: (data: LoginRequest) =>
    apiClient.post<LoginResponse>(API_ENDPOINTS.AUTH.LOGIN, data),

  logout: () =>
    apiClient.post(API_ENDPOINTS.AUTH.LOGOUT),

  refreshToken: (refreshToken: string) =>
    apiClient.post<LoginResponse>(API_ENDPOINTS.AUTH.REFRESH, { refreshToken }),

  forgotPassword: (email: string) =>
    apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email }),

  resetPassword: (token: string, newPassword: string) =>
    apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, { token, newPassword }),
};
