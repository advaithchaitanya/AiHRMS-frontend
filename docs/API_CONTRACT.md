# HRMS Admin Portal: API contract required by the frontend

Purpose: this document lists every endpoint the V4.1 admin portal calls, with the request and response shapes the frontend adapters already implement. The backend team can build against it, and the frontend can switch each feature on by flipping one flag.

**Status (2026-12-16, updated):** `nxt_hrms_backend` now serves the endpoints below, and every frontend flag is `true` except `STANDARD_LABEL_EDITING_AVAILABLE` (§6.1). A flag that is `false` rejects with `ENDPOINT_UNAVAILABLE` without sending a request, and the UI shows "Not connected yet" or a disabled action with its reason. Nothing is faked.

| Frontend flag | File | Section |
|---|---|---|
| `SESSION_AVAILABLE` | `src/auth/session.api.js` | §1 |
| `ORGANIZATION_AVAILABLE` | `src/modules/core/organization/organization.api.js` | §4 |
| `DEPARTMENTS_AVAILABLE` | `src/modules/core/departments/departments.api.js` | §4 |
| `DESIGNATIONS_AVAILABLE` | `src/modules/core/designations/designations.api.js` | §4 |
| `DEPARTMENT_LOOKUP_AVAILABLE` | `src/shared/domain/organization/organizationLookup.api.js` | §4 |
| `DESIGNATION_LOOKUP_AVAILABLE` | `src/shared/domain/organization/organizationLookup.api.js` | §4 |
| `EMPLOYEE_LOOKUP_AVAILABLE` | `src/shared/domain/employee/employeeLookup.api.js` | §5 |
| `CONFIGURATION_AVAILABLE` | `src/shared/domain/tenant-configuration/tenantConfiguration.api.js` | §6 |
| `SETUP_AVAILABLE` | `src/modules/core/setup/setup.api.js` | §7 |
| `BRANDING_AVAILABLE` | `src/app/branding/branding.api.js` | §8 |
| `DIRECTORY_AVAILABLE` | `src/modules/core/employees/employees.api.js` | §9 |
| `FIELD_EDITING_AVAILABLE` | `src/modules/core/employee-configuration/fieldConfiguration.api.js` | §6.1 |
| `STANDARD_LABEL_EDITING_AVAILABLE` | `src/modules/core/employee-configuration/fieldConfiguration.api.js` | §6.1 |
| `EMPLOYEE_CREATION_AVAILABLE` | `src/modules/core/employees/employees.api.js` | §9.1 |
| `PROFILE_AVAILABLE` | `src/modules/core/employees/employees.api.js` | §10 |
| `EMPLOYEE_EDITING_AVAILABLE` | `src/modules/core/employees/employees.api.js` | §10.1 |
| `RECORDS_AVAILABLE` | `src/modules/core/employees/records/records.api.js` | §10.2 |
| `API_TOKENS_AVAILABLE` | `src/modules/core/api-tokens/apiTokens.api.js` | §11 |
| `AUDIT_AVAILABLE` | `src/modules/core/audit/audit.api.js` | §12 |

Set a flag to `true` only once the endpoint behind it is deployed and matches this document.

---

## 0. Conventions (from `nxt_hrms_backend/docs/api.md`)

