# Aletheia — Project Understanding & Architecture Review

**Review date:** 18 July 2026  
**Review scope:** Read-only review of the complete working tree at `D:\CDX`, including the currently uncommitted implementation. No application code was changed as part of this review.

## 1. Executive summary

Aletheia is a full-stack digital-forensics casework application rather than a single image detector. Its implemented vertical slice is already meaningful: users authenticate with application-managed JWTs, create and access authorized cases, ingest evidence into Supabase Storage, retain SHA-256 file hashes, trigger asynchronous metadata/ELA/AI-origin analyses, and review those results in a modern React case workspace.

The codebase is a promising foundation, but it is **not yet production-ready forensic software**. The largest gaps are evidence immutability and chain of custody, durable background work, authorization consistency, production security hardening, forensic validation, reports, and automated delivery/testing. The repository also contains a large amount of uncommitted work and diagnostic material; this needs to be stabilized before feature expansion.

## 2. High-level architecture

```text
Browser (React 19 / Vite / TypeScript / Tailwind)
  ├─ Zustand: browser-side auth state and localStorage tokens
  ├─ TanStack Query: server-state retrieval, caching and invalidation
  └─ Axios/fetch: REST requests to /api/v1
                 │ Bearer access token
                 ▼
FastAPI application
  ├─ JWT middleware + route dependencies / RBAC
  ├─ Auth, cases, evidence, health, analysis API routers
  ├─ SQLAlchemy ORM / Alembic migrations
  ├─ BackgroundTasks for analysis processing
  └─ Services: auth, Supabase Storage, EXIF/PDF metadata, ELA, AI signature scan
                 │                         │
                 ▼                         ▼
Supabase PostgreSQL                    Supabase Storage
Users, cases, evidence, analyses       Originals and generated ELA images
```

The backend owns authentication and business logic. Supabase is used as managed PostgreSQL and object storage; it is not used for Supabase Auth, Edge Functions, or the Supabase API layer.

## 3. Folder structure

| Path | Purpose |
| --- | --- |
| `frontend/` | React/Vite SPA, Stitch-derived UI, API clients, routing and browser state. |
| `frontend/src/api/` | Axios client plus case, evidence, analysis and signed-URL API wrappers. |
| `frontend/src/pages/` | Landing, authentication, dashboard, case list/form/detail, administration and health screens. |
| `frontend/src/components/evidence/` | Evidence preview, analysis history and EXIF/ELA/AI result renderers. |
| `backend/app/` | FastAPI application, core configuration/security, DB session, models, schemas, services and API routers. |
| `backend/alembic/` | PostgreSQL schema migrations. |
| `backend/tests/` | Pytest unit/API tests, backed by in-memory SQLite. |
| `scripts/` | PowerShell scripts for local startup, seeding and validation. |
| `docs/` | Supabase migration notes. |
| Root `docker-compose.yml` and Dockerfiles | Development-oriented two-container composition. |

The root also currently includes ad hoc database/network probes, duplicate upload scripts, image/PDF samples, screenshots and a multi-megabyte `tree_output.txt`. Those are development artifacts, not a clean production repository layout.

## 4. Frontend architecture

### Application structure

- React 19 and TypeScript are bundled by Vite; Tailwind v4 and a custom token-rich stylesheet implement the approved dark Stitch look.
- React Router protects the application shell and routes `/dashboard`, `/cases`, case creation/editing, `/health`, and `/admin`.
- `AppLayout` supplies desktop/mobile navigation and an outlet for authenticated pages. The full-screen case workspace intentionally sits outside that layout.
- TanStack Query manages case/evidence/analysis reads and mutation invalidation; a 5-second history poll and a 2-second result-modal poll surface background analysis progress.
- Zustand holds authenticated-user state; `tokenStorage` persists the access token, refresh token, and user object in `localStorage`.
- `apiClient` adds a bearer token and attempts one refresh-token retry after a 401 response.

### UI implementation

The Stitch visual language is consistently represented in the landing page, login/register screens, dashboard, case list/form, case detail workspace, and analysis viewers. The evidence workspace is the strongest implemented UI: upload queue, drag/drop ingestion, repository tree, signed-URL preview, analysis launch actions, analysis history, and dedicated result modals are all present.

