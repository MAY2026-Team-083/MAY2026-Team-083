import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/config/api-endpoints";
import type { Department, DepartmentOfficer } from "./types";

export const departmentsApi = {
  list: () => apiClient.get<Department[]>(API_ENDPOINTS.DEPARTMENTS.LIST),
  getById: (id: number | string) => apiClient.get<Department>(API_ENDPOINTS.DEPARTMENTS.DETAIL(id)),
  create: (data: Partial<Department>) => apiClient.post<Department>(API_ENDPOINTS.DEPARTMENTS.CREATE, data),
  update: (id: number | string, data: Partial<Department>) => apiClient.patch<Department>(API_ENDPOINTS.DEPARTMENTS.UPDATE(id), data),
  getOfficers: (id: number | string) => apiClient.get<DepartmentOfficer[]>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id)),
  addOfficer: (id: number | string, data: Partial<DepartmentOfficer>) => apiClient.post<DepartmentOfficer>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id), data),
  removeOfficer: (deptId: number | string, officerId: number | string) => apiClient.delete(API_ENDPOINTS.DEPARTMENTS.REMOVE_OFFICER(deptId, officerId)),
};