- **Base path:** `/api/v1`. The frontend reads it from `VITE_API_BASE_URL`, and the Vite dev server proxies `/api` to `DEV_API_PROXY_TARGET`.
- **Wire format:** JSON with snake_case keys. Adapters convert to camelCase, and nothing else in the frontend sees wire keys.
- **Errors:** `{ "error": { "code", "message", "details"?, "requestId" } }`. Screens show `requestId` as a reference for 5xx errors.
  - Codes: `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `INVALID_CREDENTIALS` 401, `FORBIDDEN` 403, `PASSWORD_CHANGE_REQUIRED` 403, `NOT_FOUND` 404, `CONFLICT` 409, `SETUP_INCOMPLETE` 409, `PAYLOAD_TOO_LARGE` 413, `RATE_LIMITED` 429, `INTERNAL_ERROR` 500, `SERVICE_UNAVAILABLE` 503. The general API adds its own 409 codes (§6.1).
- **Field errors** come in two shapes, and `ApiError.fieldErrors` reads both. The forms show each message under its field and keep the user's draft.
  - `/core/...`: `details.fields` is `{ "<request_field>": "<human message>" }`.
  - The general API (`/auth/change-password`, `/employee-fields`, ...): `details` is `[{ "path", "message" }]`.
- **Requests with files** are `multipart/form-data`: put the `File` in the body where it belongs and `httpClient` does the rest (§10.3).
- **Auth on every request:** the browser sends the session cookie (`credentials: 'include'`) and the header `X-Requested-With: XMLHttpRequest`.
  - The backend must reject state-changing requests that lack the header; this is the CSRF check.
  - The backend must derive the tenant from the session only, never from a request field.
- **Pagination:** query `page` (1-based) and `page_size` (the server caps it, e.g. at 100). The response is `{ items, total, page, page_size }`.
  - Sorting is stable, with `id` as the tiebreaker.
- **Tenant isolation:** every lookup, list, detail and mutation is scoped to the session's tenant. That includes IDs inside request bodies such as parent, department and head.
  - An ID from another tenant answers exactly like a non-existent ID: 404, or 400 with a field error. It must not reveal that the record exists.

## 1. Session (sign-in, restore, sign-out)

| Action | Method and path | Request | Success | Errors |
|---|---|---|---|---|
| Sign in | `POST /auth/login` | `{ email, password }` | 200 + session body, sets cookie | 400 `VALIDATION_ERROR`, 401 `INVALID_CREDENTIALS` (same message for unknown email and wrong password), 403 `FORBIDDEN` (not allowed in the admin portal), 429 `RATE_LIMITED` |
| Restore | `GET /auth/session` | none | 200 + session body | 401 `UNAUTHORIZED` when signed out (the frontend treats this as "signed out", not as an error) |
| Sign out | `POST /auth/logout` | none | 204, clears cookie | none (idempotent) |
| Change own password | `POST /auth/change-password` | `{ currentPassword, newPassword }` | 204 + a new session cookie. Every other session and API token of the administrator ends | 400 `VALIDATION_ERROR` on `currentPassword` or `newPassword` |

Session body:

```json
{
  "user": { "id": "uuid", "first_name": "…", "middle_name": null, "last_name": "…",
            "office_email": "…", "photo_url": null, "is_tenant_admin": true,
            "password_change_required": false },
  "tenant": { "id": "uuid", "name": "…", "code": "…" }
}
```

- **Session ended:** any 401 except `INVALID_CREDENTIALS` makes the frontend ask `GET /auth/session` once. If that is 401 too, it goes to sign-in, says the session has ended and returns to the same page after sign-in.
- **Temporary password** (after an administrator's reset): `password_change_required` is true, and every route except the session check, change password and sign-out answers 403 `PASSWORD_CHANGE_REQUIRED`. The frontend shows only the change-password screen until it is done.
- **Password rules:** at least 12 characters, at most 72 bytes, no leading or trailing space, not the email or the employee code, and different from the current one. The frontend checks them too (`src/shared/domain/employee/passwordRules.js`).
- The session is a random token in an `HttpOnly` cookie. The frontend never stores tokens and never sees a password after submitting it.

## 2. Differences settled with the backend

1. **Sign-in** uses the office email, which is unique across all companies.
2. **Designations are company-wide** (since 2026-12-18): a designation has no department, and any designation goes with any department.
3. **Setup progress** is stored per company (§7).
4. **Decimal fields** aren't offered: the configuration endpoint leaves them out.

## 3. Department head nullability

`department.head_of_department_id` is nullable (verified in `0002_v1_schema.sql`). The UI shows "Not assigned" when it is null.

## 4. Organization, departments, designations and the lookups

Routes without `/core` are the backend's general API: camelCase, the result in `{ data }` (lists add `meta: { page, pageSize, total }`), and field errors as `details: [{ path, message }]`.

### Organization details

`GET /organisation` returns `{ data: { id, name, code, status, aiChangesAllowed, createdAt, revision } }`, with `status` `ACTIVE` or `SUSPENDED` and `aiChangesAllowed` ("Allow AI changes") `false` by default.

`PATCH /organisation { revision, name?, aiChangesAllowed? }` (at least one) changes the name (1–255 characters, one line) and/or whether AI clients may change data, and returns the same. Only an administrator signed in to the portal can change `aiChangesAllowed`; API tokens are refused. The code and status can't be changed. 409: the name, logo or banner changed since `revision` was read (they share one `revision`); nothing is saved. The header's name comes from `GET /auth/session`, so the session is loaded again after a save.

### Departments

| Action | Method and path | Request | Success |
|---|---|---|---|
| List or search | `GET /core/departments?search=&page=&page_size=` | `search` matches name or description, case-insensitive | `{ items: Department[], total, page, page_size }` sorted by name |
| Create | `POST /core/departments` | `{ name, description, parent_department_id, head_of_department_id? }` | 201 `Department` |
| Update | `PATCH /core/departments/:id` | the same fields; any field may be omitted | 200 `Department` |

```json
Department = { "id", "name", "description": null,
  "parent_department": { "id", "name" } | null,
  "head_of_department": { "id", "first_name", "middle_name", "last_name", "employee_code" } | null }
