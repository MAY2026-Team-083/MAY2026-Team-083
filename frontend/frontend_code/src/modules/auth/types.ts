import { UserRole } from "@/types/enums";

export type RegistrationTabType = "citizen" | "execution-provider";

export interface LoginRequest {
  email: string;
  password?: string;
  otp?: string;
}

export interface AuthUser {
  userId: number;
  fullName: string | null;
  email: string;
  role: UserRole;
  status: string;
  isVerified?: boolean;
  lastLoginAt?: string | null;
  previousLoginAt?: string | null;
  mustChangePassword?: boolean;
  phoneNumber?: string;
  address?: string;
  ward?: string;
  avatarUrl?: string;
}

export interface TokenPairData {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: AuthUser;
}

export interface LoginResponse {
  data: TokenPairData;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
}
