# 4. Location Management — APIs

See `00-README.md` for conventions.

Component purpose (§4): manage the geographic information attached to a complaint. `ComplaintLocation`
is a 1:1 composition of `Complaint` (`Complaint "1" *-- "1" ComplaintLocation`) — it is always
created together with a complaint (embedded in `POST /complaints`'s body, see
[03-complaint-management-apis.md](03-complaint-management-apis.md)) and never exists independently,
so there is no standalone `POST /locations`.

**Traces to (component-level):** LLD `ComplaintLocation` · ERD `complaint_locations`

---

## Embedded request shape (used by `POST /complaints`)

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| latitude | decimal | yes | |
| longitude | decimal | yes | |
| address | string | no | filled by reverse geocoding if omitted |
| ward | string | no | validated against supported wards (§4 "Validate locations") |
| district | string | no | |
| landmark | string | no | |
| isGpsCaptured | boolean | yes | whether coordinates came from device GPS vs. manual map pin — moved here from `Citizen` per LLD fix (see `01-user-domain.md` note); a per-submission fact, not a durable citizen property |

---

## GET /complaints/{complaintId}/location

**Auth:** submitting `CITIZEN`; `DEPARTMENT_OFFICER`; `EXECUTION_PROVIDER` with an active `WorkOrder`
on the complaint (needed for site-visit navigation, Component Design §4 "Execution Provider — view
location (read-only)")

**Response — 200:**
```json
{
  "data": {
    "locationId": 501, "complaintId": 501, "latitude": 28.6139, "longitude": 77.2090,
    "address": "string", "ward": "string", "district": "string", "landmark": "string",
    "isGpsCaptured": true
  }
}
```

**Traces to:** LLD `ComplaintLocation` · ERD `complaint_locations`

---

## PUT /complaints/{complaintId}/location

Update location — only while the parent complaint is editable (`status = SUBMITTED`, same rule as
`PATCH /complaints/{complaintId}`).

**Auth:** submitting `CITIZEN`

**Request body:** same shape as the embedded request above (full replace)

**Response — 200:** updated location

**Errors:** `409` parent complaint `status != SUBMITTED`

**Traces to:** LLD `ComplaintLocation` · ERD `complaint_locations`

---

## POST /locations/reverse-geocode

Utility endpoint: given coordinates, return a human-readable address (Component Design §4
"Reverse geocoding"). Proxies the external Google Maps API (`03_HLD_Civic_Saathi.md` External
Services) so the frontend never holds the third-party API key.

**Auth:** any authenticated role

**Request body:**
| Field | Type | Required |
|-------|------|----------|
| latitude | decimal | yes |
| longitude | decimal | yes |

**Response — 200:**
```json
{ "data": { "address": "string", "ward": "string", "district": "string" } }
```

**Errors:** `502` upstream Google Maps API failure

**Traces to:** External Services (`03_HLD_Civic_Saathi.md`) — no direct DB write

---

## POST /locations/validate

Utility endpoint: check that a ward/district resolves to a supported municipal area (Component
Design §4 "Validate locations (must resolve to a supported municipal ward/district)"). Used by the
frontend before complaint submission.

**Auth:** any authenticated role

**Request body:** `ward` (string), `district` (string)

**Response — 200:** `{ "data": { "valid": true } }` or `{ "data": { "valid": false, "reason": "string" } }`

**Traces to:** LLD `ComplaintLocation.ward`/`.district` · ERD `complaint_locations`