```

Validation:

- `name` is required: trimmed, 1–255 characters, unique per tenant case-insensitively (409 `CONFLICT` with `details.fields.name`).
- `parent_department_id` must be a department of the same tenant. It must not be the department itself or any of its descendants; violations return 400 with `details.fields.parent_department_id`.
- `description` is at most 2,000 characters.
- `head_of_department_id` must be an ACTIVE employee of the same tenant.
- There is no `revision` here. An edit sends only the values that were changed, so it doesn't undo someone else's change to another value. Editing a department that was archived meanwhile is 409 `CONFLICT` without fields: the form keeps what was typed and offers to reload.

| Action | Method and path | Answer |
|---|---|---|
| Tree | `GET /departments/tree` | `{ data: [{ id, name, parentDepartmentId, archived }] }`, every active department by name, not paged |
| One department | `GET /departments/:id` | `{ data: Department }`, for editing from the tree |
| Archived | `GET /departments?archived=true&q=&page=&pageSize=` | archived only, with `archivedAt` and `archivedBy: { id, code, name }` |
| Check before archiving | `POST /departments/:id/archive?preview=true` | changes nothing: `{ data: { allowed, blockers: [{ code, message, details }], effects } }` |
| Archive | `POST /departments/:id/archive` | `{ reassignChildDepartmentsTo?, reassignEmployeesTo? }` |
| Restore | `POST /departments/:id/restore` | `{ data: { department, headCleared } }` |

- **Archive:** sub-departments and ACTIVE employees must go somewhere first: an id moves them, `null` leaves them without one, and a missing key while there are some is 409 `HAS_ACTIVE_DEPENDANTS`. Its `details` hold `childDepartments` and `employees`, each `{ total, items }` with at most 50 items. Sub-departments can't move under one of themselves.
- **If something changed in between** (409 or 400), the drawer checks again and keeps the choices that are still possible.
- **Restore** is 409 `NAME_TAKEN` when an active department has the name, `ARCHIVED_REFERENCE` when the parent is archived, and `NOT_ARCHIVED` when it was already restored. A head who is no longer active is removed and returned in `headCleared`.

No DELETE endpoint.

### Designations

| Action | Method and path | Request | Success |
|---|---|---|---|
| List or search | `GET /core/designations?search=&page=&page_size=` | as for departments | `{ items: Designation[], total, page, page_size }` |
| Create | `POST /core/designations` | `{ name, description }` (`department_id` → 400) | 201 `Designation` |
| Update | `PATCH /core/designations/:id` | same | 200 `Designation` |

`Designation = { "id", "name", "description" }`. Designations are company-wide. No DELETE endpoint.

The archived list, the check, archive and restore work as for departments, under `/designations`. Only employees can be moved (`reassignEmployeesTo`), and restore can only fail with `NAME_TAKEN` or `NOT_ARCHIVED`.

### Department lookup (shared by both forms and future Onboarding)

`GET /core/lookups/departments` returns `{ items: [{ id, name, parent_department_id }] }`, holding every department of the tenant sorted by name. The parent picker uses `parent_department_id` to hide descendants.

### Designation lookup (Add employee)

`GET /core/lookups/designations` returns `{ items: [{ id, name }] }`, holding every designation of the tenant sorted by name. The employee forms offer every designation, whatever the department.

## 5. Employee lookup

`GET /core/employees/lookup?search=&limit=` returns `{ items: [{ id, first_name, middle_name, last_name, employee_code }] }`.

- `search` matches the full name (including middle name) or the code.
- Only ACTIVE employees are returned.
- `limit` is capped at 50.
- The response carries no other personal data.

It is used for department heads, managers and custom employee references.

## 6. Tenant configuration (field metadata)

`GET /core/configuration`:

```json
{
  "employee_fields": [FieldDefinition],
  "employee_capacity": [{ "type": "TEXT", "used": 1, "total": 3 }],
  "collection_categories": [{
    "id", "key", "label",
    "fields": [FieldDefinition],
    "capacity": [{ "type", "used", "total" }]
  }]
}

