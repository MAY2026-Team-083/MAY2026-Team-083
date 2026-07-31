import { UserRole } from "@/types/enums";

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  ward?: string;
  designation?: string;
  phone?: string;
  status: "ACTIVE" | "INACTIVE";
}

export const mockUsers: UserRecord[] = [
  { id: 1, name: "Citizen User", email: "citizen@civicsaathi.gov.in", role: UserRole.CITIZEN, ward: "Ward 4", phone: "+91 98765 43210", status: "ACTIVE" },
  { id: 2, name: "Department Officer", email: "officer@civicsaathi.gov.in", role: UserRole.DEPARTMENT_OFFICER, department: "Public Works & Roads", designation: "Assistant Executive Engineer", phone: "+91 98765 43211", status: "ACTIVE" },
  { id: 3, name: "Execution Provider", email: "vendor@civicsaathi.gov.in", role: UserRole.EXECUTION_PROVIDER, department: "Apex InfraTech", designation: "Project Lead", phone: "+91 98765 43212", status: "ACTIVE" },
  { id: 4, name: "Government Analyst", email: "analyst@civicsaathi.gov.in", role: UserRole.GOVERNMENT_ANALYST, department: "Municipal Intelligence Cell", designation: "Lead BI Analyst", phone: "+91 98765 43213", status: "ACTIVE" },
  { id: 5, name: "Super Admin", email: "admin@civicsaathi.gov.in", role: UserRole.GOVERNMENT_ANALYST, department: "Commissioners Office", designation: "Chief Technology Officer", phone: "+91 98765 43214", status: "ACTIVE" },

  // Additional Citizens
  { id: 10, name: "Aarav Sharma", email: "aarav.sharma@example.com", role: UserRole.CITIZEN, ward: "Ward 12", phone: "+91 98111 22334", status: "ACTIVE" },
  { id: 11, name: "Diya Patel", email: "diya.patel@example.com", role: UserRole.CITIZEN, ward: "Ward 18", phone: "+91 98222 33445", status: "ACTIVE" },
  { id: 12, name: "Rohan Gupta", email: "rohan.gupta@example.com", role: UserRole.CITIZEN, ward: "Ward 42", phone: "+91 98333 44556", status: "ACTIVE" },

  // Additional Officers
  { id: 20, name: "Suresh Kumar", email: "suresh.k@bbmp.gov.in", role: UserRole.DEPARTMENT_OFFICER, department: "Water Supply & Sewerage", designation: "Chief Engineer", phone: "+91 98444 55667", status: "ACTIVE" },
  { id: 21, name: "Priya Sharma", email: "priya.s@bbmp.gov.in", role: UserRole.DEPARTMENT_OFFICER, department: "Solid Waste Management", designation: "Zone Supervisor", phone: "+91 98555 66778", status: "ACTIVE" },

  // Additional Vendors
  { id: 30, name: "GreenGrid Power Corp", email: "contact@greengrid.com", role: UserRole.EXECUTION_PROVIDER, designation: "Vendor Director", phone: "+91 98666 77889", status: "ACTIVE" },
  { id: 31, name: "HydroFlow Systems", email: "bids@hydroflow.com", role: UserRole.EXECUTION_PROVIDER, designation: "Technical Representative", phone: "+91 98777 88990", status: "ACTIVE" },
];
