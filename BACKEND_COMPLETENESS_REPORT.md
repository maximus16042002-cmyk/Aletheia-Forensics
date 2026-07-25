# Backend Completeness Report

**Date:** July 2026
**Subject:** Aletheia Forensic OS Backend API

## Overview
This report details the implementation status of all FastAPI endpoints and background services in the Aletheia backend. The backend is remarkably robust for an early-stage project, with deep implementations of forensic algorithms (ELA, AI Detection) and strict chain-of-custody tracking. However, there are architectural redundancies and missing frontend integrations.

---

## 1. Endpoints Audit

### Authentication (`/auth`)
| Endpoint | Status | Notes |
| :--- | :--- | :--- |
| `POST /auth/login` | **Fully Implemented** | Uses JWT, verifies hashed passwords. Connected to UI. |
| `POST /auth/register` | **Fully Implemented** | Role default to investigator. Connected to UI. |
| `POST /auth/refresh` | **Fully Implemented** | Robust token rotation. |
| `POST /auth/logout` | **Fully Implemented** | Revokes tokens in DB. |
| `GET /auth/me` | **Fully Implemented** | Validates JWT via middleware. |
| `GET /auth/admin-check` | **Fully Implemented** | RBAC check. |

### Cases (`/cases`)
| Endpoint | Status | Notes |
| :--- | :--- | :--- |
| `POST /cases` | **Fully Implemented** | Auto-generates Case Number (CAS-YYYY-XXXX). |
| `GET /cases` | **Fully Implemented** | Supports search, status, and priority filters. Paginates. |
| `GET /cases/stats` | **Fully Implemented** | Connected to Dashboard. |
| `GET /cases/{id}` | **Fully Implemented** | Standard fetch. |
| `PUT /cases/{id}` | **Fully Implemented** | Partial updates supported. |
| `DELETE /cases/{id}` | **Fully Implemented** | Performs a cascading **hard delete** of evidence from DB and Supabase. |
| `POST /cases/{id}/archive` | **Not Connected** | API works, but the frontend UI currently lacks an archive button. |
| `POST /cases/{id}/restore` | **Not Connected** | Companion to archive. |
| `POST /cases/{id}/duplicate` | **Not Connected** | Duplicates case metadata. No frontend button exists. |
| `GET /cases/{id}/export` | **Not Connected** | Exports entire case to JSON. Highly useful, but not wired to UI. |

### Evidence (`/evidence` & `/cases/{id}/evidence`)
| Endpoint | Status | Notes |
| :--- | :--- | :--- |
| `POST .../evidence` | **Fully Implemented** | Uploads to Supabase, hashes via SHA-256. Validates size/extension. |
| `GET .../evidence` | **Fully Implemented** | Lists evidence for case. |
| `GET /evidence/{id}` | **Fully Implemented** | Gets metadata. |
| `GET /evidence/{id}/url` | **Fully Implemented** | Generates temporary Signed URL for Supabase download. |
| `GET /evidence/{id}/analysis/{id}/url`| **Fully Implemented** | Serves generated ELA heatmaps via Signed URL. |
| `DELETE /evidence/{id}` | **Fully Implemented** | Removes from DB and bucket. Nullifies CoC FKs to preserve audit trail. |
| `POST .../analysis/ela` | **Dead API / Duplicate** | Redundant. Superseded by `endpoints/analysis.py`. |
| `POST .../analysis/ai-detection` | **Dead API / Duplicate** | Redundant. Superseded by `endpoints/analysis.py`. |
| `GET /evidence/analysis/{id}` | **Dead API / Duplicate** | Redundant. Superseded by `endpoints/analysis.py`. |

### Analysis Orchestration (`endpoints/analysis.py`)
| Endpoint | Status | Notes |
| :--- | :--- | :--- |
| `POST .../evidence/{id}/analyze` | **Fully Implemented** | Enqueues background tasks. Clean design using `analysis_type` query/body param. |
| `GET .../evidence/{id}/analysis` | **Fully Implemented** | Fetches historical analysis runs. |

### Reports (`/reports`)
| Endpoint | Status | Notes |
| :--- | :--- | :--- |
| `GET /{case_id}/report` | **Not Connected** | Generates a ReportLab PDF and returns `FileResponse`. The frontend ELA Workstation button exists but does not call this endpoint. |

### Chain of Custody (`/chain-of-custody`)
| Endpoint | Status | Notes |
| :--- | :--- | :--- |
| `GET /case/{id}` | **Not Connected** | API works, but the frontend "Live Feed" uses mocked HTML rather than calling this. |
| `GET /evidence/{id}` | **Not Connected** | Same as above. |

### Audit Logs (`/audit-logs`)
| Endpoint | Status | Notes |
| :--- | :--- | :--- |
| `GET /` | **Fully Implemented** | Connected to Admin page. |

---

## 2. Issues & Technical Debt

### Missing CRUD Operations
- **Evidence Updates:** There is no endpoint to rename an evidence file or update its description after it is uploaded.
- **Soft Deletes:** Deleting a Case performs a permanent hard delete of the case, all associated evidence, and analysis results from both the DB and Supabase. In a forensic system, soft deletes (setting a `deleted_at` flag) are strongly preferred to prevent accidental destruction of immutable records.

### Redundant / Dead APIs
- The `evidence.py` router contains three endpoints (`trigger_ela_analysis`, `trigger_ai_detection`, `get_analysis_result`) that explicitly duplicate the functionality of the unified `endpoints/analysis.py` router. The `evidence.py` versions should be stripped to adhere to DRY principles.

### Missing Validation & Security Weaknesses
- **File Magic Numbers:** The `POST /cases/{id}/evidence` endpoint restricts uploads using a hardcoded `ALLOWED_EXTENSIONS` set. It does *not* utilize `python-magic` to inspect the byte headers. An attacker could rename an executable script `payload.exe` to `payload.jpg` and upload it.
- **FastAPI BackgroundTasks:** Analysis tasks (which invoke heavy OpenCV FFT and PIL calculations) are dispatched using `fastapi.BackgroundTasks`. This runs the CPU-bound operations in the exact same event loop / process pool as the web server, which will quickly block the server under load.

### Missing Error Handling
- **Reporting (`reports.py`):** The PDF generation wraps the entire routine in a broad `try/except Exception` block and throws a generic 500 error. It does not handle edge cases like missing fonts or malformed evidence data gracefully.
- **Storage Deletion:** If a case is deleted and `storage_service.delete_file` fails, it merely prints an `[ERROR]` to the console and continues. This will result in orphaned files in the Supabase bucket over time.

---

## 3. Summary of Unused Backend Services
The backend is actually highly complete. The primary issue is that the frontend has not caught up to the backend's capabilities:
1. **Reporting Service:** Works perfectly, unused by UI.
2. **Chain of Custody Service:** Actively logs every single action in the background, but the UI is too mocked to display it.
3. **Case Export/Archive:** Built, but completely hidden from users.
