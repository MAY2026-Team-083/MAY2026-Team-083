export type DepartmentStatus = "Active" | "Monitoring" | "Under Review";

export interface DepartmentOfficer {
  userId: number;
  employeeId: string;
  fullName?: string | null;
  designation?: string | null;
}

export interface DepartmentOfficerUI extends DepartmentOfficer {
  id?: string;
  name?: string;
  role?: string;
  email?: string;
  focus?: string;
  workload?: number;
  status?: "Available" | "Busy" | "Training";
}

export interface DepartmentSlaPolicy {
  id?: string;
  category?: string;
  targetHours?: number;
  escalationLevel?: string;
  description?: string;
}

export interface EscalationItem {
  id?: string;
  title?: string;
  department?: string;
  severity?: "High" | "Medium" | "Low";
  ageHours?: number;
  dueInHours?: number;
  status?: string;
}

export interface DepartmentResponse {
  departmentId: number;
  departmentName: string;
  description?: string | null;
  email?: string | null;
  contactNumber?: string | null;
}

export interface Department extends DepartmentResponse {
  id?: string;
  name?: string;
  code?: string;
  jurisdiction?: string;
  head?: string;
  status?: DepartmentStatus;
  serviceScore?: number;
  complaintVolume?: number;
  avgResolutionHours?: number;
  color?: string;
  officers?: DepartmentOfficer[];
  slaPolicies?: DepartmentSlaPolicy[];
  escalations?: EscalationItem[];
}

export interface DepartmentCreateRequest {
  departmentName: string;
  description?: string;
  email?: string;
  contactNumber?: string;
}

export interface OfficerCreateRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  employeeId: string;
  designation?: string;
  temporaryPassword?: string;
}

export interface OfficerCreateResponse {
  userId: number;
  employeeId: string;
  departmentId: number;
  email: string;
}
