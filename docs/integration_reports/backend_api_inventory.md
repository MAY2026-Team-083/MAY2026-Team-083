# Backend API Inventory (Authoritative API Contract)

**Base URL Prefix:** `/api/v1`  
**Response Wrapping Convention:**
- Single objects wrapped in `Envelope[T]` -> `{ "data": T }`
- Lists wrapped in `ListEnvelope[T]` -> `{ "data": T[], "meta": { "page": int, "pageSize": int, "totalItems": int, "totalPages": int } }`
- Wire JSON properties use **`camelCase`** via Pydantic `CamelModel` (`populate_by_name=True`).

---

## 1. Authentication (`/api/v1/auth`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/login` | `login` | No | None | `LoginRequest` (`email`, `password`) | `Envelope[TokenPairData]` | 200 OK | None | None |
| `POST` | `/api/v1/auth/logout` | `logout` | Yes (Bearer) | Any | None | None | 204 No Content | None | None |
| `POST` | `/api/v1/auth/token/refresh` | `refresh_token` | No | None | `RefreshRequest` (`refreshToken`) | `Envelope[TokenPairData]` | 200 OK | None | None |
| `GET` | `/api/v1/auth/me` | `me` | Yes (Bearer) | Any | None | `Envelope[AuthUser]` | 200 OK | None | None |
| `POST` | `/api/v1/auth/password/forgot` | `forgot_password` | No | None | `ForgotPasswordRequest` (`email`) | None | 202 Accepted | None | None |
| `POST` | `/api/v1/auth/password/reset` | `reset_password` | No | None | `ResetPasswordRequest` (`resetToken`, `newPassword`) | None | 204 No Content | None | None |

---

## 2. Users / Profile (`/api/v1/users`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/users/register` | `register` | No | None | `RegisterRequest` | `Envelope[RegisterResponseData]` | 201 Created | None | None |
| `GET` | `/api/v1/users/me` | `get_me` | Yes (Bearer) | Any | None | `Envelope[UserProfile]` | 200 OK | None | None |
| `GET` | `/api/v1/users/{user_id}` | `get_user` | Yes (Bearer) | Any | None | `Envelope[UserProfile]` | 200 OK | None | `user_id`: int |
| `PATCH` | `/api/v1/users/{user_id}` | `update_user` | Yes (Bearer) | Any | `UserUpdateRequest` | `Envelope[UserProfile]` | 200 OK | None | `user_id`: int |
| `PATCH` | `/api/v1/users/{user_id}/password` | `change_password` | Yes (Bearer) | Any | `ChangePasswordRequest` | None | 204 No Content | None | `user_id`: int |

---

## 3. Complaints (`/api/v1/complaints`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/complaints` | `create_complaint` | Yes (Bearer) | `CITIZEN` | `ComplaintCreateRequest` | `Envelope[ComplaintResponse]` | 201 Created | None | None |
| `GET` | `/api/v1/complaints` | `list_complaints` | Yes (Bearer) | Any | None | `ListEnvelope[ComplaintResponse]` | 200 OK | `page`, `page_size`/`pageSize`, `status`, `categoryId`, `ward`, `citizenId`, `departmentId`, `dateFrom`, `dateTo` | None |
| `GET` | `/api/v1/complaints/my` | `list_my_complaints` | Yes (Bearer) | `CITIZEN` | None | `ListEnvelope[ComplaintResponse]` | 200 OK | `page`, `pageSize`, `status`, `categoryId`, `ward`, `dateFrom`, `dateTo` | None |
| `GET` | `/api/v1/complaints/dashboard-summary` | `get_complaint_dashboard_summary` | Yes (Bearer) | Any | None | `Envelope[DashboardSummaryData]` | 200 OK | None | None |
| `GET` | `/api/v1/complaints/officer-dashboard-summary` | `get_officer_dashboard_summary` | Yes (Bearer) | Any | None | `Envelope[OfficerSummaryData]` | 200 OK | None | None |
| `GET` | `/api/v1/complaints/{complaint_id}` | `get_complaint` | Yes (Bearer) | Any | None | `Envelope[ComplaintResponse]` | 200 OK | None | `complaint_id`: int |
| `PUT` | `/api/v1/complaints/{complaint_id}` | `replace_complaint` | Yes (Bearer) | Any | `ComplaintUpdateRequest` | `Envelope[ComplaintResponse]` | 200 OK | None | `complaint_id`: int |
| `PATCH` | `/api/v1/complaints/{complaint_id}` | `update_complaint` | Yes (Bearer) | Any | `ComplaintUpdateRequest` | `Envelope[ComplaintResponse]` | 200 OK | None | `complaint_id`: int |
| `GET` | `/api/v1/complaints/{complaint_id}/history` | `get_complaint_history` | Yes (Bearer) | Any | None | `Envelope[list[ComplaintStatusHistoryItem]]` | 200 OK | None | `complaint_id`: int |
| `POST` | `/api/v1/complaints/{complaint_id}/confirm` | `confirm_complaint` | Yes (Bearer) | `DEPARTMENT_OFFICER` | `ComplaintConfirmRequest` | `Envelope[ComplaintResponse]` | 200 OK | None | `complaint_id`: int |
| `POST` | `/api/v1/complaints/{complaint_id}/reopen` | `reopen_complaint` | Yes (Bearer) | Any | `ComplaintReopenRequest` | `Envelope[ComplaintResponse]` | 201 Created | None | `complaint_id`: int |
| `POST` | `/api/v1/complaints/{complaint_id}/close` | `close_complaint` | Yes (Bearer) | `DEPARTMENT_OFFICER` | None | `Envelope[CloseComplaintResponseData]` | 200 OK | None | `complaint_id`: int |

