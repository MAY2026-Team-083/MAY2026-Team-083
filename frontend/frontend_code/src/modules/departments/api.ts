import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/config/api-endpoints";
import type { Envelope, ListEnvelope } from "@/types/api";
import type { Department, DepartmentOfficer, DepartmentCreateRequest, OfficerCreateRequest, OfficerCreateResponse, DepartmentResponse } from "./types";

export const departmentsApi = {
  list: (params?: { page?: number; pageSize?: number }) =>
    apiClient
      .get<ListEnvelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.LIST, { params })
      .then((res) => res.data),

  options: () =>
    apiClient
      .get<Envelope<DepartmentResponse[]>>("/departments/options")
      .then((res) => res.data.data),

  getById: (id: number | string) =>
    apiClient
      .get<Envelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.DETAIL(id))
      .then((res) => res.data.data),

  create: (data: DepartmentCreateRequest) =>
    apiClient
      .post<Envelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.CREATE, data)
      .then((res) => res.data.data),

  update: (id: number | string, data: Partial<DepartmentCreateRequest>) =>
    apiClient
      .patch<Envelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.UPDATE(id), data)
      .then((res) => res.data.data),

  getOfficers: (id: number | string) =>
    apiClient
      .get<Envelope<DepartmentOfficer[]>>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id))
      .then((res) => res.data.data),

  addOfficer: (id: number | string, data: OfficerCreateRequest) =>
    apiClient
      .post<Envelope<OfficerCreateResponse>>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id), data)
      .then((res) => res.data.data),

  removeOfficer: (deptId: number | string, officerId: number | string) =>
    apiClient
      .delete(API_ENDPOINTS.DEPARTMENTS.REMOVE_OFFICER(deptId, officerId))
      .then((res) => res.data),
};
