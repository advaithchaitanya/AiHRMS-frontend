<!-- Purpose: How to set up, run and build the HRMS tenant-admin portal frontend, what is implemented, and what it still needs from the backend. -->

# HRMS Admin Portal: frontend

The tenant-administrator portal (V4.1 design) for HRMS. It is built with React 19, Vite 8, React Router 8 and Tailwind CSS v4, in JavaScript only.

> **Status:** the portal is connected to `nxt_hrms_backend`. Only renaming standard fields is still switched off, because the backend doesn't support it yet; the page says they can't be changed. The portal never shows invented data or fake success.

## Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- npm (the repository includes `package-lock.json`)

## Setup

```bash
npm install
cp .env.example .env.local   # then adjust the values
npm run dev                  # http://localhost:5173
```

| Variable | Used by | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | browser | API base path; keep `/api/v1` in development so the dev proxy is used |
| `DEV_API_PROXY_TARGET` | dev server only | backend origin that `/api` is forwarded to (default `http://localhost:3000`) |

`.env.local` and every other `.env*` file except `.env.example` are git-ignored. Never put secrets in them: everything starting with `VITE_` is shipped to the browser.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server, proxying `/api` to `DEV_API_PROXY_TARGET` |
| `npm run build` | Writes the production build to `dist/` |
| `npm run preview` | Serves the production build in `dist/` locally |

No lint or test scripts exist yet.

## What is implemented

- **Sign-in:** office email and password, with validation and no double submit. A route guard limits the portal to tenant administrators.
- **Session:** when it ends, the portal goes to sign-in and returns to the same page afterwards. The password can be changed from the header, and a temporary password must be replaced before anything else.
- **App shell:** a collapsible primary sidebar, a Setup sidebar, the header and the account menu.
- **Home:** company card with the logo and banner, greeting and quick access. **Edit branding** adds, replaces and removes the two images (JPEG or PNG, 5 MB) with a preview. Replacing or removing one is permanent, and the form says so.
- **Setup:**
  - the overview
  - organization details, where the name can be changed
  - departments and designations: search, pages, add/edit drawers that confirm before discarding changes, archive (choosing where employees and sub-departments go) and restore. Departments also have a tree view and a head of department.
  - employee fields: the standard fields (read only), plus adding, editing, archiving, restoring and clearing custom fields
  - collection fields: adding, renaming, archiving and restoring categories, and the same field actions for each category
  - file upload fields have an upload type, file types and size limits (10 MB per file, 20 MB in total)
  - clearing an archived field is permanent: it lists every value first and needs the field's name typed
  - **Audit log:** who did what and when, with filters by action, record type, person, channel and days, and the details of each entry. File names are never shown.
  - **API tokens:** the administrator's own read-only tokens for AI clients: create, list and revoke. A new token is shown once, with a copy button, and never stored.
- **Employees:**
  - the directory: server-side search, sorting by name or code, pagination, and filters by status, department, designation, manager and the company's own drop-down, multi-select and date fields. Going back from a profile keeps the search and filters. **Columns** adds or hides columns; the choice is remembered in the browser as field keys only.
  - **Add employee:** labels come from the tenant's configuration. Department and designation pickers only offer compatible pairs. The initial password is sent once and never stored. The button is enabled only when the backend supports creation and the tenant has completed setup.
  - **Employee profile** (`/employees/:id`): a Profile view, and a Table view at `?view=table`. Every configured field is shown, with "Not provided" for missing values ("Not assigned" for a department, designation or person) and empty states for collections.
  - **Edit:** every field, the photo and files included. The employee code and office email are fixed, because they are used to sign in. If someone else changed the employee meanwhile, nothing is saved and the draft stays.
  - **Collection records:** adding, editing, archiving and restoring the records of each category, in both views. Archived records have their own list. Nothing is deleted.
  - **Photo and files:** upload, view, download, replace and remove, on employees and on collection records. Types and sizes are checked before sending. Replacing or removing a file is permanent, and the form says so before saving.
  - **Change status** (active, inactive, exited): first shows what stops it, such as people who report to them, and what it ends.
  - **Reset password:** shows a temporary password once. It is never stored.

**Deferred:**

- bulk import
- export
- renaming standard fields: the form is built but not offered until the backend supports it (API contract §6.1)
- phone-width improvements, recorded for the UI rework in [`docs/UI_REWORK.md`](docs/UI_REWORK.md)
- tests and linting

## Backend dependencies

[`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) lists every endpoint with its request and response shapes, and the `*_AVAILABLE` flag that turns each feature on. `nxt_hrms_backend` (migration 0008) serves all of them except renaming standard fields, the one flag that is off.

To run against a local backend, start it on port 3000 (the Vite proxy forwards `/api` there) and add `http://localhost:5173` to its `CORS_ALLOWED_ORIGINS`.

Turn a flag on only once the real endpoint matches the contract.

## Project structure

```
src/app/            shell, router, layouts, navigation, home, branding
src/auth/           session adapter, provider, sign-in page, route guard
src/modules/core/   setup, departments, designations, employee configuration, employees
src/modules/Onboarding/   intentionally empty
src/shared/         API client and errors, UI primitives, shared domain code, hooks, styles
docs/               API contract
```

`CLAUDE.md` holds the working rules: architecture, styling, and the rules on data.