---

## 4. Assignments (`/api/v1`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/complaints/{complaint_id}/assignments` | `create_assignment` | Yes (Bearer) | `DEPARTMENT_OFFICER` | `AssignmentCreateRequest` | `Envelope[AssignmentResponse]` | 201 Created | None | `complaint_id`: int |
| `GET` | `/api/v1/complaints/{complaint_id}/assignments` | `list_assignments` | Yes (Bearer) | Any | None | `Envelope[list[AssignmentResponse]]` | 200 OK | None | `complaint_id`: int |
| `PATCH` | `/api/v1/assignments/{assignment_id}` | `update_assignment` | Yes (Bearer) | `DEPARTMENT_OFFICER` | `AssignmentUpdateRequest` | `Envelope[AssignmentResponse]` | 200 OK | None | `assignment_id`: int |
| `DELETE` | `/api/v1/assignments/{assignment_id}` | `delete_assignment` | Yes (Bearer) | `DEPARTMENT_OFFICER` | None | None | 204 No Content | None | `assignment_id`: int |

---

## 5. Work Orders (`/api/v1`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/assignments/{assignment_id}/work-orders` | `create_work_order` | Yes (Bearer) | `DEPARTMENT_OFFICER` | `WorkOrderCreateRequest` | `Envelope[WorkOrderResponse]` | 201 Created | None | `assignment_id`: int |
| `GET` | `/api/v1/work-orders/{work_order_id}` | `get_work_order` | Yes (Bearer) | Any | None | `Envelope[WorkOrderResponse]` | 200 OK | None | `work_order_id`: int |
| `GET` | `/api/v1/work-orders` | `list_work_orders` | Yes (Bearer) | Any | None | `ListEnvelope[WorkOrderResponse]` | 200 OK | `page`, `pageSize`, `executionProviderId`, `workStatus`, `overdue` | None |
| `PATCH` | `/api/v1/work-orders/{work_order_id}` | `update_work_order` | Yes (Bearer) | `EXECUTION_PROVIDER` | `WorkOrderUpdateRequest` | `Envelope[WorkOrderResponse]` | 200 OK | None | `work_order_id`: int |
| `POST` | `/api/v1/work-orders/{work_order_id}/completion-proof` | `submit_completion_proof` | Yes (Bearer) | `EXECUTION_PROVIDER` | Multipart (`after_file`, `remarks`) | `Envelope[VerificationResponse]` | 201 Created | None | `work_order_id`: int |
| `GET` | `/api/v1/work-orders/{work_order_id}/verification` | `get_verification` | Yes (Bearer) | Any | None | `Envelope[VerificationResponse]` | 200 OK | None | `work_order_id`: int |
| `POST` | `/api/v1/work-orders/{work_order_id}/verify` | `verify_work_order` | Yes (Bearer) | `DEPARTMENT_OFFICER` | `VerifyRequest` | `Envelope[VerificationResponse]` | 200 OK | None | `work_order_id`: int |
| `POST` | `/api/v1/work-orders/{work_order_id}/return` | `return_work_order` | Yes (Bearer) | `DEPARTMENT_OFFICER` | `ReturnWorkOrderRequest` | `Envelope[VerificationResponse]` | 200 OK | None | `work_order_id`: int |

---

## 6. Work Order Batches (`/api/v1/work-order-batches`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/work-order-batches` | `create_batch` | Yes (Bearer) | `DEPARTMENT_OFFICER` | `WorkOrderBatchCreateRequest` | `Envelope[WorkOrderBatchResponse]` | 201 Created | None | None |
| `GET` | `/api/v1/work-order-batches/{batch_id}` | `get_batch` | Yes (Bearer) | Any | None | `Envelope[WorkOrderBatchResponse]` | 200 OK | None | `batch_id`: int |
| `PUT` | `/api/v1/work-order-batches/{batch_id}/work-orders/{work_order_id}` | `add_work_order_to_batch` | Yes (Bearer) | `DEPARTMENT_OFFICER` | None | None | 204 No Content | None | `batch_id`: int, `work_order_id`: int |
| `DELETE` | `/api/v1/work-order-batches/{batch_id}/work-orders/{work_order_id}` | `remove_work_order_from_batch` | Yes (Bearer) | `DEPARTMENT_OFFICER` | None | None | 204 No Content | None | `batch_id`: int, `work_order_id`: int |

