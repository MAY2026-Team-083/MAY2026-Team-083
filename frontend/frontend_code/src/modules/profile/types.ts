import { UserRole } from "@/types/enums";

export interface UserProfile {
  userId: number;
  fullName: string | null;
  email: string;
  phoneNumber?: string | null;
  role: UserRole;
  status: string;
  createdAt?: string;

  // Citizen
  address?: string | null;
  ward?: string | null;
  city?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  customerRef?: string | null;

  // Officer / Analyst
  employeeId?: string | null;
  designation?: string | null;
  departmentId?: number | null;
  jurisdiction?: string | null;

  // Exec Provider
  providerId?: string | null;
  providerType?: string | null;
  organizationName?: string | null;
  specialization?: string | null;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phoneNumber?: string;
  address?: string;
  ward?: string;
  city?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  designation?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