FieldDefinition = {
  "id": "stable definition id",
  "field_key": "verified storage or API key (not shown in the UI)",
  "label": "configured label",
  "default_label": "standard label, standard fields only",
  "kind": "standard | custom | relationship",
  "type": "TEXT | DATE | DATE_TIME | TIME | FILE_UPLOAD | DROP_DOWN | MULTI_SELECT | PHONE_NUMBER | EMAIL (relationship: EMPLOYEE | DEPARTMENT | DESIGNATION)",
  "options": [{ "key", "label", "is_active" }],
  "file_upload_config": { "mode": "SINGLE | MULTI", "allowed_types": [], "max_file_size_bytes", "max_total_size_bytes" } | null,
  "version": "number that goes up with every edit; null for standard fields. Sent back with a value (field_versions)"
}
```

- **Options:** they follow the stored `[{key, label, is_active}]` format. The frontend keeps the `key` as the canonical value.
- **Unknown types:** shown as "Unsupported type", never guessed. Entries missing `id` or `label` are dropped, and the screen warns the user.
- **Empty configuration:** a tenant with no custom fields or no categories returns empty arrays, not 404.

### 6.1 Field and category editing

These use the backend's general API, not `/core`: camelCase bodies, responses wrapped in `{ data }`, and validation errors as `details: [{ path, message }]`. The adapter maps errors to form fields and reloads `GET /core/configuration` after every save.

| Action | Method and path | Body |
|---|---|---|
| Add custom employee field | `POST /employee-fields` | `{ type, label, options?, fileUploadConfig? }` |
| Rename a standard field (**backend gap**, below) | `PATCH /employee-fields/{standard key}` | `{ label }` |
| Edit custom employee field | `PATCH /employee-fields/{field}` | `{ label?, options?, acknowledgeExistingData? }` |
| Add collection category | `POST /collection-categories` | `{ key, label }` |
| Add collection field | `POST /collection-categories/{categoryId}/fields` | `{ type, label, options?, fileUploadConfig? }` |
| Edit collection field | `PATCH /collection-categories/{categoryId}/fields/{field}` | `{ label?, options?, acknowledgeExistingData? }` |
| Rename collection category | `PATCH /collection-categories/{categoryId}` | `{ label }` |

- **Identifiers:** `{field}` is the slot name, which equals the configuration's field `id`. `{categoryId}` is the category `id`.
- **Types:**
  - Employee fields: TEXT, DATE, DATE_TIME, TIME, DROP_DOWN, MULTI_SELECT, PHONE_NUMBER, EMAIL, FILE_UPLOAD, EMPLOYEE. Collection fields: the same without EMPLOYEE.
  - DECIMAL isn't an approved type.
  - The type is fixed once a field exists. The UI offers only types with a free slot (`used < total`).
- **Options** (DROP_DOWN and MULTI_SELECT): `[{ key?, label, isActive }]`, 1–100 entries, at least one active, active labels unique.
  - New options are sent without a key, and the server derives one.
  - An edit must resend every existing option with its key. Options are never removed: `isActive: false` deactivates one.
- **File settings** (FILE_UPLOAD): `fileUploadConfig: { mode: "SINGLE" | "MULTI", allowedTypes: ("PDF" | "JPEG" | "PNG")[], maxFileSizeBytes, maxTotalSizeBytes }`.
  - At least one type, at most 10 MB (10485760) per file and 20 MB (20971520) in total, and the total is at least the file limit. The frontend sends `maxTotalSizeBytes = maxFileSizeBytes` in SINGLE mode.
  - Validation errors use paths under `fileUploadConfig` and appear under the setting. The settings can't be changed after creation; the editor shows them read-only.
- **Edits** send only what changed. The backend has no version check here, and an option list replaces the stored one, so the frontend first reads the field (`GET .../{field}`) and compares its `version`. If it differs, nothing is sent, the draft stays and the admin can reload.
- **Labels:** 1–255 characters. Employee field labels must be unique across standard and custom fields; collection field labels within their category; category names among categories. A clash returns 409 `NAME_TAKEN`.
- **Category key:** `^[A-Z][A-Z0-9_]{0,99}$`. It can't be changed and is never reused, even after archiving: 409 `KEY_TAKEN`. The UI suggests one from the name.
- **Other errors:**
  - 409 `NO_FREE_SLOT` (`details: { type, archivedFields: [{ field, label }] }`) is shown under the type and names the archived fields that hold a slot.
  - 409 `EXISTING_DATA_ACK_REQUIRED` (`details: { affectedCount, labelChanged, changedOptionsInUse }`): the UI explains the impact and resends with `acknowledgeExistingData: true` only after the admin confirms.
- **Not used yet:** field versions.

**Archive, restore and clear.** `{base}` is `/employee-fields` or `/collection-categories/{categoryId}/fields`.

| Action | Method and path | Notes |
|---|---|---|
| Archived fields | `GET {base}?archived=true` | not paged: the field plus `archivedAt` and `archivedBy: { id, code, name }` |
| Check before archiving | `POST {base}/{field}/archive?preview=true` | changes nothing: `{ data: { allowed, blockers, effects: { rowsWithValues } } }` |
| Archive field | `POST {base}/{field}/archive` | values and the slot are kept; 409 `ALREADY_ARCHIVED` |
| Restore field | `POST {base}/{field}/restore` | 409 `NOT_ARCHIVED`, `NAME_TAKEN`, `FIELD_CLEARED`, `CATEGORY_ARCHIVED` |
| Values a clear removes | `GET {base}/{field}/clear-preview?page=&pageSize=` | `{ data: { field, label, count, items: [{ recordId?, employeeId, employeeCode, name, value, valueEmployee? }] }, meta: { page, pageSize, total } }`. `valueEmployee: { id, code, name }` only for an employee reference: the person it points at. 409 `NOT_ARCHIVED`, 404 once cleared |
| **Clear field (permanent)** | `POST {base}/{field}/clear` | `{ confirm: true }` → `{ data: { clearedCount, ... } }`; 503 when it takes too long and nothing was changed |
| Archived categories | `GET /collection-categories?archived=true&page=&pageSize=` | `{ id, key, label, archivedAt, archivedBy }` with `meta.total` |
| Archive category | `POST /collection-categories/{categoryId}/archive` | `?preview=true` gives `effects: { activeFields, records }`; its fields and records keep their own state |
| Restore category | `POST /collection-categories/{categoryId}/restore` | 409 `NOT_ARCHIVED`, `NAME_TAKEN` |

- **Clear** works only on an archived field. It removes the value from every employee of any status, or every record including archived ones, frees the slot, and the field can't be restored. A copy of the values stays in the audit log, except files, which are deleted for good.
- The UI lists all the values first and sends the request only after the field's name is typed. After any failed clear it loads the list again, so a clear that did work is reported as done.
- An EMPLOYEE value in the preview is only an id, and it is shown as one.

**Backend gap: standard field labels.** The V4.1 design lets admins rename standard fields (for example "Last name" → "Surname"). The Edit standard field drawer is built (fixed field name and type, display label, live preview) but isn't offered while the flag is off. The backend keeps the labels fixed (`PATCH /employee-fields/{standard key}` → 403 `STANDARD_FIELD_READ_ONLY`). Needed:
- `PATCH /employee-fields/{standard key}` accepts `{ label }` only (any other key → 400) and stores a tenant-level display label. `default_label` stays the built-in name.
- The same label rules as custom fields: 1–255 characters, unique across standard and custom fields (409 `NAME_TAKEN`). Response `200 { data: field }`.
- `GET /core/configuration` returns the tenant's label in `label`.
- Then set `STANDARD_LABEL_EDITING_AVAILABLE = true`.

## 7. Setup progress (needs a schema addition)

| Action | Method and path | Success |
|---|---|---|
| Read | `GET /core/setup` | `{ "completed_at": null, "tasks": [{ "key", "reviewed_at": null }] }` |
| Mark a task reviewed | `PATCH /core/setup/tasks/:task` with body `{ "reviewed": true }` | 200 with the same shape. A task is reviewed once: a second call keeps the first date and isn't audited, so the UI shows the date instead of the button |
| Finish | `POST /core/setup/complete` | 200 with the same shape; 409 `CONFLICT` if any task is unreviewed |

- Task keys are `departments`, `designations`, `employee_fields` and `collection_fields`.
- State is per tenant, not per administrator.
- Setup stays accessible after completion.

## 8. Branding

| Action | Method and path | Request | Success |
|---|---|---|---|
| Read | `GET /tenant/branding` | | `{ logo_url, banner_url, revision }`; a URL is null when there is no image |
| Upload, replace, remove | `PATCH /tenant/branding` | `{ revision, logo?, banner? }`: a file (`multipart/form-data`, §10.3) or `null` to remove it | the same as Read |
| View | `GET /tenant/branding/logo`, `/banner` | the addresses above | the image; none → 404, storage unreachable → 503 |

- Only what is sent changes. Both images are saved together or not at all. **The replaced or removed image is deleted for good.**
- JPEG or PNG, up to 5 MB each; otherwise 400 under `logo` or `banner` in `details.fields`.
- **409:** the branding or the organization's other details changed since (they share one `revision`). **503:** storage unreachable or busy. Neither saves anything, and the chosen images stay in the form.
- Recommended sizes (guidance only): logo 512×512, banner 1600×400.
- The UI shows them on Home, where **Edit branding** opens the editor. Without an image, or when one can't be shown, Home has a neutral banner and a building icon.

## 9. Employee directory

`POST /core/employees/search`:

```json
request  { "search": "", "filters": { … }, "columns": ["manager"], "sort": { "field": "name", "direction": "asc" }, "page": 1, "page_size": 25 }
response { "items": [{ "id", "first_name", "middle_name", "last_name", "employee_code", "photo_url",
                       "employment_status", "department": { "id", "name" } | null, "designation": { "id", "name" } | null, "values"? }],
           "total", "page", "page_size" }
