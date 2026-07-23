import { type UserRole } from "@/types/enums";

export interface UserProfile {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: string;
  phone?: string;
  department?: string;
  joinedAt?: string;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
