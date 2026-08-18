# 5. Media Management — APIs

See `00-README.md` for conventions.

Component purpose (§5): manage complaint-related media (submission photos, completion proof).
LLD's `Media` class maps to the ERD's unified **`evidence`** table, which is intentionally broader
than `Media` (it also stores text comments via `evidence_type = TEXT` and tags each row with an
`evidence_role`: `SUBMISSION`, `BEFORE_RESOLUTION`, `AFTER_RESOLUTION`, `PROGRESS_PROOF`,
`COMMENT`). This component's APIs cover `evidence_type IN (IMAGE, VIDEO)`; text-comment evidence
and before/after resolution proof used in the verify flow are documented in
[09-verification-closure-apis.md](09-verification-closure-apis.md) since they're driven by that
component's workflow, even though they live in the same table.

**Traces to (component-level):** LLD `Media` · ERD `evidence`

---

## POST /complaints/{complaintId}/media

Upload an image/video (multipart). Actual bytes go to Supabase Storage (private bucket) or local
disk in dev (`03_HLD_Civic_Saathi.md` External Services); this endpoint stores the resulting object
key and the file's `content_type`, not a public URL. The `mediaUrl` returned to clients is this
app's own `GET /media/{mediaId}/content` endpoint — the storage bucket is private, so callers must
go through this API (with their normal auth) rather than fetching an external URL directly.

**Auth:** submitting `CITIZEN` (at submission, `evidence_role = SUBMISSION`) · `EXECUTION_PROVIDER`
with an active `WorkOrder` on the complaint (completion proof, `evidence_role = PROGRESS_PROOF`)

**Request body:** `multipart/form-data`
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| file | binary | yes | image or video; validated for type/size (§5 "Validate uploaded files") |
| mediaType | MediaType | yes | `IMAGE` or `VIDEO` |
| remarks | string | no | |

**Response — 201:**
```json
{
  "data": {
    "mediaId": 901, "complaintId": 501, "mediaUrl": "https://...", "mediaType": "IMAGE",
    "uploadedAt": "ISO-8601", "uploadedBy": 12
  }
}
```

**Errors:** `400` unsupported file type / file too large · `413` payload too large

**Traces to:** LLD `Media.upload()` · ERD `evidence` (`evidence_type IN (IMAGE, VIDEO)`,
`evidence_role = SUBMISSION` or `PROGRESS_PROOF`)

---

## GET /complaints/{complaintId}/media

List all image/video media for a complaint.

**Auth:** submitting `CITIZEN`; `DEPARTMENT_OFFICER` (§5 "retrieve, during complaint review");
`EXECUTION_PROVIDER` with an active `WorkOrder` on the complaint

**Response — 200:** `data`: array of the `POST` response shape

**Traces to:** LLD `Media` · ERD `evidence`

---

## GET /media/{mediaId}

Fetch a single media item's metadata (`mediaUrl` in the response points at
`GET /media/{mediaId}/content`, below — the storage bucket is private, so there is no directly
fetchable external URL).

**Auth:** same rule as `GET /complaints/{complaintId}/media` on the parent complaint

**Response — 200:** same shape as upload response

**Traces to:** LLD `Media` · ERD `evidence`

---

## GET /media/{mediaId}/content

Stream the raw file bytes for a media item, with the original `Content-Type`. Backed by
`StorageBackend.load()` — fetches the full object (uploads are capped at 10 MB) from Supabase
Storage or local disk, then serves it as a `StreamingResponse`. Since auth here is the same
`Authorization: Bearer` scheme as the rest of the API, a plain `<img src>` cannot fetch this
directly — clients must `fetch()` it with their auth header and render the response as a
`blob:`/object URL.

**Auth:** same rule as `GET /media/{mediaId}`

**Response — 200:** raw binary body, `Content-Type` set to the stored file's MIME type

**Errors:** `404` media not found

**Traces to:** LLD `Media` · ERD `evidence`

---

## DELETE /media/{mediaId}

Remove a media item.

**Auth:** submitting `CITIZEN`, and only while the parent complaint's `status = SUBMITTED`
(pre-assignment)

**Response — 204:** no body

**Errors:** `409` parent complaint already assigned

**Traces to:** LLD `Media.delete()` · ERD `evidence`