```

- `sort.field` is `name` or `employee_code`. Without a status filter, every employment status is listed.
- `filters` is optional. An employee must match every filter, and any one value within it:
  - `employment_status`, `department_ids`, `designation_ids`, `manager_ids`: lists of 1 to 100 values; a `null` id means "not assigned". Departments below a chosen one aren't included.
  - `custom`: by field key, `{ "any_of": [option keys] }` for drop-down and multi-select fields (inactive options too), `{ "from", "to" }` for date fields, both days included and either optional.
  - 400 with `details.fields["filters.…"]` for an archived field or an unknown option. The UI then offers to clear the filters.
- Search matches the full name or the code. Filtering, sorting and pagination run on the server; the frontend never downloads the whole table.
- If a page is out of range, the response returns an empty `items` with the real `total`, and the UI steps back to the last page.
- `columns` is optional: up to 50 field keys. Each item then has `values`, by field key and encoded as in the profile (§10); a key without a value is left out.
  - Available: `office_email`, `primary_phone_number`, `alternative_phone_number`, `date_of_birth`, `gender`, `marital_status`, `manager`, and active custom fields except files.
  - 400 with `details.fields["columns.<position>"]` for an archived or unavailable field. The UI then loads the configuration again and drops the field.
  - The choice is kept in the browser (field keys only), not on the server.
- Export has no contract.

### 9.1 Create employee

`POST /core/employees`:

```json
request  { "first_name", "middle_name": null, "last_name", "employee_code", "office_email",
           "department_id", "designation_id", "password" }