Several screens are still presentation-only or use substituted data: dashboard counts label open cases as “Evidence Files” and contains a hard-coded “856 Analyses Run”; the dashboard filter button has no behavior; Reports and Tools are intentionally disabled navigation items; the landing page includes non-functional controls and remote Stitch image URLs.

## 5. Backend architecture

### Layers

- `core/`: Pydantic settings, startup validation, role enum.
- `db/`: synchronous SQLAlchemy engine/session/base and default-admin seeding.
- `models/`: `User`, `Case`, `EvidenceFile`, `AnalysisResult` ORM models.
- `schemas/`: Pydantic request/response contracts.
- `api/v1/`: endpoint modules and reusable authentication dependencies.
- `services/`: password/JWT work, object storage, EXIF/PDF metadata, ELA, and heuristic AI-origin detection.
- `middleware/`: early bearer-token validation middleware. Route-level dependencies remain the actual authorization mechanism.

### Processing model

Analysis triggers create a `PENDING` `AnalysisResult`, then run `analysis_service.process_analysis` through FastAPI `BackgroundTasks`. The processor opens a new database session, downloads original evidence, marks status `PROCESSING`, performs the requested analysis, uploads an ELA derivative if relevant, and marks the result `COMPLETED` or `FAILED`.

This is a reasonable prototype workflow. It is not durable job processing: an application restart can lose queued/in-flight work, there are no retries, no worker isolation, no resource limits, and CPU/memory-heavy image processing occurs in the web service lifecycle.

## 6. Authentication and authorization flow

1. Registration creates an active `Investigator` user with a bcrypt password hash. The registration endpoint returns only the user record.
2. Login validates credentials and returns a signed HS256 access JWT plus refresh JWT.
3. The browser stores both JWTs and the user object in `localStorage`; Axios attaches the access token as `Authorization: Bearer …`.
4. `get_current_user` decodes access tokens and loads an active user from the database. `require_roles` protects the admin-check endpoint.
5. On a 401, Axios submits the refresh token once, replaces stored tokens, and retries the original request. Logout increments `refresh_token_version`, invalidating all existing refresh tokens for that user.
6. Case/evidence access is intended to allow administrators all records and non-admins only cases assigned to their user ID.

The authorization intent is good, but it is not uniformly applied. The newer evidence endpoints use an explicit case/evidence access helper, while the older case-scoped EXIF analysis endpoints only verify that case and evidence exist; they do not enforce ownership/assignment. This is an IDOR risk.

## 7. Database structure

| Table | Main responsibility | Key relationships |
| --- | --- | --- |
| `users` | Accounts, bcrypt hashes, role, active status, refresh-token version, timestamps. | Creates/receives cases; uploads evidence. |
| `cases` | Case number, title/description, lifecycle status, priority, creator, assignee, soft-delete timestamp. | One-to-many `evidence_files`; references `users` for creator/assignee. |
| `evidence_files` | Evidence name/type/size/SHA-256/storage path, original-folder/batch metadata, uploader/time. | Belongs to a case and uploader; one-to-many analyses. |
| `analysis_results` | Type, status, JSON/JSONB result payload, generated-output path, error, timestamps. | Belongs to evidence. |

Alembic contains a linear migration history through users, cases/evidence, file hash, batch fields, analysis results, and `users.full_name`. The current `full_name` migration is untracked, so a deployed database may not match the model/API expected by current registration.

### Schema observations

- UUIDs are stored as 36-character strings rather than native PostgreSQL UUIDs.
- `file_hash` is captured correctly, but no database uniqueness rule prevents duplicate evidence records, and no immutable evidence/version model exists.
- `deleted_at` exists but the current case delete endpoint performs a hard delete after manually deleting child rows and storage objects; that conflicts with the soft-delete query convention and forensic retention expectations.
- Cases have no audited lifecycle transitions, custody events, report records, legal holds, evidence classifications, or analyst notes.

## 8. API structure

All routes are mounted beneath `/api/v1` except root `/`.