---

## 7. Notifications (`/api/v1/notifications`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/notifications` | `list_notifications` | Yes (Bearer) | Any | None | `ListEnvelope[NotificationResponse]` | 200 OK | `page`, `pageSize`, `isRead`, `eventType` | None |
| `GET` | `/api/v1/notifications/summary` | `get_notification_summary` | Yes (Bearer) | Any | None | `Envelope[SummaryData]` | 200 OK | None | None |
| `GET` | `/api/v1/notifications/unread-count` | `get_unread_count` | Yes (Bearer) | Any | None | `Envelope[CountData]` | 200 OK | None | None |
| `GET` | `/api/v1/notifications/{notification_id}` | `get_notification` | Yes (Bearer) | Any | None | `Envelope[NotificationResponse]` | 200 OK | None | `notification_id`: int |
| `PATCH` | `/api/v1/notifications/{notification_id}/read` | `mark_notification_read` | Yes (Bearer) | Any | None | None | 204 No Content | None | `notification_id`: int |
| `PATCH` | `/api/v1/notifications/read-all` | `mark_all_notifications_read` | Yes (Bearer) | Any | None | None | 204 No Content | None | None |
| `POST` | `/api/v1/notifications/mark-all-read` | `mark_all_notifications_read_compat` | Yes (Bearer) | Any | None | None | 204 No Content | None | None |

---

## 8. Departments (`/api/v1/departments`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/departments` | `create_department` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `DepartmentCreateRequest` | `Envelope[DepartmentResponse]` | 201 Created | None | None |
| `GET` | `/api/v1/departments` | `list_departments` | Yes (Bearer) | Any | None | `ListEnvelope[DepartmentResponse]` | 200 OK | `page`, `pageSize` | None |
| `GET` | `/api/v1/departments/options` | `list_department_options` | Yes (Bearer) | Any | None | `Envelope[list[DepartmentResponse]]` | 200 OK | None | None |
| `GET` | `/api/v1/departments/{department_id}` | `get_department` | Yes (Bearer) | Any | None | `Envelope[DepartmentResponse]` | 200 OK | None | `department_id`: int |
| `PATCH` | `/api/v1/departments/{department_id}` | `update_department` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `DepartmentUpdateRequest` | `Envelope[DepartmentResponse]` | 200 OK | None | `department_id`: int |
| `POST` | `/api/v1/departments/{department_id}/officers` | `add_officer` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `OfficerCreateRequest` | `Envelope[OfficerCreateResponseData]` | 201 Created | None | `department_id`: int |
| `GET` | `/api/v1/departments/{department_id}/officers` | `list_officers` | Yes (Bearer) | Any | None | `Envelope[list[OfficerSummary]]` | 200 OK | None | `department_id`: int |
| `DELETE` | `/api/v1/departments/{department_id}/officers/{user_id}` | `remove_officer` | Yes (Bearer) | `GOVERNMENT_ANALYST` | None | None | 204 No Content | None | `department_id`: int, `user_id`: int |

---

## 9. Reports & Dashboards (`/api/v1`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/reports` | `generate_report` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `ReportCreateRequest` | `Envelope[ReportResponse]` | 201 Created | None | None |
| `GET` | `/api/v1/reports` | `list_reports` | Yes (Bearer) | Any | None | `ListEnvelope[ReportResponse]` | 200 OK | `page`, `pageSize`, `reportType`, `dateFrom`, `dateTo` | None |
| `GET` | `/api/v1/reports/{report_id}` | `get_report` | Yes (Bearer) | Any | None | `Envelope[ReportResponse]` | 200 OK | None | `report_id`: int |
| `GET` | `/api/v1/reports/{report_id}/export` | `export_report` | Yes (Bearer) | Any | None | File download (`Response`) | 200 OK | None | `report_id`: int |
| `POST` | `/api/v1/report-schedules` | `create_report_schedule` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `ReportScheduleCreateRequest` | `Envelope[ReportScheduleResponse]` | 201 Created | None | None |
| `GET` | `/api/v1/report-schedules` | `list_report_schedules` | Yes (Bearer) | `GOVERNMENT_ANALYST` | None | `Envelope[list[ReportScheduleResponse]]` | 200 OK | None | None |
| `PATCH` | `/api/v1/report-schedules/{schedule_id}` | `update_report_schedule` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `ReportScheduleUpdateRequest` | `Envelope[ReportScheduleResponse]` | 200 OK | None | `schedule_id`: int |
| `DELETE` | `/api/v1/report-schedules/{schedule_id}` | `delete_report_schedule` | Yes (Bearer) | `GOVERNMENT_ANALYST` | None | None | 204 No Content | None | `schedule_id`: int |
| `GET` | `/api/v1/dashboards/kpi` | `get_kpi_dashboard` | Yes (Bearer) | Any | None | `Envelope[KpiDashboardResponseData]` | 200 OK | `departmentId`, `dateFrom`, `dateTo` | None |