response 201 { "id", "first_name", "middle_name", "last_name", "employee_code", "photo_url": null,
               "department": { "id", "name" }, "designation": { "id", "name" } }
```

Rules the backend must enforce (the frontend checks the same things first, but cannot be relied on):

- **Authorization:** the caller is a tenant administrator, 403 otherwise. The tenant comes from the session only.
- **Setup:** setup is complete (§7), otherwise 409 `SETUP_INCOMPLETE`. The UI enables the button only when `completed_at` is set.
- **Names and code:**
  - `first_name`, `last_name` and `employee_code` are required and trimmed, at most 100 characters (`varchar(100)`); `middle_name` is optional.
  - Names follow the rule in §10.1. A new `employee_code` holds A–Z, a–z, digits and `- _ / .` only; existing codes are not checked.
  - `employee_code` is unique per tenant, case-insensitively: 409 `CONFLICT` with `details.fields.employee_code`.
- **Email:** `office_email` is required, a valid address, at most 254 characters. It must be unique (409 `CONFLICT` with `details.fields.office_email`). The scope depends on §2.1: global if email sign-in is approved, otherwise per tenant.
- **Department and designation:**
  - Both are required and must belong to the session's tenant; IDs from other tenants answer like unknown IDs (400 with a field error).
  - Any designation goes with any department.
- **Password:**
  - At least 12 characters and at most 72 bytes (bcrypt's limit), with no leading or trailing spaces, and not equal to the email or code.
  - It is hashed with the existing `src/utils/password.js` (bcrypt, cost from `BCRYPT_ROUNDS`) into `employee.password_hash`.
  - It is never stored in plain text, logged (including request logging and error reports) or returned.
- **Atomicity:** the employee and its credentials are a single `employee` row, so creation is one INSERT in one transaction. Nothing partial is ever visible.
- **No side records:** creation creates no collection records and no custom field values. Those fields read as empty.

The frontend maps `details.fields` keys to the form fields, keeps the draft on any failure, and shows success only after the 201.

## 10. Employee profile

`GET /core/employees/:id`:

```json
{ "id", "first_name", "middle_name", "last_name", "employee_code", "office_email", "photo_url",
  "revision", "employment_status": "ACTIVE | INACTIVE | EXITED",
  "department": { "id", "name" } | null, "designation": { "id", "name" } | null,
  "manager": { "id", "first_name", "middle_name", "last_name", "employee_code" } | null,
  "values": { "<field definition id>": <encoded value> },
  "collections": [{ "category_id", "records": [{ "id", "revision", "values": { "<field definition id>": <encoded value> } }] }] }