| Area | Endpoint family | Current capability |
| --- | --- | --- |
| Health | `GET /health`, `GET /health/ready` | Liveness and database readiness. |
| Auth | `/auth/login`, `/register`, `/refresh`, `/logout`, `/me`, `/admin-check` | JWT login/refresh/logout and basic RBAC check. |
| Cases | `/cases` and `/{id}` | Create/read/filter/update, statistics, archive/restore, duplicate, JSON export and delete. |
| Evidence | `/cases/{id}/evidence`, `/evidence/{id}` | Upload/list/get/delete, signed URLs. |
| Analysis | Legacy case-scoped EXIF routes plus evidence-scoped ELA/AI routes | Starts analysis, retrieves history/result and generated ELA URL. |

Strength: the API is small and comprehensible, with Pydantic response models on most key routes. Weakness: the analysis API has two overlapping route designs, no central error format, no pagination metadata, no OpenAPI security scheme declaration, and a “case export” JSON endpoint that is not a professional report export.

## 9. Existing forensic modules

| Module | Implementation state | Assessment |
| --- | --- | --- |
| Evidence integrity | SHA-256 calculated during upload and stored with evidence. | Useful baseline, but hash validation/re-verification and immutable custody history are absent. |
| EXIF/metadata | `exifread` extracts a selected subset for image files; `pypdf` extracts basic PDF metadata; generic files receive a type label. | Functional metadata extraction, but not anomaly analysis or complete raw tag preservation. The viewer expects tag names that do not match the service’s normalized key names, so prominent fields can display as “Unknown.” |
| ELA | Pillow recompresses to JPEG, differences pixels, amplifies/autocontrasts a grayscale visualization, persists a heuristic score and derivative image. | A demonstrable ELA prototype. Scores/thresholds are uncalibrated and should not be presented as a reliable authenticity verdict without validation. PNG/WebP are converted before comparison, which particularly limits interpretation. |
| AI origin | Scans the first 100 KB for C2PA/JUMBF strings, generator names and prompt markers. | Metadata-signature detector only, not a model-based AI-image classifier. “No signature” is correctly returned as inconclusive, but generated detection is currently given 100% confidence without provenance validation. |
| Analysis history | Persists status/result data and shows it in the case workspace. | Good reusable foundation for a fuller forensic pipeline. |

## 10. Strengths

- Clear separation of React UI, API clients, FastAPI routers, ORM models, Pydantic schemas and service code.
- A vertical evidence-to-analysis workflow is implemented rather than only mocked UI.
- Case assignment-based data scoping is present in primary case and evidence paths.
- Bcrypt password hashes, short-lived access tokens, refresh-token versioning, Pydantic input validation, CORS configuration, file-size checks, extension allowlist and filename sanitization are all solid baseline choices.
- Supabase object storage is abstracted through one service, making future replacement/test doubles achievable.
- The UI is far ahead of a typical student scaffold and closely integrates the available backend paths.
- The test suite has 29 discoverable tests for auth, cases, evidence and early analysis behavior. Frontend builds successfully.

## 11. Weaknesses and code smells

### Contract and correctness issues

1. **Role mismatch:** backend roles are `Analyst`, `Investigator`, and `Admin`, but frontend auth/store types allow only `Analyst | Admin`. A newly registered investigator can therefore violate frontend TypeScript assumptions and cannot be safely role-gated.
2. **Status mismatch:** frontend allows `On Hold`; backend `CaseStatus` does not. Case creation/editing with that value will fail validation even though the approved UI offers it.
3. **Metadata-view mismatch:** backend emits keys such as `camera_make`, `camera_model`, and `creation_timestamp`; the EXIF viewer’s prominent panels request `Make`, `Model`, and `DateTimeOriginal`.
4. **Case assignment issue:** a non-admin who creates an unassigned case will be unable to see it, because scoping requires `assigned_to == user.id` rather than additionally recognizing `created_by`.
5. **Case-number race:** sequential numbers are generated by reading the latest case before insertion. Concurrent creates can generate the same number and hit the unique constraint.
6. **Duplicate semantics:** duplicate case creates a new case only; evidence is not duplicated. That may be correct, but the action label does not communicate it.
7. **Stale documentation:** the README says forensic algorithms/auth enforcement are not implemented, while the working tree includes them. The root roadmap also reports an older ~11.5% estimate.

