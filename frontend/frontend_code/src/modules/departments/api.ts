import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/config/api-endpoints";
import type { Envelope, ListEnvelope } from "@/types/api";
import type { Department, DepartmentOfficer, DepartmentOfficerResponse, DepartmentCreateRequest, OfficerCreateRequest, OfficerCreateResponse, DepartmentResponse } from "./types";

export const departmentsApi = {
  list: (params?: { page?: number; pageSize?: number }) =>
    apiClient
      .get<ListEnvelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.LIST, { params })
      .then((res) => res.data as unknown as ListEnvelope<Department>),

  options: () =>
    apiClient
      .get<Envelope<DepartmentResponse[]>>("/departments/options")
      .then((res) => res.data.data as unknown as Department[]),

  getById: (id: number | string) =>
    apiClient
      .get<Envelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.DETAIL(id))
      .then((res) => res.data.data as unknown as Department),

  create: (data: DepartmentCreateRequest) =>
    apiClient
      .post<Envelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.CREATE, data)
      .then((res) => res.data.data as unknown as Department),

  update: (id: number | string, data: Partial<DepartmentCreateRequest>) =>
    apiClient
      .patch<Envelope<DepartmentResponse>>(API_ENDPOINTS.DEPARTMENTS.UPDATE(id), data)
      .then((res) => res.data.data as unknown as Department),

  getOfficers: (id: number | string) =>
    apiClient
      .get<Envelope<DepartmentOfficerResponse[]>>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id))
      .then((res) => res.data.data as unknown as DepartmentOfficer[]),

  addOfficer: (id: number | string, data: OfficerCreateRequest) =>
    apiClient
      .post<Envelope<OfficerCreateResponse>>(API_ENDPOINTS.DEPARTMENTS.OFFICERS(id), data)
      .then((res) => res.data.data),

  removeOfficer: (deptId: number | string, officerId: number | string) =>
    apiClient
      .delete(API_ENDPOINTS.DEPARTMENTS.REMOVE_OFFICER(deptId, officerId))
      .then((res) => res.data),
};