```

- **404 rule:** an employee who doesn't exist or belongs to another tenant answers 404.
- **Values:**
  - `values` holds only fields the caller may see. A missing key means "not provided".
  - Identity fields (names, code, email, department, designation, manager) may be omitted from `values`, since they are already at the top level.
- **Value encoding:**

  | Type | Encoding |
  |---|---|
  | TEXT, EMAIL, PHONE_NUMBER | string |
  | DATE | `YYYY-MM-DD` |
  | DATE_TIME | ISO 8601 with offset |
  | TIME | `HH:MM` |
  | DROP_DOWN | option key |
  | MULTI_SELECT | array of option keys |
  | FILE_UPLOAD | array of `{ id, name, type: "PDF" \| "JPEG" \| "PNG", size }` (`size` in bytes), also in SINGLE mode |
  | EMPLOYEE reference | the §5 reference shape |
  | DEPARTMENT and DESIGNATION references | `{ id, name }` |

- **`revision`** (of the employee, and of each record) is opaque text. An edit sends back the one it started from; if it changed meanwhile, the answer is 409.
- **Unknown values:** option keys that no longer exist are shown with "(no longer an option)".
- **Collections:** a category with no records may be omitted or sent with an empty `records`.

The Profile view and the Table view (`?view=table`) both read this one response together with §6.

### 10.1 Edit, status and password

**Edit:** `PATCH /core/employees/:id` (JSON; `multipart/form-data` when files are sent, §10.3):

```json
{ "revision", "first_name?", "middle_name?", "last_name?", "primary_phone_number?", "alternative_phone_number?",
  "date_of_birth?", "gender?", "marital_status?", "department_id?", "designation_id?", "manager_id?", "photo?",
  "values?": { "<field id>": <encoded value or null> }, "field_versions?": { "<field id>": 3 } }