### Maintainability issues

- API modules mix imports, helpers, routes and business decisions in one file; `evidence.py` imports types and dependencies partway through the module.
- The storage client builds URL/configuration once at import time, prints debug responses, and silently behaves as a no-op/mocked storage system when no service-role key exists. This makes configuration failures easy to miss.
- The frontend uses both Axios and raw `fetch` for API calls, so registration bypasses the common error/configuration client.
- The dashboard maps unrelated case statistics to evidence metrics and contains a fixed analyses figure.
- Query keys are overly broad in `AnalysisHistory` (`["analysis", "history"]`) and use `any`, creating avoidable cache collisions and weak type safety.
- The frontend bundle is 630.86 kB minified (190.01 kB gzip) and emits Vite’s >500 kB warning. No route-level code splitting is used.
- Three lint warnings are present for obsolete `eslint-disable` comments in `EvidencePreviewModal.tsx`.
- Dockerfiles use development commands/dependencies (`npm install`, Vite dev server) rather than reproducible multi-stage production builds. There is no CI workflow.

## 12. Security and forensic-integrity concerns

### High priority

1. **IDOR on legacy analysis endpoints.** `POST/GET /cases/{case_id}/evidence/{evidence_id}/…` authenticate a user but do not apply assignment/admin authorization. An authenticated user knowing IDs can trigger/read other-case metadata results.
2. **Tokens in localStorage.** Access and refresh tokens are exposed to any successful XSS. Prefer secure, HttpOnly, SameSite cookies (with CSRF protection) or a carefully designed token strategy.
3. **Unsafe development defaults.** Default JWT secret and default admin password are embedded in settings; the initial migration also creates a predictable administrator with a committed bcrypt hash. Production startup should reject defaults and initial credentials must be provisioned securely.
4. **Sensitive diagnostics.** Untracked root/backend scripts include database connection/password probing and print parsed passwords or connection strings. These must be removed from the repository and any used credentials rotated before sharing/deployment.
5. **Evidence can be irreversibly deleted.** Users can hard-delete evidence/cases and associated storage objects without audit events, legal hold, two-person control, or retention policy—unacceptable for a true forensic workflow.

### Important hardening work

- Validate file signatures/content, not extension alone; restrict actual MIME types; malware-scan uploads; protect against decompression bombs and image parser abuse.
- Stream uploads/hash calculation instead of reading entire files into memory; enforce per-user/case quotas and timeouts.
- Avoid logging storage paths, URLs and response bodies at debug level in production.
- Put storage service credentials only on the server, use least privilege and storage policies, and distinguish unavailable storage from mock mode.
- Add rate limiting, account lockout/backoff, password policy, email verification/invitation flow, password reset, structured audit logging, secret management, dependency scanning, CSP/security headers and tighter CORS for deployment.
- Preserve original bytes, hash on acquisition and on access/export, record tool/version/configuration, and clearly label analytical results as indicators rather than proof.

## 13. Missing features against the product goal

- Chain of custody and append-only audit logs.
- Immutable evidence records, legal holds, verification/re-hashing and evidence lifecycle controls.
- User management, user directory and assignment UI; current assignment requires manually entering an ID.
- Investigation activities, notes, tags, timeline, collaboration and notifications.
- Professional PDF report generation, signed/exportable reports, report templates and evidence manifests.
- Actual dashboard analytics for evidence and analyses; reports/tools pages.
- Copy-move detection, fusion/scoring engine, calibrated AI media classification and validated forensic methods.
- Job queue/worker architecture, retries, progress events and operational observability.
- Pagination, sorting, report download endpoints and bulk evidence APIs.
- CI/CD, production deployment configuration, migrations pipeline, backup/restore runbook and frontend automated tests.

## 14. Recommendations

### Stabilize before adding substantial features