---

## 10. SLA Policies & Escalations (`/api/v1/sla-policies`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/sla-policies` | `create_policy` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `SLAPolicyCreateRequest` | `Envelope[SLAPolicyResponse]` | 201 Created | None | None |
| `GET` | `/api/v1/sla-policies` | `list_policies` | Yes (Bearer) | Any | None | `ListEnvelope[SLAPolicyResponse]` | 200 OK | `page`, `pageSize`, `categoryId` | None |
| `GET` | `/api/v1/sla-policies/kpi-summary` | `get_escalation_kpi_summary` | Yes (Bearer) | Any | None | `Envelope[KpiSummaryData]` | 200 OK | None | None |
| `GET` | `/api/v1/sla-policies/{policy_id}` | `get_policy` | Yes (Bearer) | Any | None | `Envelope[SLAPolicyResponse]` | 200 OK | None | `policy_id`: int |
| `PATCH` | `/api/v1/sla-policies/{policy_id}` | `update_policy` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `SLAPolicyUpdateRequest` | `Envelope[SLAPolicyResponse]` | 200 OK | None | `policy_id`: int |
| `GET` | `/api/v1/sla-policies/{policy_id}/overdue-complaints` | `get_overdue_complaints` | Yes (Bearer) | Any | None | `Envelope[list[OverdueComplaintItem]]` | 200 OK | None | `policy_id`: int |
| `GET` | `/api/v1/sla-policies/{policy_id}/chronic-complaints` | `get_chronic_complaints` | Yes (Bearer) | Any | None | `Envelope[list[ChronicComplaintItem]]` | 200 OK | None | `policy_id`: int |

---

## 11. Categories (`/api/v1/categories`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/categories` | `list_categories` | Yes (Bearer) | Any | None | `Envelope[list[CategoryResponse]]` | 200 OK | None | None |
| `POST` | `/api/v1/categories` | `create_category` | Yes (Bearer) | `GOVERNMENT_ANALYST` | `CategoryCreateRequest` | `Envelope[CategoryResponse]` | 201 Created | None | None |

---

## 12. Locations (`/api/v1`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/api/v1/complaints/{complaint_id}/location` | `get_location` | Yes (Bearer) | Any | None | `Envelope[LocationResponse]` | 200 OK | None | `complaint_id`: int |
| `PUT` | `/api/v1/complaints/{complaint_id}/location` | `update_location` | Yes (Bearer) | Any | `LocationInput` | `Envelope[LocationResponse]` | 200 OK | None | `complaint_id`: int |
| `POST` | `/api/v1/locations/reverse-geocode` | `reverse_geocode` | Yes (Bearer) | Any | `ReverseGeocodeRequest` | `Envelope[ReverseGeocodeResponseData]` | 200 OK | None | None |
| `POST` | `/api/v1/locations/validate` | `validate_location` | Yes (Bearer) | Any | `ValidateLocationRequest` | `Envelope[ValidateLocationResponseData]` | 200 OK | None | None |

---

## 13. Media (`/api/v1`)

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `POST` | `/api/v1/complaints/{complaint_id}/media` | `upload_media` | Yes (Bearer) | Any | Multipart (`file`, `mediaType`, `remarks`) | `Envelope[MediaResponse]` | 201 Created | None | `complaint_id`: int |
| `GET` | `/api/v1/complaints/{complaint_id}/media` | `list_media` | Yes (Bearer) | Any | None | `Envelope[list[MediaResponse]]` | 200 OK | None | `complaint_id`: int |
| `GET` | `/api/v1/media/{media_id}` | `get_media` | Yes (Bearer) | Any | None | `Envelope[MediaResponse]` | 200 OK | None | `media_id`: int |
| `DELETE` | `/api/v1/media/{media_id}` | `delete_media` | Yes (Bearer) | Any | None | None | 204 No Content | None | `media_id`: int |

---

## 14. Health Check

| HTTP Method | Complete Path | Function | Auth Required | Required Role | Request Schema | Response Schema | Status Code | Query Params | Path Params |
|---|---|---|---|---|---|---|---|---|---|
| `GET` | `/health` | `health_check` | No | None | None | `{"status": "ok"}` | 200 OK | None | None |
