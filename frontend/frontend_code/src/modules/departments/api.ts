import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/config/api-endpoints";
import type { Envelope, ListEnvelope } from "@/types/api";
import type { Department, DepartmentOfficer } from "./types";

export const departmentsApi = {
  list: (params?: { page?: number; pageSize?: number }) =>
    apiClient
      .get<ListEnvelope<Department>>(API_ENDPOINTS.DEPARTMENTS.LIST, { params })
      .then((res) => res.data),

  options: () =>
    apiClient
      .get<Envelope<Department[]>>("/departments/options")
      .then((res) => res.data.data),

  getById: (id: number | string) =>
    apiClient
      .get<Envelope<Department>>(API_ENDPOINTS.DEPARTMENTS.DETAIL(id))
      .then((res) => res.data.data),

  create: (data: Partial<Department>) =>
    apiClient
      .post<Envelope<Department>>(API_ENDPOINTS.DEPARTMENTS.CREATE, data)
      .then((res) => res.data.data),

  update: (id: number | string, data: Partial<Department>) =>
    apiClient
      .patch<Envelope<Department>>(API_ENDPOINTS.DEPARTMENTS.UPDATE(id), data)
      .then((res) => res.data.data),

  getOfficers: (id: number | string) =>
    apiClient
      .get<Envelope<DepartmentOfficer[]>>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id))
      .then((res) => res.data.data),

  addOfficer: (id: number | string, data: Partial<DepartmentOfficer>) =>
    apiClient
      .post<Envelope<DepartmentOfficer>>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id), data)
      .then((res) => res.data.data),

  removeOfficer: (deptId: number | string, officerId: number | string) =>
    apiClient
      .delete(API_ENDPOINTS.DEPARTMENTS.REMOVE_OFFICER(deptId, officerId))
      .then((res) => res.data),
};
