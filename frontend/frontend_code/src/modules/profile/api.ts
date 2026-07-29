/*
==========================================================
BACKEND INTEGRATION — PROFILE MODULE

Purpose:
User profile retrieval, role-aware profile update, and password change.

API:
- GET /users/me or /api/v1/profile
- PATCH /users/{id} or PUT /api/v1/profile
- PATCH /users/{id}/password or POST /api/v1/profile/password

React Query:
useProfile, useUpdateProfile, useChangePassword

Request DTO:
UpdateProfileRequest, ChangePasswordRequest

Response DTO:
ApiResponse<UserProfile>

Expected Flow:
1. Fetch logged-in user profile on page load.
2. Form submission updates personal info or security credentials.
3. Invalidate ["profile"] query key upon successful mutation.

Cache Updates:
- invalidateQueries({ queryKey: ["profile"] })
- invalidateQueries({ queryKey: ["user"] })

Authentication:
Bearer Token Required

Permissions:
All Authenticated Roles (Citizen, Officer, Exec Provider, Analyst)

Documentation:
docs/Project_docs_offical/05_List_of_APIs_with_Interface/02-user-management-apis.md
==========================================================
*/

import { apiClient as api } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";
import type { UserProfile, UpdateProfileRequest, ChangePasswordRequest } from "./types";

const BASE_URL = "/api/v1/profile";

export async function getProfile(): Promise<ApiResponse<UserProfile>> {
  const response = await api.get<ApiResponse<UserProfile>>(BASE_URL);
  return response.data;
}

export async function updateProfile(request: UpdateProfileRequest): Promise<ApiResponse<UserProfile>> {
  const response = await api.put<ApiResponse<UserProfile>>(BASE_URL, request);
  return response.data;
}

export async function changePassword(request: ChangePasswordRequest): Promise<ApiResponse<void>> {
  const response = await api.post<ApiResponse<void>>(`${BASE_URL}/password`, request);
  return response.data;
}
