import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/config/api-endpoints";
import type { Envelope } from "@/types/api";
import type { LoginRequest, TokenPairData, ForgotPasswordRequest, ResetPasswordRequest } from "./types";

export const authApi = {
  login: async (data: LoginRequest): Promise<TokenPairData> => {
    const response = await apiClient.post<Envelope<TokenPairData>>(API_ENDPOINTS.AUTH.LOGIN, data);
    return response.data.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  },

  refreshToken: async (refreshToken: string): Promise<TokenPairData> => {
    const response = await apiClient.post<Envelope<TokenPairData>>(API_ENDPOINTS.AUTH.REFRESH, { refreshToken });
    return response.data.data;
  },

  forgotPassword: async (data: ForgotPasswordRequest): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, data);
  },

  resetPassword: async (data: ResetPasswordRequest): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, data);
  },
};