1. Create a clean branch/commit boundary for the 35 modified and 46 untracked items; remove sample, screenshot, generated and credential-probing artifacts from source control.
2. Reconcile frontend/backend contracts in one shared API contract or generated client: role enum, case status enum, auth responses and metadata result shape.
3. Consolidate the two analysis endpoint designs behind one authorization-checked analysis service and one consistent route family.
4. Fix all case visibility rules, concurrent case-number allocation and delete/soft-delete semantics; add integration tests for every rule.
5. Replace FastAPI background tasks with a durable worker queue before supporting large evidence volumes. At minimum, define job states, retries, timeouts and idempotency.
6. Treat ELA and AI-origin outputs as calibrated, explainable signals only after test data and evaluation are established; do not claim authenticity proof from current thresholds/signature scans.

### Build the forensic platform core

1. Add immutable `custody_events` and `audit_logs`, evidence hash verification, legal hold and non-destructive retention policies.
2. Add real user management/assignment selection and case collaboration/audit views.
3. Implement professional report data assembly first, then reproducible PDF rendering and controlled export.
4. Add automated unit, integration, browser and security testing; set up CI to run lint, type-check, tests, migration checks and dependency scanning on every change.
5. Productionize configuration, Docker builds, observability, request logging/redaction, error tracking, backups and deployment documentation.

## 15. Estimated completion percentage

**Estimated overall completion: 35% of the stated product vision.**

This estimate is higher than the older 11.5% roadmap because the current working tree includes an integrated case/evidence/metadata/ELA/AI-origin UI and backend flow. It is intentionally below 50% because the defining forensic-platform qualities—chain of custody, auditability, immutable evidence handling, durable processing, validated analytics, reporting, testing/CI and deployment hardening—are still absent or prototype-level.

| Area | Assessment |
| --- | --- |
| Foundation and developer setup | 70% |
| Authentication and authorization | 55% |
| Case and evidence management | 55% |
| Metadata analysis | 45% |
| ELA | 40% |
| AI-origin analysis | 20% |
| UX implementation | 65% |
| Chain of custody/audit/reports | 5% |
| Test/CI/deployment readiness | 20% |

## 16. Suggested roadmap

### Phase 0 — Stabilization and security (1–2 weeks)

- Commit or deliberately discard diagnostic/untracked artifacts; update README/roadmap to match reality.
- Normalize contracts and fix role/status/metadata display inconsistencies.
- Eliminate legacy endpoint authorization gaps, unsafe defaults, sensitive logging and localStorage refresh-token exposure.
- Make case creation visibility, case-number generation, storage failure behavior and deletion rules explicit and tested.

### Phase 1 — Evidence integrity and workflow (2–3 weeks)

- Implement immutable evidence intake, hash verification, custody-event/audit-log tables and user/case permissions.
- Add proper user management and assignee selection, evidence detail metadata, timeline/notes and non-destructive retention/archive flows.
- Introduce durable asynchronous analysis workers with statuses, retries, observability and cancellation rules.

### Phase 2 — Forensic depth and validation (3–5 weeks)

- Complete normalized/raw metadata extraction plus explicit anomaly rules.
- Rework ELA as a documented, reproducible pipeline; collect representative authentic/manipulated samples and report its limitations.
- Add copy-move detection and a separately evaluated, explainable fusion score only if supported by data.
- Keep AI-origin terminology precise: C2PA/provenance inspection, metadata signatures and classifier results must be distinct.

### Phase 3 — Reporting, testing and release (2–3 weeks)

- Implement evidence manifests and professional, reproducible PDF reports with provenance/version information.
- Add frontend unit/browser tests, API integration tests against a disposable PostgreSQL environment, migration tests and security checks.
- Build CI/CD, production Docker images, Supabase policies/backups, deployment configuration and an operations/viva demo runbook.

## 17. Verification performed during this review

- Repository structure, application code, migrations, tests, scripts, configuration templates, Docker configuration, Git history and current working-tree state were inspected read-only.
- `pytest --collect-only` discovers **29 backend tests**. A full `pytest backend/tests -q` run did not finish within the 64-second review command limit, so it is **not recorded as passing**.
- `npm run build` completed successfully: TypeScript build and Vite production build passed. Vite warns that the main JavaScript chunk is 630.86 kB minified (190.01 kB gzip).
- `npm run lint` completed with **0 errors and 3 warnings**, all unused eslint-disable directives in `EvidencePreviewModal.tsx`.

