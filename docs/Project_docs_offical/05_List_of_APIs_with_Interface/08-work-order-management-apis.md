# 8. Work Order Management — APIs

See `00-README.md` for conventions.

Component purpose (§8): dispatch and track field execution against an `Assignment`. Includes
`WorkOrderBatch`, which groups nearby work orders for a single field visit (Story 3.11). Approving
completed work is **not** here — see [09-verification-closure-apis.md](09-verification-closure-apis.md)
for `WorkOrder.completeWork()` and the verify/return flow (`WorkOrder` is owned by two components,
see `06-component-to-class-mapping.md`'s note).

**Traces to (component-level):** LLD `WorkOrder`, `WorkOrderBatch` · ERD `work_orders`,
`work_order_batches`

---

## POST /assignments/{assignmentId}/work-orders

Create a work order dispatching an `ExecutionProvider` against an `Assignment`. Moves the parent
complaint's status `ASSIGNED → IN_PROGRESS` once the team starts.

**Auth:** `DEPARTMENT_OFFICER`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| executionProviderId | int | yes | |
| scheduledDate | datetime | no | |
| completionDeadline | datetime | no | |
| instructions | string | no | |

**Response — 201:**
```json
{
  "data": {
    "workOrderId": 801, "assignmentId": 701, "executionProviderId": 15,
    "workStatus": "PENDING", "scheduledDate": "ISO-8601", "completionDeadline": "ISO-8601",
    "instructions": "string", "workOrderBatchId": null
  }
}
```

**Traces to:** LLD `Assignment "1" --> "0..*" WorkOrder`, triggers `Assignment --> Notification`
· ERD `work_orders`; notification `event_type = WORK_ORDER_CREATED`

---

## GET /work-orders/{workOrderId}

**Auth:** `DEPARTMENT_OFFICER`; assigned `EXECUTION_PROVIDER`

**Response — 200:** same shape as the create response, plus `completedAt`

**Traces to:** LLD `WorkOrder` · ERD `work_orders`

---

## GET /work-orders

List/search work orders — backs §8's "Monitor execution provider workload" and "Track overdue work
orders."

**Auth:** `DEPARTMENT_OFFICER` (department-scoped) · `EXECUTION_PROVIDER` (own only, `executionProviderId`
forced to self)

**Query params:** `executionProviderId` · `workStatus` (WorkStatus) · `overdue=true` (i.e.
`completionDeadline < now()` and `workStatus` not terminal) · `page` · `pageSize`

**Response — 200:** `data`: array of work order summaries; `meta`: pagination

**Traces to:** LLD `WorkOrder`, `ExecutionProvider.currentWorkload` · ERD `work_orders`

---

## PATCH /work-orders/{workOrderId}

Update progress / schedule. (Terminal status transitions — `COMPLETED`, `RETURNED` — go through
[09-verification-closure-apis.md](09-verification-closure-apis.md) instead, since they gate
complaint closure.)

**Auth:** assigned `EXECUTION_PROVIDER`

**Request body** (all optional): `workStatus` (`SCHEDULED` or `IN_PROGRESS` only — `409` if the
caller attempts `COMPLETED`/`RETURNED`/`CANCELLED` here), `scheduledDate`

**Response — 200:** updated work order; triggers `event_type = PROGRESS_UPDATED` notification

**Traces to:** LLD `WorkOrder.updateProgress()`, `WorkOrder --> Notification` · ERD `work_orders`

---

## POST /work-order-batches

Create a batch grouping nearby work orders for one field visit (Story 3.11).

**Auth:** `DEPARTMENT_OFFICER`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| centerLatitude | decimal | yes | |
| centerLongitude | decimal | yes | |
| radiusMeters | decimal | yes | |
| plannedVisitDate | datetime | no | |

**Response — 201:**
```json
{ "data": { "batchId": 91, "centerLatitude": 28.61, "centerLongitude": 77.20, "radiusMeters": 500, "plannedVisitDate": "ISO-8601" } }
```

**Traces to:** LLD `WorkOrderBatch` · ERD `work_order_batches`

---

## GET /work-order-batches/{batchId}

**Auth:** `DEPARTMENT_OFFICER`; `EXECUTION_PROVIDER` with a work order in the batch

**Response — 200:** batch details + `data.workOrders`: array of work order summaries in the batch

**Traces to:** LLD `WorkOrderBatch`, `WorkOrder "0..*" --> "0..1" WorkOrderBatch` · ERD
`work_order_batches`, `work_orders.work_order_batch_id`

---

## PUT /work-order-batches/{batchId}/work-orders/{workOrderId}

Add a work order to a batch (`WorkOrderBatch.addWorkOrder()`).

**Auth:** `DEPARTMENT_OFFICER`

**Response — 204:** sets `work_orders.work_order_batch_id`

**Traces to:** LLD `WorkOrderBatch.addWorkOrder()` · ERD `work_orders.work_order_batch_id`

---

## DELETE /work-order-batches/{batchId}/work-orders/{workOrderId}

Remove a work order from a batch (`WorkOrderBatch.removeWorkOrder()`).

**Auth:** `DEPARTMENT_OFFICER`

**Response — 204:** clears `work_orders.work_order_batch_id`

**Traces to:** LLD `WorkOrderBatch.removeWorkOrder()` · ERD `work_orders.work_order_batch_id`
