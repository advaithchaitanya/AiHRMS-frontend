# CLAUDE.md: nxt_hrms_frontend

Purpose: the working rules and architecture of the HRMS tenant-admin portal (V4.1). Read this before changing anything in this repository.

## Stack and commands
- React 19 + Vite 8, **JavaScript/JSX only** (no TypeScript). React Router 8 data router (`createBrowserRouter`).
- **Tailwind CSS v4** via `@tailwindcss/vite`. Icons: `lucide-react`. npm with `package-lock.json`.
- `npm run dev` (proxies `/api` to `DEV_API_PROXY_TARGET`), `npm run build`, `npm run preview` (Vite's static server for `dist/`).
- No lint or test scripts exist yet (no ESLint, no test runner). `npm run build` is the only automated check.
- Env (names only): `VITE_API_BASE_URL`, `DEV_API_PROXY_TARGET`. See `.env.example`; local values go in `.env.local`, which is git-ignored. Never put secrets in env files.
- `.gitignore` excludes dependencies, `dist/`, every `.env*` except `.env.example`, credentials, logs and local test artifacts.
- `src/modules/Onboarding/` is an empty directory, and Git does not track empty directories. Recreate it after a clone if the folder must exist; never add a placeholder file.
- Never commit, push or deploy without an explicit instruction.

## Hard rules
- **Never edit `nxt_hrms_backend`.** It is read-only reference. Backend needs go into `docs/API_CONTRACT.md`.
- **No dummy business data anywhere in shipped code.** That covers tenants, people, departments, options, fields, files, setup progress and credentials.
  - It applies equally to catch blocks, env switches and localStorage fallbacks.
  - Test fixtures may only live in tests or scratch harnesses outside `src/`.
- **Missing endpoints are gated, never guessed.**
  - Each adapter has an `*_AVAILABLE` flag. While it is `false`, the adapter returns `endpointUnavailable('<Capability>')`, which sends no request.
  - Pages render `ErrorState`, which shows "Not connected yet", and actions are disabled with a visible reason.
  - Flip a flag only when the real endpoint matches `docs/API_CONTRACT.md`.
- **Never report success before the server confirms it.** Failed saves keep the draft and show `details.fields` errors.
- `src/modules/Onboarding/` stays **empty**: no files, routes or imports.
- Every hand-written file starts with a `Purpose:` comment (HTML comment after the doctype; none in JSON).
- localStorage holds UI preferences only, such as `hrms.ui.primarySidebarCollapsed` or the directory's columns (field keys only, `hrms.ui.employeeColumns.<tenant id>`). Never store tenant data, search terms, filters, tokens or passwords there.

## Styling
- Tailwind utilities only: no CSS Modules, inline-style layouts or copied prototype CSS. Inline `style` is allowed only for genuinely dynamic values (e.g. a progress width).
- Tokens live in `src/shared/styles/tokens.css` (`@theme`): colours `primary`, `ink`, `ink-2`, `line`, `canvas`, `surface`, …, shadows and animations. Use token utilities (`text-ink-2`, `border-line`, `shadow-drawer`), never raw hex. Add a token before you need a new colour.
- Layout variables: `--sidebar-width` (216px), `--sidebar-collapsed-width` (72px), `--setup-sidebar-width` (232px), `--header-height` (64px), `--banner-height` (200px). Use them as `w-(--sidebar-width)`.
- `ink-3` is for icons and placeholders only; its contrast is too low for small text.
- Never build class names from data values.

## Architecture
```
src/main.jsx                  mounts AppProviders + RouterProvider, imports globals.css
src/app/                      shell: router, providers, layouts (TenantAdminLayout, AuthLayout),
                              navigation (PrimarySidebar, SecondarySidebar, TopHeader, AccountMenu,
                              navigation.config), home/, branding/, config/ (appPaths, moduleRegistry)
src/auth/                     session.api, SessionProvider, useSession, LoginPage, RequireTenantAdmin, change password
                              (useChangePassword + ChangePasswordDrawer, RequiredPasswordChange)
src/shared/api/               httpClient (cookies + X-Requested-With, JSON or FormData, onSessionProblem), apiError
                              (ApiError, endpointUnavailable)
src/shared/ui/                generic primitives: buttons, inputs, layout, navigation, overlays
                              (Drawer, Modal, ConfirmDialog with focus trap), data-display, feedback
src/shared/domain/            shared read contracts: tenant-configuration (api + normalizer),
                              fields/constants/fieldTypes, organization + employee lookups
src/shared/hooks/             useApiQuery (abortable query), usePagedQuery (lists in pages), useFocusInvalid (first marked field of a form), useDebounce, useLocalStorage, useUnsavedChanges
src/modules/core/             paths.js, navigation.js, routes.jsx, setup/, organization/, departments/, designations/, audit/, api-tokens/,
                              components/ (ArchiveDrawer, ArchiveDialog, RestoreDialog, SaveError, recordColumns),
                              employee-configuration/ (tabs + employee-fields/ + collection-fields/),
                              employees/ (directory/, creation/, profile/, actions/, records/, components/, utils/)
src/modules/Onboarding/       intentionally empty
docs/API_CONTRACT.md          every endpoint the frontend needs, with each *_AVAILABLE flag
docs/UI_REWORK.md             requirements that wait for the UI rework
```
- **Edits** send only what changed. A 409 without a field keeps the form and offers to reload (`isStale`, `SaveError`).
- **Archiving** always asks the server first (`?preview=true`) what it affects: `ArchiveDrawer` when dependants must be moved, `ArchiveDialog` when nothing has to be.
- **The temporary password** of a reset lives only in the state of `ResetPasswordDialog`. Never store, log or put it in a toast or URL.
- **Wording:** "office email"; "Not assigned" for a missing department, designation, manager, head or parent and "Not provided" for any other missing detail; a button says the same as its form's title ("Add …"); no technical words such as "backend" on screen.
- **Dates** go through `formatDate` / `formatDateTime` (DD-MMM-YYYY).
- **Server messages:** `ApiError` ends them with a full stop. Use `saveMessage` (or `SaveError`) at the bottom of a form, and `LoadFailed` under a drop-down whose list didn't load.
- **Clearing a field** is permanent. Keep the value list and the typed confirmation in `ClearFieldDrawer`; never call `clearField` from anywhere else.
- **Dependency direction:**
  - `app` → `modules/core` → `shared`. `shared/ui` never imports `shared/domain`, and `shared` never imports `modules`.
  - Only Core is registered in `moduleRegistry.js`.
- **URLs** come from `APP_PATHS` and `CORE_PATHS` (and their builders); never hand-write them.
- **Adapters** (`*.api.js`) do the HTTP work and normalize snake_case wire data into camelCase objects. Nothing else touches wire keys.
- **Session problems** are handled in one place: `httpClient` reports a 401 (or 403 `PASSWORD_CHANGE_REQUIRED`) and `SessionProvider` checks the session again. Pages never redirect to sign-in themselves.
- **Signing out** unmounts the signed-in tree. That cancels in-flight queries and drops tenant state, and queries are keyed by tenant id.

## What exists vs. what is deferred
- **Built:**
  - Login: office email + password, validation, no double submit. Session expiry, change password and forced change of a temporary password.
  - Protected shell: collapsible primary sidebar; Setup sidebar shown only under `/setup`, which becomes a select on small screens.
  - Home: company card, greeting, quick access. Branding (`src/app/branding/`): `BrandImages` shows the logo and banner or their placeholders, `EditBrandingDrawer` changes them.
  - Setup overview, organization details (the name can be edited), departments and designations (search, pages, add/edit drawers with dirty-close confirmation, archive with reassignment, restore, archived view; departments also have a tree and an employee picker for the head), and the employee directory (search, filters and columns in `directory/`, sorting, status, pagination).
  - Add employee (`modules/core/employees/creation/`): drawer with tenant-configured labels, department and designation lookups (designations are company-wide: any one goes with any department), and a password field. It is enabled only when `EMPLOYEE_CREATION_AVAILABLE` is true and setup is complete. The password is sent once and never kept.
  - Field editors (`employee-configuration/components/`, adapter `fieldConfiguration.api.js`): `CustomFieldsSection` adds, edits, archives, restores and clears the custom fields of employees or of one category; categories can be added, renamed, archived and restored. The editor includes options, file upload settings (single/multiple, file types, size limits), a live preview, free-slot types and confirmation when existing values are affected. Standard fields are read only.
    - Renaming standard fields is gated by a backend gap (contract §6.1, `STANDARD_LABEL_EDITING_AVAILABLE`): `StandardFieldDrawer` is built but not offered.
  - Employee profile at `/employees/:employeeId`: Profile view, plus Table view via `?view=table`. Every configured field and collection is shown, with "Not provided" or empty states. Values render through `shared/domain/fields` (`FieldValueRenderer`).
  - Employee actions (`modules/core/employees/actions/`): edit (only what changed, with the `revision` and each custom field's `version`), change status (asks `?preview=true` first) and reset password. `PlacementFields` is the department and designation pair of the add and edit forms.
  - Field forms: `FieldInput` with `shared/domain/fields/utils/fieldFormValues.js` edits any configured field. `fieldProblems()` checks a form and `changedValues()` gives the `values` and `field_versions` to send.
  - Files: `FileInput` picks them, `fileRules.js` holds the limits, `FieldFiles` views and downloads. Put the `File` itself in the request body: `httpClient` sends any body that holds one as form-data. Leaving a stored file out of a field's list deletes it for good.
  - Collection records (`modules/core/employees/records/`): `CollectionRecords` lists, adds, edits, archives and restores the records of one category, as cards or as a table. Each record has its own `revision`.
  - Audit log (`modules/core/audit/`: read only, with a Changes only switch and a Token filter; an AI client's create or update of a department, designation, field or category can be reverted through `RevertDialog`, which always previews first) and the administrator's own API tokens (`modules/core/api-tokens/`). Secrets that are shown once (temporary password, new token) go through `SecretDialog` and live in component state only. Never show a file name in the audit log.
  - Every `*_AVAILABLE` flag is true except standard label editing.
- **Deferred:**
  - Bulk import and export.
  - Saving standard field labels (backend gap) and field version history.
  - A route-level unsaved-changes blocker for full pages (`useUnsavedChanges` is ready).
  - Tests and linting (no test runner or ESLint is installed).
- **Waiting on the backend:** renaming standard fields.