```

- Only changed keys are sent, with the `revision` the edit started from. `null` clears; `department_id` and `designation_id` can't be cleared. An EMPLOYEE value is sent as an id.
- Each value in `values` needs the `version` of its field (§6) in `field_versions`.
- `employee_code` and `office_email` are sign-in names and can't be edited.
- **409** means nothing was saved: either the employee changed (no field named) or a field's definition did (named in `details.fields`). The draft stays and the admin can reload.
- The manager must be active, not the employee and not anyone below them.
- **Values:** only a value that changes is checked, so an old one that breaks a newer rule never blocks another edit.
  - Names: letters of any language, spaces, apostrophes, hyphens and dots, at least one letter. First and last name can't be emptied.
  - `gender` and `marital_status` are DROP_DOWN fields with fixed `options` (§6); the value is the option key. Old free text is shown with "(no longer an option)".
  - Phones (custom ones too): 10 digits not starting with 0, with or without `+91`; or `+`, a country code and 8–15 digits in all. Spaces, hyphens, dots and brackets may group the digits. Stored as typed, at most 30 characters.
  - `date_of_birth`: from 1900, at least 18 years ago. Custom DATE and DATE_TIME: 1900 to 2100.
- An inactive option may stay where it is already chosen, but can't be newly chosen.

**Status:** `POST /employees/:id/status` `{ "status": "ACTIVE | INACTIVE | EXITED" }` (general API, `{ data }`):

- `?preview=true` changes nothing and returns `{ allowed, blockers: [{ code, message, details }], effects: { sessionsToRevoke, apiTokensToRevoke } }`. The UI always asks this first.
- Blockers: `REASSIGNMENT_REQUIRED` (`details: { directReports, headedDepartments }`, each `{ total, items }`, at most 50 items), `ARCHIVED_REFERENCE` (`details: { department?, designation? }`), `SELF_STATUS_CHANGE`, `STATUS_UNCHANGED`, `LAST_TENANT_ADMIN`.
- Leaving ACTIVE ends the employee's sessions and revokes their API tokens for good.

**Password reset:** `POST /core/employees/:id/reset-password`, no body → `{ "temporary_password", "sessions_revoked", "api_tokens_revoked" }`.

- The password is in this answer only. The UI shows it once and never stores it. The employee must choose a new one at first use.
- 409 for one's own account and for an employee who isn't active; the button is disabled for both.

### 10.2 Collection records

Under `/core/employees/:id/collections/:categoryId/records`. The active records come with the profile (§10).

| Request | Body | Answer |
|---|---|---|
| `GET …?archived=true&page=1&page_size=10` | | `{ "items": [{ "id", "revision", "archived_at", "archived_by": <§5 reference> \| null, "values" }], "total", "page", "page_size" }`, oldest first |
| `POST …` | `{ "values", "field_versions" }` | 201 |
| `PATCH …/:recordId` | `{ "revision", "values", "field_versions" }` | only changed values are sent; `null` clears |
| `POST …/:recordId/archive` and `…/restore` | `{ "revision" }` | |

- `revision` is the record's own, not the employee's. `field_versions` works as in §10.1.
- A record needs at least one value: otherwise 400 with the message under `_` in `details.fields`, shown as the problem of the whole form.
- **409** means nothing was saved: the record changed, the record or its category is archived, a field's definition changed (named in `details.fields`), or the employee already has 100 active records in the category.
- Records are archived, never deleted.

### 10.3 Photo and files

New files travel with the save, on `PATCH /core/employees/:id`, `POST …/records` and `PATCH …/records/:recordId`, as `multipart/form-data`: one text part `data` with the usual JSON, and one part per file. The JSON names the part: `{ "upload": "file1" }`. `httpClient` does this for any body that holds a `File`.

- **Photo:** `"photo": { "upload": "file1" }` adds or replaces it, `null` removes it. JPEG or PNG, 5 MB.
- **File fields:** the value is always the whole list: `[{ "id": "<stored file>" }, { "upload": "file2" }]`. **A stored file left out is deleted for good**, as is a replaced photo. `null` removes all.
- **Limits:** PDF, JPEG or PNG; 10 MB per file; 10 files and 20 MB per field, or the field's own lower limits (§6). One request takes at most 10 files and 20 MB (over → 413). The UI checks all of this first; the backend also checks the content (400 under the field).
- **409 and 503** (storage unreachable, or too many uploads at once) save nothing. The chosen files stay in the form.
- **Read:** `GET /core/employees/:id/photo`, `GET /core/employees/:id/files/:field/:fileId` and `GET …/records/:recordId/files/:field/:fileId` return the file itself. Unknown → 404, storage unreachable → 503.
- **UI rule:** a new employee or record is saved first and gets its files by editing it. The exception is a category with only file fields, whose records can't exist without one.

## 11. API tokens

Read-only access for AI clients, on the backend's `/mcp` address only. General API, `{ data }`. Administrators see only their own tokens.

| Request | Body | Answer |
|---|---|---|
| `GET /api-tokens?includeRevoked=&page=&pageSize=` | | `[{ id, name, scopes, createdAt, expiresAt, lastUsedAt, revokedAt }]` and `meta`, newest first |
| `POST /api-tokens` | `{ name (1–100), scopes: ["read", ...write scopes], expiresInDays: 1–365 }`; write scopes (`org:write`, `employee:write`, `employee:status`, `fields:write`, `collections:write`) are accepted only once the backend offers them (now `org:write`, `employee:write` (department, designation and manager only), `fields:write`, `collections:write`) | the same plus `token` |
| `POST /api-tokens/:id/revoke` | | works at once and for good; already revoked → unchanged |

- `token` is in the create answer only. The UI shows it once, keeps it in component state until that dialog closes, and never stores it.
- Changing or resetting the password, or leaving ACTIVE, revokes the employee's tokens.

## 12. Audit log

Read only, except the revert of an AI client's change; `{ data }`.

- `GET /audit-logs?action=&entityType=&channel=UI|MCP&actorId=&tokenId=&changesOnly=true&from=&to=&page=&pageSize=` → `[{ id, action, entityType, entityId, actorType, actor: { id, code, name } | null, channel, token: { id, name } | null, description, createdAt }]` and `meta`, newest first. `from` is included and `to` is not; both need a time zone. The UI sends the local midnights around the chosen days. `tokenId`: entries made with that token. `changesOnly=true` leaves out TOOL_CALL entries (what AI clients only read); the UI's "Changes only" switch.
- `GET /audit-logs/tokens` → `[{ id, name }]` by name: every token the log names, other administrators' included. The options of the Token filter.
- An AI client's entry (`channel` MCP) links to the Allow AI changes switch (Organization details) and, if `actor.id` is the signed-in administrator (the token's owner), to `/setup/api-tokens?token=<id>`, which marks that token and lists revoked ones too. Another administrator's token is shown by name only. These are links, not actions.
- `GET /audit-logs/:id?page=&pageSize=` → the same plus `oldValues`, `newValues`, `names`, `valuesPage`, `ipAddress`, `userAgent`. `names` says what the ids and internal keys in the values stand for (`{ records: { <id>: { name, code? } }, fields: { <slot>: label }, category, options: [{ key, label }] }`); the UI shows those instead. For CLEAR, `oldValues.values` is one page of `{ rowId, value }` and `valuesPage` is `{ page, pageSize, total }`; otherwise `valuesPage` is null.
- `GET /audit-logs/:id/revert` → `{ preview, allowed, blockers: [{ code, message }], revert: { action: 'ARCHIVE' | 'UPDATE', changes: [{ key, from, to }] }, effects, version }`; nothing saved. `POST /audit-logs/:id/revert { version }` (the preview's) → `{ revertedAuditLogId, revertAuditLogId }`, 409 if anything changed since. Only an AI client's (MCP) create or update of a department, designation, field or collection category; the entry dialog offers "Revert this change…" only for those, and links an AI client's archive or restore to the archived view. The revert's own entry is "Reverted AI change: …", done by the administrator.
- Personal values aren't recorded, except the copy kept when a field is cleared. File names never are: a file is `{ id, type, size }`, and the UI shows type and size only.

## 13. Not yet specified (frontend screens deferred)

The following V4.1 capabilities have no contract yet, and their screens are not built:

- bulk import
- export (PDF, XLSX, CSV ZIP)
- standard field label editing (§6.1)
- field version history

Each needs its backend design agreed before the frontend adapter is written.
