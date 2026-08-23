import { UserRole } from "@/types/enums";

export interface UserProfile {
  userId: number;
  fullName: string | null;
  email: string;
  phoneNumber?: string | null;
  role: UserRole;
  status: string;
  isVerified?: boolean;
  lastLoginAt?: string | null;
  previousLoginAt?: string | null;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  slaWarnings?: boolean;
  createdAt?: string;

  // Citizen
  address?: string | null;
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
  designation?: string;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  slaWarnings?: boolean;
}

export interface QuickStats {
  submitted: number;
  resolved: number;
  pending: number;
  avgDays: string;
}

export interface UserActivityLog {
  logId: number;
  action: string;
  details?: string | null;
  createdAt: string;
}

export interface SystemFeedbackRequest {
  category: string;
  message: string;
}

export interface SystemFeedbackResponse {
  feedbackId: number;
  category: string;
  message: string;
  createdAt: string;
}

export interface RolePermissionItem {
  permissionId: string;
  name: string;
  description: string;
  granted: boolean;
}

export interface RolePermissionsResponse {
  role: UserRole;
  roleName: string;
  permissions: RolePermissionItem[];
}
