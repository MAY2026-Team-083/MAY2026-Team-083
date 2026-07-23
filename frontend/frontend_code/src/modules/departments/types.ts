export type DepartmentStatus = "Active" | "Monitoring" | "Under Review";

export interface DepartmentOfficer {
  id: string;
  name: string;
  role: string;
  email: string;
  focus: string;
  workload: number;
  status: "Available" | "Busy" | "Training";
}

export interface DepartmentSlaPolicy {
  id: string;
  category: string;
  targetHours: number;
  escalationLevel: string;
  description: string;
}

export interface EscalationItem {
  id: string;
  title: string;
  department: string;
  severity: "High" | "Medium" | "Low";
  ageHours: number;
  dueInHours: number;
  status: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  jurisdiction: string;
  head: string;
  status: DepartmentStatus;
  serviceScore: number;
  complaintVolume: number;
  avgResolutionHours: number;
  color: string;
  officers: DepartmentOfficer[];
  slaPolicies: DepartmentSlaPolicy[];
  escalations: EscalationItem[];
}
